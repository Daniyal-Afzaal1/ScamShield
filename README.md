<p align="center">
  <img src="docs/logo.png" alt="ScamShield logo" width="420">
</p>

<p align="center">
  <b>A community-driven platform to report and check scams.</b><br>
  Look up a suspicious link, phone number, social media account or online seller before trusting it, and report it with evidence so others stay safe.
</p>

## Why verified and unverified matter

Anyone can submit a report, so every new report starts as **Unverified**: a community claim, not a confirmed fact. Only an admin can mark a report **Verified** or **Rejected** after checking the evidence. The app always shows the difference, and the risk score cannot reach High from unverified claims alone.

## Features

- Search a link, phone number, account or seller (the same number in different formats is matched as one item)
- Submit reports with an optional evidence file (PNG, JPG or PDF, up to 5 MB)
- Six scam categories: Phishing, Fake call, Online shopping, Investment, Impersonation, Other
- Risk score (Low, Medium, High) calculated from the reports
- Admin review queue: verify or reject reports, add a note, download evidence
- User accounts and a "My reports" page that shows each report's status and admin note
- Safety tips (Learn page) and a chat assistant
- Rate limiting on reports and chat, private evidence storage

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React, Vite, Bootstrap |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas with Mongoose |
| Auth | JWT, bcrypt password hashing |
| File storage | Cloudinary (private, admin-only access) |
| Security | helmet, CORS, express-rate-limit, input validation, real file-type check |

## Project structure

```
ScamShield/
├── backend/
│   └── src/
│       ├── controllers/   auth, report, entity, admin, stats, awareness, chat
│       ├── routes/
│       ├── models/        user, category, entity, report, awarenessArticle, chatLog
│       ├── middlewares/   auth, multer, rateLimit, error
│       ├── utils/         ApiError, ApiResponse, asyncHandler, cloudinary, normalize, entityQuery, chatReply
│       ├── validations/
│       └── db/            connection and seed script
└── frontend/
    └── src/               App.jsx, api.js, data.js, assets, styles
```

## Getting started

You need **Node.js 18 or newer**, a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster and a free [Cloudinary](https://cloudinary.com) account.

### 1. Backend

```bash
cd backend
npm install
cp .env.sample .env      # then fill in the values (see below)
npm run seed             # creates the categories, safety tips and the admin user
npm run dev              # starts the API on http://localhost:5000
```

In MongoDB Atlas, create a database user and add your IP address under **Network Access**.

| Variable | Meaning |
|---|---|
| `PORT` | API port, default 5000 |
| `MONGODB_URL` | Atlas connection string (without a database name) |
| `CORS_ORIGIN` | Frontend address, e.g. `http://localhost:5173` |
| `ACCESS_TOKEN_SECRET` | Long random string used to sign login tokens |
| `ACCESS_TOKEN_EXPIRY` | Token lifetime, e.g. `1d` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The admin account created by `npm run seed` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary credentials |

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api
npm run dev              # opens on http://localhost:5173
```

Log in with the admin email and password from the backend `.env` to see the Admin page.

## Risk score

Calculated from the reports each time it is needed, never stored. Rejected reports are ignored, the total is capped at 100.

| Report | Points |
|---|---|
| Unverified, no file | 10 |
| Unverified, with file | 20 |
| Verified, no file | 30 |
| Verified, with file | 40 |

**60 or more is High, 30 to 59 is Medium, below 30 is Low.** An item with no verified report is capped at Medium (59), so unverified claims alone can never make it High.

## API overview

Base URL: `/api`. Responses are JSON. Protected routes need the header `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | Create an account |
| POST | `/auth/login` | public | Log in |
| GET | `/auth/me` | user | Current user |
| GET | `/stats` | public | Totals and reports per category |
| GET | `/entities` | public | Search (`q`, `type`, `category`, `status`, `sort`, `page`) |
| GET | `/entities/trending` | public | Top 8 by risk score |
| GET | `/entities/:id` | public | One item with its reports |
| GET | `/awareness` | public | Safety tips |
| POST | `/chat` | public | Chat assistant (30 messages per hour) |
| POST | `/reports` | guest or user | Submit a report, multipart with optional `evidence` file (5 per hour) |
| GET | `/reports/mine` | user | Your reports |
| GET | `/admin/reports` | admin | Review queue |
| PATCH | `/admin/reports/:id/status` | admin | Verify or reject, with optional note |
| GET | `/admin/stats` | admin | Pending count, reports per day, top categories |

Errors use the shape `{ "message": "...", "errors": { "field": "reason" } }`.

## Security notes

- Passwords are hashed with bcrypt; the role is never accepted from a request
- Evidence files are stored privately; admins get a temporary download link (10 minutes)
- The real file type is checked from the file contents, not only the file name
- Query values are type-checked and search text is escaped
- Never commit your `.env` file