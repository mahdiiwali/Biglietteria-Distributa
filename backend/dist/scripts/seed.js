"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const Event_1 = __importDefault(require("../models/Event"));
const Seat_1 = __importDefault(require("../models/Seat"));
const db_1 = require("../config/db");
// 1. Load environment variables from .env
dotenv_1.default.config();
const seedEvents = async () => {
    try {
        // 2. Establish a connection to MongoDB
        await (0, db_1.connectDB)();
        console.log('🗑️ Clearing existing events and seats...');
        // 3. Clear existing collection records to prevent duplicate key errors
        await Event_1.default.deleteMany({});
        await Seat_1.default.deleteMany({});
        const now = new Date();
        const mockEvents = [
            {
                title: 'Milan vs Inter - Derby di Milano',
                description: 'Biglietti per il derby di Milano a San Siro. Scelta del posto disponibile.',
                venue: 'Stadio San Siro, Milano',
                imageUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800&auto=format&fit=crop&q=60',
                startTime: new Date(now.getTime() + 24 * 60 * 60 * 1000), // Starts tomorrow
                endTime: new Date(now.getTime() + 27 * 60 * 60 * 1000), // Ends 3 hours later
                capacity: 80,
                price: 55.00,
            },
            {
                title: 'Taylor Swift - The Eras Tour',
                description: 'Concerto live allo Stadio Olimpico di Roma. Posti numerati.',
                venue: 'Stadio Olimpico, Roma',
                imageUrl: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800&auto=format&fit=crop&q=60',
                startTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000), // Starts in 2 days
                endTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000),
                capacity: 100,
                price: 89.99,
            },
            {
                title: 'Roma Opera - La Traviata',
                description: 'Spettacolo teatrale lirico presso il Teatro dell\'Opera di Roma.',
                venue: 'Teatro dell\'Opera di Roma',
                imageUrl: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&auto=format&fit=crop&q=60',
                startTime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000), // Starts in 5 days
                endTime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
                capacity: 40,
                price: 45.00,
            },
            {
                title: 'Rock in Roma - Green Day',
                description: 'Festival Rock in Roma all\'Ippodromo delle Capannelle.',
                venue: 'Ippodromo delle Capannelle, Roma',
                imageUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800&auto=format&fit=crop&q=60',
                startTime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000), // Starts in 10 days
                endTime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000 + 5 * 60 * 60 * 1000),
                capacity: 90,
                price: 65.00,
            },
            {
                title: 'Cinema sotto le Stelle - Interstellar',
                description: 'Proiezione all\'aperto del capolavoro di Christopher Nolan.',
                venue: 'Piazza del Popolo, Roma',
                imageUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=60',
                startTime: new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000), // Starts in 12 days
                endTime: new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
                capacity: 50,
                price: 8.50,
            },
            {
                title: 'Stand-up Comedy - Luca Ravenna',
                description: 'Spettacolo di stand-up comedy dal vivo, posti limitati.',
                venue: 'Teatro Lirico Giorgio Gaber, Milano',
                imageUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eed262?w=800&auto=format&fit=crop&q=60',
                startTime: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000), // Starts in 15 days
                endTime: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
                capacity: 30,
                price: 20.00,
            }
        ];
        console.log('🌱 Inserting mock events into MongoDB...');
        // 5. Save all events. 
        // This triggers the post-save hooks inside Event.ts to auto-generate the seats!
        for (const eventData of mockEvents) {
            const newEvent = new Event_1.default(eventData);
            await newEvent.save();
        }
        console.log('✅ Database successfully seeded with events and seats!');
        // 6. Terminate process
        process.exit(0);
    }
    catch (error) {
        console.error('❌ Error seeding database:', error);
        process.exit(1);
    }
};
// Execute seeder
seedEvents();
