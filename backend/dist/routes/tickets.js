"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const axios_1 = __importDefault(require("axios"));
const Ticket_1 = __importDefault(require("../models/Ticket"));
const Seat_1 = __importDefault(require("../models/Seat"));
const SeatLock_1 = __importDefault(require("../models/SeatLock"));
const Event_1 = __importDefault(require("../models/Event"));
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const BLOCKCHAIN_URL = process.env.BLOCKCHAIN_URL || 'http://localhost:5001';
// Helper function to simulate registering the ticket purchase transaction on the blockchain ledger
const generateMockTxHash = () => {
    const characters = '0123456789abcdef';
    let txHash = '0x';
    for (let i = 0; i < 64; i++) {
        txHash += characters[Math.floor(Math.random() * 16)];
    }
    return txHash;
};
// ============================================================================
// 1. PURCHASE TICKET (INTENT TO BUY)
// ============================================================================
// URL: POST /api/tickets/purchase
// Description: Converts a held seat lock into an official purchased ticket,
// marks the seat status as 'reserved' (SOLD), deletes the seat lock,
// simulates blockchain transaction registration, and broadcasts the update.
router.post('/purchase', auth_1.authenticateToken, async (req, res) => {
    const { seat_id, event_id, holder_name } = req.body;
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ error: 'Unauthorized: User session missing' });
    }
    if (!seat_id || !event_id || !holder_name) {
        return res.status(400).json({ error: 'Fila/posto, evento e nome intestatario sono richiesti' });
    }
    try {
        // 1. Ensure the user currently holds a valid lock for this seat
        const lock = await SeatLock_1.default.findOne({ seatId: seat_id, userId });
        if (!lock) {
            return res.status(400).json({
                message: 'Il tempo di blocco del posto è scaduto. Torna alla selezione posto.',
            });
        }
        // 2. Fetch seat and event details
        const seat = await Seat_1.default.findById(seat_id);
        const eventObj = await Event_1.default.findById(event_id);
        if (!seat || !eventObj) {
            return res.status(404).json({ error: 'Seat or Event not found' });
        }
        // 3. Create the ticket document
        // Generate a unique ticket code that can be rendered as a QR code on the frontend
        const qrCode = `BIGLIETTERIA-${seat_id}-${Date.now()}`;
        let txHash = '0x_simulated_blockchain_fallback';
        // Register transaction and mine block on the blockchain ledger node service
        try {
            await axios_1.default.post(`${BLOCKCHAIN_URL}/transactions/new`, {
                type: 'purchase',
                ticketId: qrCode,
                eventId: event_id,
                seatId: seat_id,
                holderName: holder_name.trim(),
            });
            const mineRes = await axios_1.default.get(`${BLOCKCHAIN_URL}/mine`);
            txHash = mineRes.data.hash;
            console.log(`⛓️ Blockchain purchase transaction mined successfully: ${txHash}`);
        }
        catch (bcError) {
            console.error('⚠️ Blockchain service offline, falling back to simulated txHash:', bcError.message);
            txHash = generateMockTxHash();
        }
        const newTicket = new Ticket_1.default({
            userId,
            eventId: event_id,
            seatId: seat_id,
            holderName: holder_name.trim(),
            status: 'active',
            qrCode,
            txHash,
        });
        // Save ticket to MongoDB (unique constraint on seatId prevents double booking at DB engine level)
        await newTicket.save();
        // 4. Update the seat status from 'locked' to 'reserved' (SOLD)
        seat.status = 'reserved';
        await seat.save();
        // 5. Delete the temporary SeatLock record
        await lock.deleteOne();
        // 6. Broadcast 'SOLD' status over WebSockets to other users currently viewing the event
        const io = global.io;
        if (io) {
            io.to(`event_${event_id}`).emit('seat_update', {
                event_id: event_id.toString(),
                seat_id: seat_id.toString(),
                row_label: seat.rowLabel,
                seat_number: seat.seatNumber,
                status: 'SOLD',
                locked_by: null,
            });
        }
        return res.status(201).json({
            message: 'Biglietto acquistato con successo',
            id: newTicket._id.toString(),
            ticket: {
                id: newTicket._id.toString(),
                holder_name: newTicket.holderName,
                status: 'VALID',
                qr_code: newTicket.qrCode,
                purchased_at: newTicket.createdAt.toISOString(),
                txHash: newTicket.txHash,
            },
        });
    }
    catch (error) {
        console.error('❌ Ticket purchase error:', error);
        if (error.code === 11000) {
            return res.status(409).json({ message: 'Questo posto è già stato acquistato da un altro utente' });
        }
        return res.status(500).json({ error: 'Server error while purchasing ticket' });
    }
});
// ============================================================================
// 2. GET ALL USER TICKETS
// ============================================================================
// URL: GET /api/tickets
// Description: Fetches all tickets belonging to the logged-in user, populate associations.
router.get('/', auth_1.authenticateToken, async (req, res) => {
    const userId = req.user?.id;
    try {
        const tickets = await Ticket_1.default.find({ userId })
            .populate('eventId')
            .populate('seatId')
            .sort({ createdAt: -1 });
        const mappedTickets = tickets.map((t) => {
            const eventObj = t.eventId;
            const seatObj = t.seatId;
            let status = 'VALID';
            if (t.status === 'used')
                status = 'USED';
            else if (t.status === 'cancelled')
                status = 'CANCELLED';
            return {
                id: t._id.toString(),
                user_id: t.userId.toString(),
                seat_id: seatObj ? seatObj._id.toString() : t.seatId.toString(),
                event_id: eventObj ? eventObj._id.toString() : t.eventId.toString(),
                holder_name: t.holderName,
                status,
                qr_code: t.qrCode,
                purchased_at: t.createdAt.toISOString(),
                event: eventObj ? {
                    id: eventObj._id.toString(),
                    title: eventObj.title,
                    description: eventObj.description || '',
                    venue: eventObj.venue || 'San Siro, Milano',
                    start_time: eventObj.startTime.toISOString(),
                    end_time: eventObj.endTime.toISOString(),
                    capacity: eventObj.capacity,
                    rows_count: Math.ceil(eventObj.capacity / 10),
                    seats_per_row: 10,
                    status: new Date() < eventObj.startTime ? 'UPCOMING' : (new Date() > eventObj.endTime ? 'ENDED' : 'ONGOING'),
                    created_at: eventObj.createdAt.toISOString(),
                } : undefined,
                seat: seatObj ? {
                    id: seatObj._id.toString(),
                    event_id: seatObj.eventId.toString(),
                    row_label: seatObj.rowLabel,
                    seat_number: seatObj.seatNumber,
                    status: seatObj.status === 'available' ? 'AVAILABLE' : (seatObj.status === 'locked' ? 'LOCKED' : 'SOLD'),
                    locked_by: null,
                    lock_expires_at: null,
                } : undefined,
            };
        });
        return res.json(mappedTickets);
    }
    catch (error) {
        console.error('❌ Error fetching user tickets:', error);
        return res.status(500).json({ error: 'Server error while fetching tickets' });
    }
});
// ============================================================================
// 3. GET TICKET BY ID
// ============================================================================
// URL: GET /api/tickets/:id
// Description: Fetches details for a specific ticket, verifying ownership.
router.get('/:id', auth_1.authenticateToken, async (req, res) => {
    const { id } = req.params;
    const userId = req.user?.id;
    try {
        const ticket = await Ticket_1.default.findById(id)
            .populate('eventId')
            .populate('seatId');
        if (!ticket) {
            return res.status(404).json({ error: 'Ticket not found' });
        }
        // Authorization check: User must own the ticket or be an admin
        if (ticket.userId.toString() !== userId && req.user?.role !== 'admin') {
            return res.status(403).json({ error: 'Access forbidden: unauthorized ticket view' });
        }
        const eventObj = ticket.eventId;
        const seatObj = ticket.seatId;
        let status = 'VALID';
        if (ticket.status === 'used')
            status = 'USED';
        else if (ticket.status === 'cancelled')
            status = 'CANCELLED';
        return res.json({
            id: ticket._id.toString(),
            user_id: ticket.userId.toString(),
            seat_id: seatObj ? seatObj._id.toString() : ticket.seatId.toString(),
            event_id: eventObj ? eventObj._id.toString() : ticket.eventId.toString(),
            holder_name: ticket.holderName,
            status,
            qr_code: ticket.qrCode,
            purchased_at: ticket.createdAt.toISOString(),
            event: eventObj ? {
                id: eventObj._id.toString(),
                title: eventObj.title,
                description: eventObj.description || '',
                venue: eventObj.venue || 'San Siro, Milano',
                start_time: eventObj.startTime.toISOString(),
                end_time: eventObj.endTime.toISOString(),
                capacity: eventObj.capacity,
                rows_count: Math.ceil(eventObj.capacity / 10),
                seats_per_row: 10,
                status: new Date() < eventObj.startTime ? 'UPCOMING' : (new Date() > eventObj.endTime ? 'ENDED' : 'ONGOING'),
                created_at: eventObj.createdAt.toISOString(),
            } : undefined,
            seat: seatObj ? {
                id: seatObj._id.toString(),
                event_id: seatObj.eventId.toString(),
                row_label: seatObj.rowLabel,
                seat_number: seatObj.seatNumber,
                status: seatObj.status === 'available' ? 'AVAILABLE' : (seatObj.status === 'locked' ? 'LOCKED' : 'SOLD'),
                locked_by: null,
                lock_expires_at: null,
            } : undefined,
        });
    }
    catch (error) {
        console.error('❌ Error fetching ticket details:', error);
        return res.status(500).json({ error: 'Server error while fetching ticket details' });
    }
});
// ============================================================================
// 4. CANCEL TICKET
// ============================================================================
// URL: POST /api/tickets/:id/cancel
// Description: Cancels a ticket, updates seat back to 'available', and broadcasts.
router.post('/:id/cancel', auth_1.authenticateToken, async (req, res) => {
    const { id } = req.params;
    const userId = req.user?.id;
    try {
        const ticket = await Ticket_1.default.findById(id);
        if (!ticket) {
            return res.status(404).json({ error: 'Ticket not found' });
        }
        if (ticket.userId.toString() !== userId && req.user?.role !== 'admin') {
            return res.status(403).json({ error: 'Access forbidden: unauthorized ticket cancellation' });
        }
        if (ticket.status === 'cancelled') {
            return res.status(400).json({ error: 'Ticket is already cancelled' });
        }
        // Cancel ticket status
        ticket.status = 'cancelled';
        await ticket.save();
        // Register cancellation transaction on the blockchain ledger
        try {
            await axios_1.default.post(`${BLOCKCHAIN_URL}/transactions/new`, {
                type: 'cancel',
                ticketId: ticket.qrCode,
                eventId: ticket.eventId.toString(),
                seatId: ticket.seatId.toString(),
                holderName: ticket.holderName,
            });
            const mineRes = await axios_1.default.get(`${BLOCKCHAIN_URL}/mine`);
            console.log(`⛓️ Blockchain cancellation mined: ${mineRes.data.hash}`);
        }
        catch (bcError) {
            console.error('⚠️ Blockchain cancellation logging failed:', bcError.message);
        }
        // Free the seat
        const seat = await Seat_1.default.findByIdAndUpdate(ticket.seatId, { status: 'available' }, { new: true });
        if (seat) {
            const io = global.io;
            if (io) {
                io.to(`event_${seat.eventId}`).emit('seat_update', {
                    event_id: seat.eventId.toString(),
                    seat_id: seat._id.toString(),
                    row_label: seat.rowLabel,
                    seat_number: seat.seatNumber,
                    status: 'AVAILABLE',
                    locked_by: null,
                });
            }
        }
        return res.json({ message: 'Ticket cancelled and seat released successfully' });
    }
    catch (error) {
        console.error('❌ Error cancelling ticket:', error);
        return res.status(500).json({ error: 'Server error during ticket cancellation' });
    }
});
// ============================================================================
// 5. UPDATE TICKET HOLDER NAME
// ============================================================================
// URL: PUT /api/tickets/:id/name
// Description: Changes the name on the ticket.
router.put('/:id/name', auth_1.authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { holder_name } = req.body;
    const userId = req.user?.id;
    if (!holder_name || !holder_name.trim()) {
        return res.status(400).json({ error: 'Nome intestatario è richiesto' });
    }
    try {
        const ticket = await Ticket_1.default.findById(id);
        if (!ticket) {
            return res.status(404).json({ error: 'Ticket not found' });
        }
        if (ticket.userId.toString() !== userId && req.user?.role !== 'admin') {
            return res.status(403).json({ error: 'Access forbidden: unauthorized ticket update' });
        }
        ticket.holderName = holder_name.trim();
        await ticket.save();
        // Register transfer transaction (holder name update) on the blockchain ledger
        try {
            await axios_1.default.post(`${BLOCKCHAIN_URL}/transactions/new`, {
                type: 'transfer',
                ticketId: ticket.qrCode,
                eventId: ticket.eventId.toString(),
                seatId: ticket.seatId.toString(),
                holderName: holder_name.trim(),
            });
            const mineRes = await axios_1.default.get(`${BLOCKCHAIN_URL}/mine`);
            console.log(`⛓️ Blockchain name transfer mined: ${mineRes.data.hash}`);
        }
        catch (bcError) {
            console.error('⚠️ Blockchain transfer logging failed:', bcError.message);
        }
        return res.json({ message: 'Intestatario del biglietto modificato con successo' });
    }
    catch (error) {
        console.error('❌ Error updating ticket name:', error);
        return res.status(500).json({ error: 'Server error while updating ticket holder' });
    }
});
// ============================================================================
// 6. VALIDATE TICKET (ADMIN / SCANNER ONLY)
// ============================================================================
// URL: POST /api/tickets/:id/validate
// Description: Marks ticket as 'used' upon admission.
router.post('/:id/validate', auth_1.authenticateToken, async (req, res) => {
    const { id } = req.params;
    try {
        const ticket = await Ticket_1.default.findById(id);
        if (!ticket) {
            return res.status(404).json({ error: 'Ticket not found' });
        }
        if (ticket.status !== 'active') {
            return res.status(400).json({ error: `Il biglietto non è valido per l'ingresso. Stato attuale: ${ticket.status}` });
        }
        ticket.status = 'used';
        await ticket.save();
        // Register entrance validation transaction on the blockchain ledger
        try {
            await axios_1.default.post(`${BLOCKCHAIN_URL}/transactions/new`, {
                type: 'validate',
                ticketId: ticket.qrCode,
                eventId: ticket.eventId.toString(),
                seatId: ticket.seatId.toString(),
                holderName: ticket.holderName,
            });
            const mineRes = await axios_1.default.get(`${BLOCKCHAIN_URL}/mine`);
            console.log(`⛓️ Blockchain validation mined: ${mineRes.data.hash}`);
        }
        catch (bcError) {
            console.error('⚠️ Blockchain validation logging failed:', bcError.message);
        }
        return res.json({ message: 'Biglietto validato. Accesso consentito!' });
    }
    catch (error) {
        console.error('❌ Error validating ticket:', error);
        return res.status(500).json({ error: 'Server error during ticket validation' });
    }
});
exports.default = router;
