## Features
- Register and log in (JWT, roles: student, organizer, admin)
- Organizers create, edit and delete events
- Search and filter events (database queries)
- Student registration with seat limit, duplicate block and QR ticket
- My Tickets page with cancel

## Prerequisites
Node.js 20.19+ and a MongoDB Atlas cluster (free M0).

## Setup

### 1. Backend
```bash
cd server
npm install
cp .env.example .env     # then fill in your values
npm run seed             # optional: loads sample data (wipes the database)
npm run dev              # http://localhost:5000/api/health
```
`.env` values: `PORT`, `MONGO_URI` (Atlas connection string including the `/societyhub` database name),
`JWT_SECRET` (any long random string), `CLIENT_URL` (`http://localhost:5173`).

### 2. Frontend
```bash
cd client
npm install
npm run dev              # http://localhost:5173
```
The Vite dev server proxies `/api` to the backend on port 5000.

## Demo accounts (after `npm run seed`, password `password123`)
| Role | Email |
|---|---|
| Student | student@seecs.edu.pk |
| Organizer | acm@seecs.edu.pk |
| Admin | admin@seecs.edu.pk |

## API overview
| Method | Route | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Public |
| GET | /api/auth/me | Logged in |
| GET | /api/events (search, category, sort, page) | Public |
| GET | /api/events/:id, /api/events/categories | Public |
| POST/PUT/DELETE | /api/events | Organizer, admin |
| POST | /api/registrations/:eventId | Student |
| GET | /api/registrations/mine | Student |
| PATCH | /api/registrations/:id/cancel | Student |

## Future work
Society approval flow, QR scanner and check-in, CSV attendance reports, email reminders, admin dashboard, password reset.

## Libraries
React, React Router, Axios, Vite, Express, Mongoose, bcryptjs, jsonwebtoken, qrcode, cors, dotenv.

## Deployment (Vercel + laptop tunnel)
The React app is hosted on Vercel. The Express API runs on a laptop and is exposed over HTTPS with a Cloudflare tunnel.
Vercel forwards `/api/*` to the tunnel (see `client/vercel.json`), so the browser only ever talks to the Vercel site.

1. Start the API: `cd server && npm run dev`
2. Start the tunnel: `cloudflared tunnel --url http://localhost:5000` (prints an `https://....trycloudflare.com` address)
3. Point Vercel at it: `node scripts/set-tunnel.mjs https://....trycloudflare.com`, then commit and push
4. Vercel settings: Root Directory `client`, framework Vite, build `npm run build`, output `dist`
5. In `server/.env`, set `CLIENT_URL` to the Vercel URL (used in email links)