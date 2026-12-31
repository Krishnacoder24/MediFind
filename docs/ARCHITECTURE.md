# MediFind — Technical Architecture Guide

> **Who is this guide for?** Engineers, technical recruiters, and contributors who want to understand how the frontend, backend, database, AI pipelines, real-time SSE stream, and cloud deployments fit together.

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    User["Patient / Pharmacist / Admin Browser"] -->|"HTTPS (SPA)"| Vercel["Vercel Frontend (React + Vite + Tailwind)"]
    Vercel -->|"REST JSON + JWT + SSE"| Railway["Railway Backend (Node.js + Express 5)"]
    Railway -->|"Mongoose ODM"| Mongo["MongoDB Atlas (13+ Collections)"]
    Mongo -->|"Change Streams"| Railway
    Railway -->|"Multimodal Vision & Triage"| Gemini["Google Gemini API (@google/genai)"]
    Railway -->|"Drug Labels & Interactions"| OpenFDA["OpenFDA Public API"]
    Railway -->|"Low-Stock Emails"| SMTP["Gmail SMTP (Nodemailer)"]
```

---

## 2. Repository Layout

```text
MediFind/
├── client/                         # React + Vite + Tailwind SPA (Vercel root: client)
│   ├── public/robots.txt           # Search crawler rules (served statically by Vercel)
│   ├── vercel.json                 # Catch-all rewrite to /index.html for SPA routes
│   └── src/
│       ├── components/             # Navbar, Footer, ProtectedRoute, AIAssistantDrawer
│       ├── contexts/               # AuthContext (JWT + role + user state)
│       ├── locales/                # i18next JSON bundles (en, hi, gu, mr, ta, bn)
│       ├── pages/                  # Lazy-loaded route pages (Patient, Pharmacy, Admin)
│       └── services/               # Axios instance (VITE_API_URL) + domain API modules
├── server/                         # Express 5 API server (Railway root: server)
│   ├── config/                     # MongoDB connection
│   ├── controllers/                # Business logic per domain
│   ├── jobs/                       # node-cron hourly low-stock & alert job
│   ├── middleware/                 # JWT auth, role guards, searchLogger
│   ├── models/                     # 13+ Mongoose schemas
│   ├── routes/                     # REST & SSE route definitions
│   └── services/                   # aiService (Gemini), openFdaService, stockStreamService
└── docs/                           # User Guide, Architecture, and ER Model
```

---

## 3. Key Technical Flows

### A. Real-Time Stock Updates (MongoDB Change Streams + SSE)
- **Endpoint:** `GET /api/medicines/:id/stream` (`server/services/stockStreamService.js`).
- When a pharmacist toggles stock (`PUT /api/pharmacy/inventory/:medicineId`) or uploads a bulk CSV, MongoDB emits an `Inventory` change event.
- The backend pushes that update immediately over **Server-Sent Events (SSE)** to any patient currently viewing `/medicines/:id/availability`, updating map markers and pharmacy cards in real time without polling.

### B. Medicine Search & Demand Logging
- **Endpoint:** `GET /api/medicines/search?q=...`
- Combines MongoDB regex + Indian brand/salt synonym matching (`local_results`) with live **OpenFDA** fallback (`openFDA_results`).
- `searchLogger` middleware asynchronously records searches (`SearchLog`) with city/pincode and `found_nearby` flags to power the Pharmacist **Shortage Heatmap** and **Analytics** without blocking search responses.

### C. AI Vision & Clinical Safety Pipeline (`server/services/aiService.js`)
1. **Medicine Strip / Box Scan (`POST /api/medicines/identify`):**
   - `multer` stores the uploaded image in memory (`buffer`) and passes it to Gemini Vision for structured JSON extraction (`name`, `generic_name`, `strength`, `manufacturer`).
   - Matched against `Medicine` in MongoDB; unmatched items can be queued into `PendingMedicine` for Super Admin approval before entering the global catalog.
2. **Prescription Scan (`POST /api/prescriptions/scan` & `/plan`):**
   - Extracts all medicines from handwritten/printed prescriptions, resolves them against nearby pharmacy inventory in parallel, and can compute a fewest-stops pickup plan.
3. **Plain-Language & Symptom Triage:**
   - `GET /api/medicines/:id/explain` translates clinical OpenFDA sections into plain language.
   - `POST /api/diseases/symptom-check` provides non-diagnostic symptom guidance and links to OTC/catalog categories.

### D. Geospatial Availability & 90-Minute Holds
- **Availability (`GET /api/medicines/:id/availability?lat=...&lng=...&radius=...`):**
  - Filters active/verified pharmacies within `1 / 5 / 10 / 20 km` using Haversine distance calculation and joins current `Inventory` status, quantity, and price.
- **Advance Intimation (`POST /api/intimations`):**
  - Creates a time-boxed hold (max 90 minutes) with a 4-digit `pickup_code` and optional caregiver name. Pharmacists confirm, mark ready, or mark collected from their dashboard.

### E. Auth, Security & CORS
- Passwords hashed with `bcryptjs`; sessions use 7-day signed **JWTs** (`jsonwebtoken`).
- Role guards (`protect`, `authorize("patient" | "pharmacist" | "admin")`) isolate patient, pharmacy, and super-admin endpoints.
- Pharmacies cannot log in until `is_verified: true` is approved by an Admin (assisted by automated `pre_screen` checks on license format, coordinates, and duplicate phone/address).
- `helmet()` sets backend security headers, `express.json({ limit: "1mb" })` caps payload size, `sanitizeRequest` strips MongoDB `$`/`.` operator keys, and IP-based rate limiters protect `/api/auth` (30/15m), AI endpoints (25/15m), and `/api` (300/15m).
- `cors()` restricts browser origins to the live Vercel frontend (`https://medi-find-rose.vercel.app`) and local dev (`http://localhost:5173`), while `client/vercel.json` enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Cross-Origin-Opener-Policy`.

---

## 4. Production Deployment Topology

| Component | Host | Root Directory | Key Environment Variables |
| :--- | :--- | :--- | :--- |
| **Frontend SPA** | Vercel | `client` | `VITE_API_URL=https://medifind-production-5ec51beb.up.railway.app/api` |
| **Backend API** | Railway | `server` | `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `EMAIL_USER`, `EMAIL_PASS` |
| **Database** | MongoDB Atlas | — | Replica Set enabled (required for Change Streams) |

---

**Next:** [README Overview](../README.md) · [Non-Technical User Guide](./USER_GUIDE.md) · [Database ER Model](./ER_MODEL.md)
