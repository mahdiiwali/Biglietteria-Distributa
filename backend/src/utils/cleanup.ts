import mongoose from 'mongoose';
import Seat from '../models/Seat';
import SeatLock from '../models/SeatLock';

// ============================================================================
// BACKGROUND CLEANUP DAEMON
// ============================================================================
// Description: Periodically queries the database for seat documents marked as
// 'locked'. It verifies if a corresponding non-expired 'SeatLock' document exists.
// If no valid lock exists, it updates the seat status back to 'available'
// and broadcasts this change to all clients via Socket.io.
export const startLockCleanupJob = () => {
  console.log('🧹 Background seat lock cleanup daemon initialized');

  setInterval(async () => {
    try {
      // 1. Fetch all seats that are currently marked 'locked' in the database
      const lockedSeats = await Seat.find({ status: 'locked' });
      
      const now = new Date();

      for (const seat of lockedSeats) {
        // 2. Query for an active lock document on this seat
        const lock = await SeatLock.findOne({ seatId: seat._id });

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
          const io = (global as any).io;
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
    } catch (error) {
      console.error('❌ Error in lock cleanup daemon:', error);
    }
  }, 5000); // Executed every 5 seconds
};
