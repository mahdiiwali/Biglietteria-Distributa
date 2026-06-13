import mongoose, { Schema, Document } from 'mongoose';

export interface IEvent extends Document {
  title: string;
  description?: string;
  venue: string;
  imageUrl?: string;
  startTime: Date;
  endTime: Date;
  capacity: number;
  price: number;
  createdAt: Date;
}

const EventSchema: Schema = new Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
  },
  venue: {
    type: String,
    required: true,
    trim: true,
  },
  imageUrl: {
    type: String,
    trim: true,
  },
  startTime: {
    type: Date,
    required: true,
  },
  endTime: {
    type: Date,
    required: true,
  },
  capacity: {
    type: Number,
    required: true,
    min: 1,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Event validation: start time must be before end time
EventSchema.pre('validate', function(this: any) {
  if (this.startTime && this.endTime && this.startTime >= this.endTime) {
    this.invalidate('startTime', 'Start time must be strictly before end time');
  }
});

// Post-save trigger to automatically generate seat documents
EventSchema.post('save', async function(doc: any) {
  const Seat = mongoose.model('Seat');
  
  const totalSeats = doc.capacity;
  let rowNum = 1;
  let totalInserted = 0;
  const seatsToInsert = [];

  while (totalInserted < totalSeats) {
    let rowLabel = '';
    if (rowNum <= 26) {
      rowLabel = String.fromCharCode(65 + rowNum - 1);
    } else {
      rowLabel = String.fromCharCode(65 + Math.floor((rowNum - 1) / 26) - 1) + String.fromCharCode(65 + ((rowNum - 1) % 26));
    }

    for (let seatInRow = 1; seatInRow <= 10; seatInRow++) {
      if (totalInserted < totalSeats) {
        seatsToInsert.push({
          eventId: doc._id,
          rowLabel,
          seatNumber: seatInRow,
          status: 'available',
        });
        totalInserted++;
      } else {
        break;
      }
    }
    rowNum++;
  }

  try {
    await Seat.insertMany(seatsToInsert);
    console.log(`⚡ Automatically generated ${totalInserted} seats for Event: ${doc.title}`);
  } catch (error) {
    console.error('❌ Error generating seats for event:', error);
  }
});

export default mongoose.model<IEvent>('Event', EventSchema);
