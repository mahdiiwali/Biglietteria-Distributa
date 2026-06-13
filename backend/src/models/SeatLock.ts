import mongoose, { Schema, Document } from 'mongoose';

export interface ISeatLock extends Document {
  userId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  seatId: mongoose.Types.ObjectId;
  expiresAt: Date;
  createdAt: Date;
}

const SeatLockSchema: Schema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  eventId: {
    type: Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  seatId: {
    type: Schema.Types.ObjectId,
    ref: 'Seat',
    required: true,
    unique: true, // A seat can only have one active lock
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Create a TTL (Time-To-Live) index on the expiresAt field.
// MongoDB will automatically delete documents when expiresAt is reached.
SeatLockSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model<ISeatLock>('SeatLock', SeatLockSchema);
