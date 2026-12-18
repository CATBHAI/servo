# Servo demo (React + Supabase)

Customers find services on a live map, providers take jobs, an admin approves providers. Realtime via Supabase.

## Setup (about 10 minutes, free)
1. Create a free project at supabase.com.
2. Dashboard > Authentication > Providers > Email: turn OFF "Confirm email" (demo only).
3. Dashboard > SQL Editor: paste and run `supabase/schema.sql` (tables, security rules, demo providers).
4. Copy `.env.example` to `.env`; fill in Project URL and anon key (Project Settings > API).
5. `npm install` then `npm run dev`, open the printed URL.
6. Create an account in the app. To make yourself admin, run in the SQL Editor:
   `update public.profiles set role='admin' where id=(select id from auth.users where email='YOU@EMAIL');`
   then reload; an Admin tab appears.

## Try it
- Customer: tap a tile on the map, Book now, see it under My bookings.
- Provider tab: apply, then approve yourself in Admin. Go online, accept the job.
- Use two browsers (customer + provider) to watch status change live.

## Not built yet
Chatbot (button is a placeholder), payments, nearest-provider search (PostGIS), provider documents upload, React Native app.
