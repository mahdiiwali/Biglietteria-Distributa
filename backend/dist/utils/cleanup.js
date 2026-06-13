"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startLockCleanupJob = void 0;
const Seat_1 = __importDefault(require("../models/Seat"));
const SeatLock_1 = __importDefault(require("../models/SeatLock"));
// ============================================================================
// BACKGROUND CLEANUP DAEMON
// ============================================================================
// Description: Periodically queries the database for seat documents marked as
// 'locked'. It verifies if a corresponding non-expired 'SeatLock' document exists.
// If no valid lock exists, it updates the seat status back to 'available'
// and broadcasts this change to all clients via Socket.io.
const startLockCleanupJob = () => {
    console.log('🧹 Background seat lock cleanup daemon initialized');
    setInterval(async () => {
        try {
            // 1. Fetch all seats that are currently marked 'locked' in the database
            const lockedSeats = await Seat_1.default.find({ status: 'locked' });
            const now = new Date();
            for (const seat of lockedSeats) {
                // 2. Query for an active lock document on this seat
                const lock = await SeatLock_1.default.findOne({ seatId: seat._id });
                // 3. If there is no lock document, or if the lock's expiration time has passed
                if (!lock || lock.expiresAt < now) {
                    console.log(`🧹 Lock expired for seat ${seat.rowLabel}${seat.seatNumber} (Event: ${seat.eventId})`);
                    // Revert the seat status to 'available'
                    seat.status = 'available';
                    await seat.save();
                    // Delete the lock document if it still exists (expired but not yet reaped by MongoDB TTL index)
                    if (lock) {
                        await lock.deleteOne();
                    }
                    // 4. Broadcast the 'AVAILABLE' state to all clients in the event room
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
            }
        }
        catch (error) {
            console.error('❌ Error in lock cleanup daemon:', error);
        }
    }, 5000); // Executed every 5 seconds
};
exports.startLockCleanupJob = startLockCleanupJob;
