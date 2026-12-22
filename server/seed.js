import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from './models/User.js';
import Event from './models/Event.js';
import Registration from './models/Registration.js';
import Society from './models/Society.js';


dotenv.config();

// Dates are relative to today, so the events are always upcoming
const inDays = (days, hour) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
};

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  // WARNING: this wipes the four collections so the seed can be re-run
  await Promise.all([User.deleteMany({}), Event.deleteMany({}), Registration.deleteMany({}), Society.deleteMany({})]);

  // User.create runs the password-hashing hook (insertMany would not)
  const acm = await User.create({
    name: 'ACM Lead', email: 'acm@seecs.edu.pk', password: 'password123',
    role: 'organizer', societyName: 'ACM Student Chapter',
  });
  const photo = await User.create({
    name: 'Photo Lead', email: 'photo@seecs.edu.pk', password: 'password123',
    role: 'organizer', societyName: 'Photography Society',
  });
  const sports = await User.create({
    name: 'Sports Lead', email: 'sports@seecs.edu.pk', password: 'password123',
    role: 'organizer', societyName: 'Sports Society',
  });
  const drama = await User.create({
    name: 'Drama Lead', email: 'drama@seecs.edu.pk', password: 'password123',
    role: 'organizer', societyName: 'Drama & Music Society',
  });
  await Society.insertMany([
    { name: 'ACM Student Chapter', description: 'Talks, workshops and competitions in computing.', contactEmail: 'acm@seecs.edu.pk', status: 'approved', owner: acm._id },
    { name: 'Photography Society', description: 'Photo walks, exhibitions and editing sessions.', contactEmail: 'photo@seecs.edu.pk', status: 'approved', owner: photo._id },
    { name: 'Sports Society', description: 'Inter-department tournaments and fitness events.', contactEmail: 'sports@seecs.edu.pk', status: 'approved', owner: sports._id },
    { name: 'Drama & Music Society', description: 'Open mics, plays and concerts.', contactEmail: 'drama@seecs.edu.pk', status: 'pending', owner: drama._id },
  ]);
  const student = await User.create({
    name: 'Test Student', email: 'student@seecs.edu.pk', password: 'password123',
    program: 'BSCS', batch: '2023',
  });
  await User.create({ name: 'Admin', email: 'admin@seecs.edu.pk', password: 'password123', role: 'admin' });

  const base = (owner) => ({ society: owner.societyName, createdBy: owner._id });
  const events = await Event.insertMany([
    { ...base(acm), title: 'Tech Talk: Intro to AI', category: 'Tech', date: inDays(3, 17), registrationDeadline: inDays(2, 23), venue: 'Main Auditorium, Block A', capacity: 120, registeredCount: 1, description: 'An introductory talk on artificial intelligence with a live demo and a Q&A with guest speakers. No prior experience required.' },
    { ...base(acm), title: 'Web Development Workshop', category: 'Workshops', date: inDays(9, 10), venue: 'Computer Lab 2', capacity: 1, registeredCount: 1, description: 'A hands-on workshop that builds a small website from scratch. Laptops are required. (Full on purpose, to demo the sold-out state.)' },
    { ...base(photo), title: 'Photography Walk', category: 'Arts', date: inDays(4, 9), registrationDeadline: inDays(3, 23), venue: 'Campus Gardens', capacity: 40, description: 'A guided morning walk around the campus gardens with tips on composition and light.' },
    { ...base(sports), title: 'Annual Sports Gala', category: 'Sports', date: inDays(6, 15), venue: 'Sports Complex', capacity: 300, description: 'An afternoon of friendly matches, relay races and prizes across all departments.' },
    { ...base(photo), title: 'Open Mic Night', category: 'Cultural', date: inDays(8, 19), venue: 'Student Center Hall', capacity: 150, description: 'Sing, recite, perform or just listen. Sign up to get a seat on the stage.' },
    { ...base(sports), title: 'Inter Society Debate Night', category: 'Academic', date: inDays(5, 18), venue: 'Seminar Hall B', capacity: 80, description: 'Societies go head to head in a moderated debate on technology and society.' },
  ]);

  // The test student already holds a ticket for the first event
  await Registration.create({ user: student._id, event: events[0]._id });

  console.log('Seed complete. Logins (password: password123):');
  console.log('  student@seecs.edu.pk | acm@seecs.edu.pk | photo@seecs.edu.pk | sports@seecs.edu.pk | drama@seecs.edu.pk (pending society) | admin@seecs.edu.pk');
  await mongoose.disconnect();
};

run().catch((err) => { console.error(err); process.exit(1); });