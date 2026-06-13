import mongoose, { Schema, Document } from 'mongoose';

export interface ITicket extends Document {
  userId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  seatId: mongoose.Types.ObjectId;
  holderName: string;
  status: 'active' | 'used' | 'cancelled';
  qrCode: string;
  txHash?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TicketSchema: Schema = new Schema({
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
    unique: true, // Enforces that a seat is sold at most once
  },
  holderName: {
    type: String,
    required: true,
    trim: true,
  },
  status: {
    type: String,
    enum: ['active', 'used', 'cancelled'],
    default: 'active',
  },
  qrCode: {
    type: String,
    required: true,
    unique: true,
  },
  txHash: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

TicketSchema.pre('save', function(this: any) {
  this.updatedAt = new Date();
});

export default mongoose.model<ITicket>('Ticket', TicketSchema);
