import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Job from './models/Job.js';
import bcrypt from 'bcryptjs';

dotenv.config();

async function run() {
  await connectDB(process.env.MONGO_URI);
  await User.deleteMany({});
  await Job.deleteMany({});
  const passwordHash = await bcrypt.hash('password123', 10);
  const employer = await User.create({ name: 'TechNest HR', email: 'hr@technest.com', passwordHash, role: 'employer' });
  const jobs = await Job.insertMany([
    {
      title: 'Front-End Developer (React)',
      company: 'TechNest Labs',
      location: 'Bengaluru, KA',
      type: 'Full-time',
      experience: '1-3',
      salaryBand: '6-10',
      salaryText: '₹8–10 LPA',
      tags: ['React', 'Tailwind', 'TypeScript'],
      description: 'Build delightful UI for a high-traffic job portal.',
      postedBy: employer._id
    },
    {
      title: 'HR Recruiter (IT)',
      company: 'HireBridge India',
      location: 'Hyderabad, TS',
      type: 'Full-time',
      experience: '1-3',
      salaryBand: '3-6',
      salaryText: '₹4.5–6 LPA',
      tags: ['Sourcing', 'ATS', 'Stakeholder Mgmt'],
      description: 'Own end-to-end hiring pipeline.' ,
      postedBy: employer._id
    }
  ]);
  console.log('Seeded:', { users: 1, jobs: jobs.length });
  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
