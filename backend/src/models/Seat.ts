import mongoose, { Schema, Document } from 'mongoose';

export interface ISeat extends Document {
  eventId: mongoose.Types.ObjectId;
  rowLabel: string;
  seatNumber: number;
  status: 'available' | 'locked' | 'reserved';
  createdAt: Date;
}

const SeatSchema: Schema = new Schema({
  eventId: {
    type: Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  rowLabel: {
    type: String,
    required: true,
  },
  seatNumber: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['available', 'locked', 'reserved'],
    default: 'available',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Enforce a unique seat index per event to prevent double-booking at schema level
SeatSchema.index({ eventId: 1, rowLabel: 1, seatNumber: 1 }, { unique: true });

export default mongoose.model<ISeat>('Seat', SeatSchema);
