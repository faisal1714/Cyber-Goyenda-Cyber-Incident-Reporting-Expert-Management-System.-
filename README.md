# Cyber Goyenda - Cyber Incident Reporting & Expert Management System

Victims report cyber incidents, get instant template-based guidance, chat live with an
assigned cybersecurity expert and follow the case until it is resolved.

Course project - CSE-3642 Software Engineering Sessional, IIUC.

Project Done by Abrar Ahmed Wasi, Faisal Khan, Jawadul Islam

## Features
- Register / login (JWT + bcrypt) and Google sign-in
- Incident submission with keyword template engine and confidence score
- PDF incident report, incident history ("My Incidents"), case progress tracker
- Admin dashboard: incidents, experts (with login), expert requests, template CRUD, analytics
- Expert dashboard: assigned cases, status updates, chat
- Real-time user-expert chat (Socket.IO) with stored history
- Email / SMS notification on every status change (logged in the `notifications` table)
- Mobile-responsive UI, CI pipeline, unit/integration tests

## Tech stack
React, Tailwind CSS, Axios, Node.js, Express, MySQL, Socket.IO, Nodemailer, JWT, bcrypt, Vercel + Render.

## Run locally
```bash
# 1. database + default accounts
cd backend
cp .env.example .env        # fill DB password, JWT_SECRET, GOOGLE_CLIENT_ID
npm install
npm run seed                # creates schema, admin and demo expert logins

# 2. API (port 50--)
npm run dev

# 3. frontend (port 51--)
cd ../frontend
cp .env.example .env
npm install
npm run dev
```
Upgrading an existing database (v1, v2 or current)? **Back up first**, then run `npm run migrate` in `backend/`.
It is safe to re-run, never deletes data, and also covers what `migration_v2.sql` / `migration_google_auth.sql` did.
`npm run migrate -- --status` previews pending changes.


## Tests
```bash
cd backend && npm test      # template engine, access control, chat sockets, JWT, notifications
cd frontend && npm run build
```

## Notifications
Without `SMTP_HOST` / `SMS_API_URL` set, messages are only logged to the console (status `skipped`).
Set the variables in `backend/.env` to send real email / SMS.

## Deployment
- Backend -> Render (`render.yaml`), needs a hosted MySQL
- Frontend -> Vercel (`frontend/vercel.json`), set `VITE_API_URL` to the Render URL

## Documentation
- [Architecture](docs/ARCHITECTURE.md)
