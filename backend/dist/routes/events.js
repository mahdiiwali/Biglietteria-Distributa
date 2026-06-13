"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Event_1 = __importDefault(require("../models/Event"));
const Seat_1 = __importDefault(require("../models/Seat"));
const SeatLock_1 = __importDefault(require("../models/SeatLock"));
const router = (0, express_1.Router)();
// ============================================================================
// 1. GET ALL EVENTS
// ============================================================================
// URL: GET /api/events
// Description: Retrieves a list of all events, calculates seat availability,
// and maps the database schema into the snake_case format expected by the frontend.
router.get('/', async (req, res) => {
    try {
        // Retrieve all events sorted by start time
        const events = await Event_1.default.find().sort({ startTime: 1 });
        // Map each Mongoose document to the format expected by the React frontend
        const mappedEvents = await Promise.all(events.map(async (event) => {
            const totalSeats = event.capacity;
            // Count how many seats are currently marked 'available'
            const availableSeats = await Seat_1.default.countDocuments({
                eventId: event._id,
                status: 'available',
            });
            // Grid properties: 10 seats per row
            const rowsCount = Math.ceil(totalSeats / 10);
            // Compute event status based on current time
            const now = new Date();
            let status = 'UPCOMING';
            if (now > event.endTime) {
                status = 'ENDED';
            }
            else if (now >= event.startTime && now <= event.endTime) {
                status = 'ONGOING';
            }
            return {
                id: event._id.toString(),
                title: event.title,
                description: event.description || '',
                venue: event.venue || 'San Siro, Milano',
                start_time: event.startTime.toISOString(),
                end_time: event.endTime.toISOString(),
                capacity: event.capacity,
                rows_count: rowsCount,
                seats_per_row: 10,
                status: status,
                image_url: event.imageUrl || 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&auto=format&fit=crop&q=60',
                created_at: event.createdAt.toISOString(),
                available_seats: availableSeats,
                total_seats: totalSeats,
            };
        }));
        return res.json(mappedEvents);
    }
    catch (error) {
        console.error('❌ Error fetching events:', error);
        return res.status(500).json({ error: 'Server error while fetching events' });
    }
});
// ============================================================================
// 2. GET EVENT BY ID
// ============================================================================
// URL: GET /api/events/:id
// Description: Fetches detailed information for a single event.
router.get('/:id', async (req, res) => {
    try {
        const event = await Event_1.default.findById(req.params.id);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        const totalSeats = event.capacity;
        const availableSeats = await Seat_1.default.countDocuments({
            eventId: event._id,
            status: 'available',
        });
        const rowsCount = Math.ceil(totalSeats / 10);
        const now = new Date();
        let status = 'UPCOMING';
        if (now > event.endTime) {
            status = 'ENDED';
        }
        else if (now >= event.startTime && now <= event.endTime) {
            status = 'ONGOING';
        }
        return res.json({
            id: event._id.toString(),
            title: event.title,
            description: event.description || '',
            venue: event.venue || 'San Siro, Milano',
            start_time: event.startTime.toISOString(),
            end_time: event.endTime.toISOString(),
            capacity: event.capacity,
            rows_count: rowsCount,
            seats_per_row: 10,
            status: status,
            image_url: event.imageUrl || 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&auto=format&fit=crop&q=60',
            created_at: event.createdAt.toISOString(),
            available_seats: availableSeats,
            total_seats: totalSeats,
        });
    }
    catch (error) {
        console.error('❌ Error fetching event detail:', error);
        return res.status(500).json({ error: 'Server error while fetching event details' });
    }
});
// ============================================================================
// 3. GET EVENT SEATS
// ============================================================================
// URL: GET /api/events/:id/seats
// Description: Fetches the entire seat grid for an event, overlays active locks,
// and returns the formatted response.
router.get('/:id/seats', async (req, res) => {
    try {
        const eventId = req.params.id;
        // Ensure the event exists
        const event = await Event_1.default.findById(eventId);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        // Fetch all seat layouts sorted to render rows and seats in sequential order
        const seats = await Seat_1.default.find({ eventId }).sort({ rowLabel: 1, seatNumber: 1 });
        // Fetch all non-expired locks for this event
        const locks = await SeatLock_1.default.find({ eventId });
        const lockMap = new Map(locks.map((lock) => [lock.seatId.toString(), lock]));
        // Map each database seat model into the frontend interface representation
        const mappedSeats = seats.map((seat) => {
            const lock = lockMap.get(seat._id.toString());
            let status = 'AVAILABLE';
            if (seat.status === 'reserved') {
                status = 'SOLD';
            }
            else if (seat.status === 'locked' && lock) {
                status = 'LOCKED';
            }
            else if (seat.status === 'locked' && !lock) {
                // Self-healing: if database says 'locked' but no lock document exists, it expired
                status = 'AVAILABLE';
            }
            return {
                id: seat._id.toString(),
                event_id: seat.eventId.toString(),
                row_label: seat.rowLabel,
                seat_number: seat.seatNumber,
                status: status,
                locked_by: lock ? lock.userId.toString() : null,
                lock_expires_at: lock ? lock.expiresAt.toISOString() : null,
            };
        });
        return res.json(mappedSeats);
    }
    catch (error) {
        console.error('❌ Error fetching seats:', error);
        return res.status(500).json({ error: 'Server error while fetching seats' });
    }
});
exports.default = router;
