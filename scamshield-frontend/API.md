# ScamShield API reference (for the backend and database)

Base URL: `/api` (the front end reads `VITE_API_URL`). JSON everywhere, except `POST /reports`, which is `multipart/form-data`.
Auth: `Authorization: Bearer <JWT>`. Roles: `user`, `admin`. Passwords hashed with bcrypt.
Errors: `{ "message": "...", "errors": { "field": "reason" } }` with 400, 401, 403, 404, 409 or 429.

## 1. Database tables (MySQL or PostgreSQL)

| Table | Columns |
|---|---|
| users | id PK, name, email UNIQUE, password_hash, role ENUM(user,admin) default user, created_at |
| categories | id PK, name UNIQUE (Phishing, Fake call, Online shopping, Investment, Impersonation, Other) |
| entities | id PK, type ENUM(URL,Phone,Account,Seller), value (as typed), normalized_value, UNIQUE(type, normalized_value), first_reported_at, last_reported_at |
| reports | id PK, entity_id FK, user_id FK (nullable for guests), category_id FK, description, status ENUM(Unverified,Verified,Rejected) default Unverified, admin_note, reviewed_by FK users, reviewed_at, created_at |
| evidence | id PK, report_id FK, file_path, mime_type, size_bytes |
| awareness_articles | id PK, category_id FK, title, body, created_at |
| chat_logs | id PK, user_id nullable, message, reply, created_at |

Normalising `normalized_value` (the front end does the same in `src/data.js`):
- Phone: digits only, leading `92` becomes `0`.
- URL: lowercase, strip `http(s)://`, `www.` and the trailing `/`.
- Account and Seller: trim and lowercase.

Reports are grouped under one entity, so ten reports of the same number show as one item.

## 2. Risk score (calculated, not stored)

For each non-rejected report of an entity, add 10 if Unverified or 30 if Verified, plus 10 if it has evidence. Cap the total at 100.
- 60 or more is **High**
- 30 to 59 is **Medium**
- below 30 is **Low**

## 3. Endpoints

### Auth
| Method | Path | Body | Response |
|---|---|---|---|
| POST | /auth/register | `{name,email,password}` (password 8+ chars) | 201 `{token,user}`; 409 if the email exists |
| POST | /auth/login | `{email,password}` | `{token,user:{id,name,email,role}}` |
| GET | /auth/me | none (Bearer) | `{id,name,email,role}` |

### Public
| Method | Path | Notes |
|---|---|---|
| GET | /stats | `{totalReports,verifiedReports,totalEntities,byCategory:[{category,count}]}` |
| GET | /entities/trending | top 8 entities by risk score |
| GET | /entities | search. Query: `q,type,category,status,sort(risk\|date),page,limit`. Response: `{items:[Entity],page,total}` |
| GET | /entities/:id | `Entity` plus `reports:[{id,description,status,createdAt,hasEvidence}]` (public view excludes private user data) |
| GET | /awareness | `[{id,category,title,body}]` |
| POST | /chat | `{message}` returns `{reply}`. Plug in the AI chatbot here. Rate limit this route |

Entity shape returned by the search endpoints:
```json
{ "id": 12, "type": "Phone", "value": "03000000123", "category": "Fake call",
  "reportCount": 2, "status": "Verified", "riskScore": 40, "riskLevel": "Medium",
  "lastReportedAt": "2026-12-11" }
```
`status` is Verified if any report is verified, otherwise Unverified.

### Reports (logged in, or guest if you allow it)
| Method | Path | Notes |
|---|---|---|
| POST | /reports | multipart fields: `type,value,category,description`, optional `evidence` file. Validate: phone `^0\d{10}$` after normalising, a URL needs a dot, description 15+ chars, file PNG, JPG or PDF up to 5 MB. Finds or creates the entity, saves the report as Unverified. Returns 201 `{id,entityId,status}` |
| GET | /reports/mine | the user's reports: `[{id,value,type,category,status,adminNote,createdAt}]` |

### Admin (role admin only, 403 otherwise)
| Method | Path | Notes |
|---|---|---|
| GET | /admin/reports | query `status=Unverified` (default), `page`. Items include description, evidence URL and reporter |
| PATCH | /admin/reports/:id/status | `{status:"Verified"\|"Rejected", note?}` sets reviewed_by and reviewed_at. Returns the updated report |
| GET | /admin/stats | pending count, reports per day, and top categories |

## 4. Back-end notes
- Rate limit: about 5 reports per hour per user or IP, and about 30 chat messages per hour.
- Use parameterised queries and sanitise text on input to stop SQL injection and XSS.
- Store uploads outside the web root, check the real MIME type, and serve files only to admins.
- Enable CORS for the front end's origin, and use `helmet` on Express.
- Seed the `categories` table and one admin user. The demo reports are in `src/data.js`.
- The front end client is `src/api.js`. It has one function per endpoint above.
