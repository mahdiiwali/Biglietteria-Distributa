import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Event from '../models/Event';
import Seat from '../models/Seat';
import Ticket from '../models/Ticket';
import SeatLock from '../models/SeatLock';
import { connectDB } from '../config/db';

// 1. Load environment variables from .env
dotenv.config();

const seedEvents = async () => {
  try {
    // 2. Establish a connection to MongoDB
    await connectDB();

    console.log('🗑️ Clearing existing events, seats, tickets, and seat locks...');
    // 3. Clear existing collection records to prevent duplicate key errors & orphaned data
    await Event.deleteMany({});
    await Seat.deleteMany({});
    await Ticket.deleteMany({});
    await SeatLock.deleteMany({});

    const now = new Date();
    const mockEvents = [
      {
        title: 'Milan vs Inter - Derby di Milano',
        description: 'Biglietti per il derby di Milano a San Siro. Scelta del posto disponibile.',
        venue: 'Stadio San Siro, Milano',
        // Packed football stadium with flares and crowd atmosphere — San Siro style
        imageUrl: 'https://www.milanocittastato.it/wp-content/uploads/2026/02/screenshot-2026-02-09-134629.jpg',
        startTime: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 27 * 60 * 60 * 1000),
        capacity: 80,
        price: 55.00,
      },
      {
        title: 'Taylor Swift - The Eras Tour',
        description: 'Concerto live allo Stadio Olimpico di Roma. Posti numerati.',
        venue: 'Stadio Olimpico, Roma',
        // Massive stadium concert with stage lights and huge crowd
        imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&auto=format&fit=crop&q=80',
        startTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000),
        capacity: 100,
        price: 89.99,
      },
      {
        title: 'Roma Opera - La Traviata',
        description: 'Spettacolo teatrale lirico presso il Teatro dell\'Opera di Roma.',
        venue: 'Teatro dell\'Opera di Roma',
        // Ornate opera house interior with gilded balconies and red curtains
        imageUrl: 'https://images.unsplash.com/photo-1580809361436-42a7ec204889?w=800&auto=format&fit=crop&q=80',
        startTime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
        capacity: 40,
        price: 45.00,
      },
      {
        title: 'Rock in Roma - Green Day',
        description: 'Festival Rock in Roma all\'Ippodromo delle Capannelle.',
        venue: 'Ippodromo delle Capannelle, Roma',
        // Outdoor rock festival with massive light rigs and crowd
        imageUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800&auto=format&fit=crop&q=80',
        startTime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000 + 5 * 60 * 60 * 1000),
        capacity: 90,
        price: 65.00,
      },
      {
        title: 'Cinema sotto le Stelle - Interstellar',
        description: 'Proiezione all\'aperto del capolavoro di Christopher Nolan.',
        venue: 'Piazza del Popolo, Roma',
        // Open-air cinema at night with chairs and large screen under stars
        imageUrl: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&auto=format&fit=crop&q=80',
        startTime: new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
        capacity: 50,
        price: 8.50,
      },
      {
        title: 'Stand-up Comedy - Luca Ravenna',
        description: 'Spettacolo di stand-up comedy dal vivo, posti limitati.',
        venue: 'Teatro Lirico Giorgio Gaber, Milano',
        // Comedian on stage under spotlight with laughing audience
        imageUrl: 'https://pleasestandup.it/wp-content/uploads/2025/05/luca-ravenna-flamingo.jpg',
        startTime: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
        capacity: 30,
        price: 20.00,
      }
    ];

    console.log('🌱 Inserting mock events into MongoDB...');
    // 5. Save all events. 
    // This triggers the post-save hooks inside Event.ts to auto-generate the seats!
    for (const eventData of mockEvents) {
      const newEvent = new Event(eventData);
      await newEvent.save();
    }

    console.log('✅ Database successfully seeded with events and seats!');
    // 6. Terminate process
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

// Execute seeder
seedEvents();
