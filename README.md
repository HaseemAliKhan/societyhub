# SocietyHub

**Discover. Connect. Participate.**

SocietyHub is a MERN web application where campus societies post events, students find and
register for them and receive a QR ticket, and organizers scan the ticket at the door so
attendance is recorded automatically. Admins approve societies and moderate the platform.

CS344 Web Engineering, group project.

- Live site (front end, Vercel): (https://societyhub-two.vercel.app)
- Backend API (Render): https://societyhub-g0mr.onrender.com/
- Note: the Render free service sleeps when idle, so the first request can take about a minute.

## Team
- Bilal Ahmad (504565, Team Lead): back end
- Hafiz Muhammad Haseem Ali Khan (518216): front end

## Features
- Accounts and roles (student, organizer, admin) with JWT sessions and server-side role checks
- Profile editing and password reset by emailed single-use link
- Society application, admin approval or rejection with a reason, public society pages
- Event creation, editing and deletion with poster upload; seat limits and registration deadlines
- Search and filters (keyword, category, society, date range, sort) driven by database queries
- Registration with atomic seat limit, duplicate blocking, QR ticket, confirmation email and cancellation
- QR check-in with the phone camera, reasons for rejected tickets, live attendee list, manual check-in, CSV export
- Organizer dashboard (registrations vs attendance) and admin dashboard (statistics, users, events)
- 24-hour reminder emails
- Security: bcrypt hashing, rate limiting, helmet headers, NoSQL-injection filtering, validation, upload checks

## Tech stack
React 19 + Vite, React Router, Axios, html5-qrcode, Node.js 22, Express 5, MongoDB Atlas with Mongoose 9,
jsonwebtoken, bcryptjs, helmet, express-rate-limit, multer, qrcode, nodemailer, cors, dotenv, compression.
All libraries are open source.

## Prerequisites
Node.js 20.19 or newer and a free MongoDB Atlas cluster (M0).

## Run locally

### 1. Back end
```bash
cd server
npm install
cp .env.example .env      # then fill in MONGO_URI, JWT_SECRET and CLIENT_URL
npm run seed              # loads sample data (WIPES the database, run once on an empty one)
npm run dev               # http://localhost:5000/api/health
```

### 2. Front end
```bash
cd client
npm install
npm run dev               # http://localhost:5173
```
The Vite dev server proxies `/api` to the back end on port 5000.

### Environment variables (server/.env)
| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | yes | Atlas connection string including the `/societyhub` database name |
| `JWT_SECRET` | yes | Signing secret; 32+ random characters are required in production |
| `CLIENT_URL` | yes | Allowed front-end origin and base URL for email links |
| `PORT` | no | Defaults to 5000 |
| `NODE_ENV` | no | `production` enables the strict secret check |
| `TRUST_PROXY` | no | Number of proxies in front of the API (2 for Vercel + Render) |
| `SMTP_*`, `MAIL_FROM` | no | Real SMTP; if empty, a free Ethereal test inbox is used and preview links are printed in the terminal |
| `BREVO_API_KEY`, `MAIL_SENDER_EMAIL` | no | Email through Brevo's HTTPS API in production |

Never commit `.env`.

## Demo accounts (after `npm run seed`, password `password123`)
| Role | Email |
|---|---|
| Student | student@seecs.edu.pk |
| Organizer (approved) | acm@seecs.edu.pk, photo@seecs.edu.pk, sports@seecs.edu.pk |
| Organizer (pending society) | drama@seecs.edu.pk |
| Admin | admin@seecs.edu.pk |

Change these passwords before sharing a public deployment.

## Deployment
- **Front end: Vercel.** Root Directory `client`, framework Vite, build `npm run build`, output `dist`.
  `client/vercel.json` rewrites `/api/*` to the back end, so the browser only talks to one HTTPS origin.
  To point it at another back end URL run `node scripts/set-tunnel.mjs https://your-backend-url`, then commit and push.
- **Back end: Render.** Root Directory `server`, build `npm install`, start `npm start`, health check `/api/health`.
  Set `NODE_ENV`, `NODE_VERSION=22`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `TRUST_PROXY`, `BREVO_API_KEY` and
  `MAIL_SENDER_EMAIL` in the Render dashboard.
- **Database: MongoDB Atlas.** Allow network access from Render (or from anywhere for a demo).

## Project structure
```
client/    React app (pages, components, context, api, styles)
server/    Express API (config, models, controllers, routes, middleware, jobs, utils, seed.js)
scripts/   set-tunnel.mjs (updates the API address in client/vercel.json)
```

## API overview
| Area | Routes |
|---|---|
| Auth | `POST /api/auth/register`, `/login`, `/forgot`, `/reset/:token`; `GET /api/auth/me`, `/reset/:token`; `PUT /api/auth/profile`, `/password` |
| Events | `GET /api/events` (search, category, society, from, to, sort, page), `/categories`, `/:id`, `/mine`, `/mine/summary`; `POST`, `PUT`, `DELETE /api/events`; `POST /api/events/:id/poster`; `GET /api/posters/:id` |
| Societies | `GET /api/societies`, `/:id`, `/mine`, `/admin/all`; `PUT /api/societies/mine`; `PATCH /api/societies/:id/review` |
| Registrations | `POST /api/registrations/:eventId`, `/checkin`; `GET /mine`, `/event/:eventId`; `PATCH /:id/cancel`, `/:id/checkin` |
| Admin | `GET /api/admin/stats`, `/users`, `/events`; `PATCH /api/admin/users/:id/active` |
| Health | `GET /api/health` |

## Testing
47 manual test cases cover every implemented requirement, security measure and the deployed site;
they are documented in the project report.

## Future work
Always-on hosting and a custom domain, an automated test suite, field-level encryption for sensitive data,
society logo upload, calendar export and push or SMS reminders.