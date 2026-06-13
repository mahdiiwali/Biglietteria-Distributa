"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const EventSchema = new mongoose_1.Schema({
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
EventSchema.pre('validate', function () {
    if (this.startTime && this.endTime && this.startTime >= this.endTime) {
        this.invalidate('startTime', 'Start time must be strictly before end time');
    }
});
// Post-save trigger to automatically generate seat documents
EventSchema.post('save', async function (doc) {
    const Seat = mongoose_1.default.model('Seat');
    const totalSeats = doc.capacity;
    let rowNum = 1;
    let totalInserted = 0;
    const seatsToInsert = [];
    while (totalInserted < totalSeats) {
        let rowLabel = '';
        if (rowNum <= 26) {
            rowLabel = String.fromCharCode(65 + rowNum - 1);
        }
        else {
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
            }
            else {
                break;
            }
        }
        rowNum++;
    }
    try {
        await Seat.insertMany(seatsToInsert);
        console.log(`⚡ Automatically generated ${totalInserted} seats for Event: ${doc.title}`);
    }
    catch (error) {
        console.error('❌ Error generating seats for event:', error);
    }
});
exports.default = mongoose_1.default.model('Event', EventSchema);
