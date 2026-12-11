import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import User from '../models/User.js';
import Venue from '../models/Venue.js';
import { SEED_EVENTS, SEED_VENUES } from './seedData.js';

async function runSeed() {
  await connectDatabase(env.mongoUri);

  try {
    const existingUsersBefore = await User.countDocuments();
    const existingBookingsBefore = await Booking.countDocuments();
    console.log(
      `Preserving existing collections -> Users: ${existingUsersBefore}, Bookings: ${existingBookingsBefore}`
    );

    // 1. Idempotent Venue Upserts
    const venueMap = new Map();
    let venuesInserted = 0;
    let venuesUpdated = 0;

    for (const v of SEED_VENUES) {
      const existing = await Venue.findOne({ name: v.name, city: v.city });
      if (!existing) {
        const created = await Venue.create(v);
        venueMap.set(`${v.name}::${v.city}`, created._id);
        venuesInserted += 1;
      } else {
        existing.state = v.state;
        existing.address = v.address;
        existing.capacity = v.capacity;
        await existing.save();
        venueMap.set(`${v.name}::${v.city}`, existing._id);
        venuesUpdated += 1;
      }
    }

    // 2. Idempotent Event Upserts (preserving ticketCategories & availability if event/bookings exist)
    let eventsInserted = 0;
    let eventsUpdated = 0;

    for (const ev of SEED_EVENTS) {
      const venueId = venueMap.get(`${ev.venueKey.name}::${ev.venueKey.city}`);
      if (!venueId) {
        throw new Error(`Missing seeded venue for ${ev.venueKey.name} (${ev.venueKey.city})`);
      }

      const existingEvent = await Event.findOne({ slug: ev.slug });
      if (!existingEvent) {
        await Event.create({
          title: ev.title,
          slug: ev.slug,
          sport: ev.sport,
          league: ev.league,
          participants: ev.participants,
          venue: venueId,
          eventDate: new Date(ev.eventDate),
          description: ev.description,
          image: ev.image,
          status: ev.status,
          ticketCategories: ev.ticketCategories,
        });
        eventsInserted += 1;
      } else {
        const hasBookings = await Booking.exists({ event: existingEvent._id });
        existingEvent.title = ev.title;
        existingEvent.sport = ev.sport;
        existingEvent.league = ev.league;
        existingEvent.participants = ev.participants;
        existingEvent.venue = venueId;
        existingEvent.eventDate = new Date(ev.eventDate);
        existingEvent.description = ev.description;
        existingEvent.image = ev.image;
        existingEvent.status = ev.status;

        // Only initialize ticketCategories if missing; never overwrite existing availability when bookings exist
        if (!hasBookings && (!existingEvent.ticketCategories || existingEvent.ticketCategories.length === 0)) {
          existingEvent.ticketCategories = ev.ticketCategories;
        }

        await existingEvent.save();
        eventsUpdated += 1;
      }
    }

    const existingUsersAfter = await User.countDocuments();
    const existingBookingsAfter = await Booking.countDocuments();

    console.log(`Venues -> inserted: ${venuesInserted}, updated: ${venuesUpdated}`);
    console.log(`Events -> inserted: ${eventsInserted}, updated: ${eventsUpdated}`);
    console.log(
      `Verification -> Users: ${existingUsersAfter}, Bookings: ${existingBookingsAfter}`
    );
  } finally {
    await disconnectDatabase();
  }
}

runSeed().catch((err) => {
  console.error(`Seed failed: ${err.message}`);
  process.exit(1);
});
