import { Router, Response } from 'express';
import Seat from '../models/Seat';
import SeatLock from '../models/SeatLock';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// ============================================================================
// 1. LOCK A SEAT
// ============================================================================
// URL: POST /api/seats/:seatId/lock
// Description: Atomically updates a seat status to 'locked' to prevent double-booking,
// saves a SeatLock document with a 5-minute TTL, and broadcasts the update via WebSocket.
router.post('/:seatId/lock', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { seatId } = req.params;
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized: User session missing' });
  }

  try {
    // 1. Find the seat
    const seat = await Seat.findById(seatId);
    if (!seat) {
      return res.status(404).json({ error: 'Seat not found' });
    }

    // 2. Perform atomic check-and-update to prevent race conditions (double booking)
    // By searching for { _id: seatId, status: 'available' }, we ensure that if two clients
    // request a lock at the same microsecond, only one transaction succeeds in updating the document.
    const updatedSeat = await Seat.findOneAndUpdate(
      { _id: seatId, status: 'available' },
      { status: 'locked' },
      { new: true }
    );

    if (!updatedSeat) {
      // The seat is already locked or reserved by another transaction
      return res.status(409).json({ message: 'Posto non disponibile o già bloccato.' });
    }

    // 3. Create a SeatLock document in MongoDB
    // Mongoose is configured with a TTL index on `expiresAt` so MongoDB reaps these after they expire.
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes lock
    const newLock = new SeatLock({
      userId,
      eventId: seat.eventId,
      seatId: seat._id,
      expiresAt,
    });
    await newLock.save();

    // 4. Broadcast the 'LOCKED' seat status via WebSockets
    // We fetch the shared Socket.io instance from the global scope to push changes to other clients in real-time.
    const io = (global as any).io;
    if (io) {
      io.to(`event_${seat.eventId}`).emit('seat_update', {
        event_id: seat.eventId.toString(),
        seat_id: seat._id.toString(),
        row_label: seat.rowLabel,
        seat_number: seat.seatNumber,
        status: 'LOCKED',
        locked_by: userId,
      });
    }

    return res.json({
      message: 'Posto bloccato per 5 minuti',
      seat: {
        id: updatedSeat._id.toString(),
        status: 'LOCKED',
        locked_by: userId,
        lock_expires_at: expiresAt.toISOString(),
      },
    });
  } catch (error: any) {
    console.error('❌ Seat lock error:', error);
    
    // Rollback: if database error occurred after changing seat status but before saving the lock,
    // revert the seat status back to 'available' to keep DB state consistent.
    try {
      await Seat.updateOne({ _id: seatId, status: 'locked' }, { status: 'available' });
    } catch (rollbackError) {
      console.error('❌ Rollback error:', rollbackError);
    }
    
    return res.status(500).json({ error: 'Server error while locking seat' });
  }
});

// ============================================================================
// 2. RELEASE / UNLOCK A SEAT
// ============================================================================
// URL: POST /api/seats/:seatId/release
// Description: Manually releases a seat lock held by the current user and broadcasts the update.
router.post('/:seatId/release', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { seatId } = req.params;
  const userId = req.user?.id;

  try {
    // 1. Locate the lock document
    const lock = await SeatLock.findOne({ seatId });
    
    if (!lock) {
      // If the lock document is already deleted (e.g. by TTL daemon),
      // we still want to make sure the seat status is updated to 'available'
      const seat = await Seat.findById(seatId);
      if (seat && seat.status === 'locked') {
        seat.status = 'available';
        await seat.save();
        
        // Broadcast that the seat is now free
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
      return res.json({ message: 'Posto già rilasciato o scaduto' });
    }

    // 2. Authorization: only the user who owns the lock (or an administrator) can release it
    if (lock.userId.toString() !== userId && req.user?.role !== 'admin') {
      return res.status(403).json({ error: 'Non sei autorizzato a sbloccare questo posto' });
    }

    // 3. Delete the lock document from the database
    await lock.deleteOne();

    // 4. Update seat status to 'available'
    const seat = await Seat.findByIdAndUpdate(
      seatId,
      { status: 'available' },
      { new: true }
    );

    if (seat) {
      // 5. Broadcast 'AVAILABLE' state to all clients in the event room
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

    return res.json({ message: 'Posto sbloccato correttamente' });
  } catch (error) {
    console.error('❌ Seat release error:', error);
    return res.status(500).json({ error: 'Server error while releasing seat' });
  }
});

export default router;
