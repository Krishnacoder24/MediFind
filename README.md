# MediFind

> **Real-time medicine availability platform** helping rural and urban patients locate in-stock medicines nearby, scan prescriptions, check drug interactions, and reserve stock before stepping out.

**Live Demo:** **[https://medi-find-rose.vercel.app/](https://medi-find-rose.vercel.app/)**  
**Backend API:** **[https://medifind-production-5ec51beb.up.railway.app/medifind](https://medifind-production-5ec51beb.up.railway.app/medifind)**

> **90-Second Demo Video & GIF:** *(Add your recorded demo GIF / YouTube unlisted video link here once uploaded)*
> ```markdown
> ![MediFind Live Demo](./docs/demo.gif)
> [![Watch 90s Demo Video](https://img.shields.io/badge/YouTube-Watch_90s_Demo-red?style=for-the-badge&logo=youtube)](YOUR_UNLISTED_YOUTUBE_URL)
> ```

---

## Tech Stack

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express_5-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Railway](https://img.shields.io/badge/Railway-0B0D0E?style=for-the-badge&logo=railway&logoColor=white)

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, React Router, Axios, Leaflet (`react-leaflet`), PapaParse, Recharts, i18next (6 languages) |
| **Backend** | Node.js (ES Modules), Express 5, MongoDB & Mongoose, `node-cron`, `multer`, `csv-parser`, `nodemailer` |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `morgan` |
| **AI & Clinical Data** | Google Gemini SDK (`@google/genai`), OpenFDA Drug Label API |
| **Real-Time** | MongoDB Change Streams + Server-Sent Events (SSE) |
| **Deployment** | Vercel (`/client`) + Railway (`/server`) + MongoDB Atlas |

---

## Problem Statement

Across rural and urban India, patients and elderly caregivers frequently travel from pharmacy to pharmacy only to discover an urgent medicine is out of stock—wasting critical time and money. At the same time:
- Patients struggle to read handwritten prescriptions, understand side effects in their own language, or spot dangerous drug-to-drug interactions.
- Local pharmacies lack visibility into what medicines nearby patients are searching for but unable to find.

**MediFind** bridges this gap by combining **real-time pharmacy inventory updates (SSE)**, **photo & prescription scanning**, **interactive radius maps**, **90-minute pickup holds**, and **local shortage heatmaps** in one multilingual web app.

---

## Key Features

### 1. For Patients & Caregivers
- **Medicine Search & Photo Identification:** Search by name (with Indian brand/salt synonyms) or snap a photo of a medicine strip/box for instant identification and OpenFDA clinical details.
- **Prescription Scan & Pickup Planner:** Upload handwritten or printed prescriptions to extract all medicines and check nearby pharmacy stock in parallel.
- **Live Availability Map:** Interactive Leaflet map with `1 / 5 / 10 / 20 km` radius rings, color-coded stock pins, one-tap **Call / Directions**, and **live SSE updates** when a pharmacist toggles stock.
- **Advance Intimation (90-Min Hold):** Reserve in-stock medicine for up to 90 minutes with a 4-digit pickup code (supports caregiver/neighbor pickup).
- **Drug Interaction Checker & Medical History:** Check up to 5 medicines for `minor` / `moderate` / `major` interactions via OpenFDA, track diagnosed conditions, and manage daily refill schedules.
- **6-Language Support:** Instant UI switching across **English, Hindi, Gujarati, Marathi, Tamil, and Bengali** (`i18next` + `localStorage`).
- **Care Assistant Drawer:** Built-in conversational drawer for symptom guidance and prescription pickup planning.

### 2. For Pharmacists
- **One-Click Stock Toggle:** Update medicine status (`Available` / `Low` / `Out of Stock`), quantity, price, and expiry date from a fast dashboard or full inventory table.
- **Bulk CSV Upload:** Preview `.csv` inventory files in-browser with PapaParse (`medicine_name, stock_status, quantity`) and bulk-upsert with per-row error reporting.
- **Shortage Heatmap & Analytics:** Recharts view of top-20 area searches (`Today / Week / Month`), patients found via MediFind, 14-day stockout history, and `30 / 60 / 90`-day expiry alerts.
- **Automated Low-Stock & Restock Alerts:** Hourly cron checks plus patient restock waitlists and Gmail SMTP alerts.

### 3. For Super Admins
- **Verification & Safety Queue:** Pre-screened pharmacy onboarding approvals, AI-enriched unmatched medicine approvals, and flagged drug interaction verification.

---

## Table of Contents

- [Demo & Live Links](#medifind)
- [Documentation (Start Here)](#-documentation-start-here)
- [Tech Stack](#tech-stack)
- [Problem Statement](#problem-statement)
- [Key Features](#key-features)
- [Safety & Ethics](#safety--ethics)
- [How to Run Locally](#how-to-run-locally)
- [Project Structure](#project-structure)
- [Frontend Web App (`/client`)](#frontend-web-app-client)
- [Database Design (13 Entities)](#database-design-13-entities)
- [API Reference](#api-reference)
- [Architecture Decisions](#architecture-decisions)
- [Future Roadmap](#future-roadmap)

---

## Documentation (Start Here)

Whether you are reviewing MediFind as a **non-technical user/judge** or as a **software engineer**, pick the guide built for you:

| Guide | Who It's For | What You'll Learn |
| :--- | :--- | :--- |
| **[User & Product Guide](./docs/USER_GUIDE.md)** | Patients, Pharmacists, Judges, Non-Tech Reviewers | Plain-English walkthrough of every feature, step-by-step workflows, and safety rules |
| **[Technical Architecture](./docs/ARCHITECTURE.md)** | Developers, Recruiters, Contributors | System diagram, SSE real-time pipeline, AI vision flow, auth/CORS, and deployment setup |
| **[Database ER Model](./docs/ER_MODEL.md)** | Backend & Database Engineers | All 13+ MongoDB/Mongoose collections, cardinalities, and schema diagram |

---

## Safety & Ethics

- **Medical Disclaimer:** MediFind is an informational and inventory-discovery tool only. It does **not** provide medical diagnoses, prescribe medication, or replace a licensed doctor or pharmacist. Every page footer and clinical panel displays a clear medical disclaimer.
- **Drug Interaction & Clinical Warnings:** Interaction checks (`minor` / `moderate` / `major`) are sourced from OpenFDA drug labels, and flagged/low-confidence pairs are queued for admin/pharmacist review. Always confirm dosage and interactions with a qualified healthcare professional before taking any medication.
- **AI Transparency & Guardrails:** Vision-based medicine/prescription extraction and symptom guidance use Google Gemini as an assistive step only. Extracted medicine names are matched against verified catalog records, and unverified medicines go through an admin approval queue (`PendingMedicine`) before entering the global catalog.
- **No Unconsented Auto-Actions & Privacy:** Pharmacy reservations (`AdvanceIntimation`) require explicit user confirmation, expire automatically after 90 minutes, and do not process online payments. Passwords are hashed with `bcryptjs` and routes are protected by role-scoped JWT middleware.

---

## How to Run Locally

### 1. Backend (`/server`)

```bash
cd server
npm install
```

Create `server/.env`:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_16_char_app_password
```

Seed sample Ahmedabad data (optional) and start the server:
```bash
node seed.js
npm start
```

### 2. Frontend (`/client`)

```bash
cd client
npm install
```

Create `client/.env` (optional — defaults to `http://localhost:5000/api`):
```env
VITE_API_URL=http://localhost:5000/api
```

Start the Vite development server:
```bash
npm run dev
```

---

## Project Structure

```text
MediFind/
├── client/                     # React + Vite + Tailwind frontend (deployed on Vercel)
│   ├── vercel.json             # SPA rewrite rule for client-side routing
│   └── src/
│       ├── components/         # Navbar, Footer, ProtectedRoute, AIAssistantDrawer
│       ├── contexts/           # AuthContext (JWT, user & role state)
│       ├── locales/            # i18next translations (en, hi, gu, mr, ta, bn)
│       ├── pages/              # Home, Search, MedicineInfo, AvailabilityMap, PhotoUpload, Auth, Dashboards
│       └── services/           # Axios API client & domain services
├── server/                     # Express 5 + MongoDB backend (deployed on Railway)
│   ├── config/                 # Database & environment config
│   ├── controllers/            # Route handlers
│   ├── jobs/                   # Automated low-stock cron jobs
│   ├── middleware/             # JWT auth, role guards, searchLogger
│   ├── models/                 # 13+ Mongoose schemas
│   ├── routes/                 # REST & SSE route definitions
│   └── services/               # Gemini AI, OpenFDA, Change Stream SSE, Email
├── docs/                       # ER Model & architecture docs
└── README.md
```

---

## Frontend Web App (`/client`)

Built with **React + Vite + Tailwind CSS**, `i18next` (**6 Indian languages**: English, Hindi, Gujarati, Marathi, Tamil, Bengali), code-split lazy routes, role-separated navigation, Axios JWT interceptors, and a conversational **Care Assistant** drawer:

| Route | Page | Key Capabilities |
| :--- | :--- | :--- |
| `/` | **Landing Page** | Hero search bar, photo upload shortcut, 3-step guide, stats, medical disclaimer |
| `/search` | **Medicine Search** | Live search results, loading skeletons, category & prescription badges |
| `/medicines/:id` | **Medicine Info** | MongoDB + OpenFDA clinical details, **"Explain simply"** toggle, **"Add to My Cabinet"** modal |
| `/medicines/:id/availability` | **Live Availability Map** | Split-screen pharmacy list + Leaflet map, geolocation + Ahmedabad demo, `1/5/10/20 km` radius ring, color-coded price/stock pins, Call & Directions, live SSE updates |
| `/identify` | **Photo & Prescription Scan** | Medicine strip drag-and-drop/camera identification (with pre-loaded availability) + separate **Prescription Scan** tab with bulk **"Add all to cabinet"** |
| `/patient/register` | **Patient Registration** | Validated sign-up (email, 10-digit phone, min 8-char password, city, pincode, language) storing 7-day JWT and redirecting to dashboard |
| `/patient/login` | **Patient Login** | Email/password sign-in storing JWT & user profile in React `AuthContext` |
| `/patient/dashboard` | **Patient Dashboard** | 4 stat cards (saved, scheduled, active alerts, days to refill), low-stock progress bars with **Find nearby**, saved list, and recent alerts |
| `/patient/history` | **Medical History** | Search & add diagnosed conditions with severity badges (`mild`/`moderate`/`severe`) and recommended medicines with **Find availability** |
| `/interactions` | **Drug Interaction Checker** | Check up to 5 medicines at once against OpenFDA labels with `minor`/`moderate`/`major` severity badges |
| `/alerts` | **Alerts & Restock** | Sorted notifications (`All` / `Unread` / `Read`), click-to-read, restock alert creator, and nearest live availability |
| `/pharmacy/register` | **Pharmacy Registration** | 3-step onboarding with interactive Leaflet map pin picker and admin verification gate |
| `/pharmacy/login` | **Pharmacy Login** | Sign-in with `is_verified` check (pending verification warning until approved by admin) |
| `/pharmacy/dashboard` | **Pharmacy Dashboard** | 4 inventory stat cards, one-click status toggle (`Available` / `Low` / `Out`), low-stock warnings, and today's area search activity |
| `/pharmacy/inventory` | **Inventory Management** | Search, sort (`name`/`status`/`expiry`), inline edit, add from catalog, delete, and bulk status update |
| `/pharmacy/inventory/bulk` | **Bulk CSV Upload** | PapaParse CSV preview (`medicine_name, stock_status, quantity`), downloadable template, and per-row upload results |
| `/pharmacy/heatmap` | **Shortage Heatmap** | Recharts top-20 area search bar chart (green stocked vs red unstocked), `Today / Week / Month` filter, and quick **+ Add to inventory** |
| `/pharmacy/analytics` | **Pharmacy Analytics** | Patients found via MediFind, top weekly searches, 14-day stockout alert history chart, and `30 / 60 / 90` day expiry alerts |
| `/admin/login` & `/admin/dashboard` | **Super Admin Portal** | Full control center to approve pharmacies/medicines/interactions, manage users & stores, and edit the medicine catalog |

---

## Database Design (13 Entities)

Full Entity Relationship model, cardinalities, and attributes: **[View ER Model → `docs/ER_MODEL.md`](./docs/ER_MODEL.md)**

`User` · `Patient` · `PharmacyUser` · `Pharmacy` · `Medicine` · `Inventory` · `PatientMedicine` · `Alert` · `SearchLog` · `Disease` · `PatientMedicalHistory` · `MedicineDisease` · `AdvanceIntimation`

---

## API Reference

<details>
<summary><strong>Health & Authentication (<code>/api/auth</code>)</strong></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/medifind` | Public | Server health check |
| `POST` | `/api/auth/patient/register` | Public | Register patient (`User` + `Patient`), returns 7-day JWT |
| `POST` | `/api/auth/patient/login` | Public | Patient login, returns 7-day JWT |
| `POST` | `/api/auth/pharmacy/register` | Public | Register pharmacy owner (pending admin verification) |
| `POST` | `/api/auth/pharmacy/login` | Public | Pharmacy login (requires `is_verified: true`) |
| `POST` | `/api/auth/admin/login` | Public | Admin login |
| `GET` | `/api/auth/me` | Bearer JWT | Get current logged-in user profile |

</details>

<details>
<summary><strong>Medicines, AI Vision & Live Stream (<code>/api/medicines</code>, <code>/api/prescriptions</code>, <code>/api/diseases</code>)</strong></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/medicines/search?q=paracetamol` | Public | Search MongoDB + OpenFDA with Indian synonym mapping (`searchLogger`) |
| `GET` | `/api/medicines/:id/info` | Public | Medicine details + OpenFDA clinical sections |
| `GET` | `/api/medicines/:id/explain` | Public | Plain-English patient summary via Gemini AI |
| `GET` | `/api/medicines/interactions?drugs=a,b` | Public | OpenFDA drug-drug interaction check (`minor`/`moderate`/`major`) |
| `GET` | `/api/medicines/:id/availability?lat=23.02&lng=72.57&radius=5` | Public | Haversine-sorted nearby pharmacies (`searchLogger`) |
| `GET` | `/api/medicines/:id/stream` | Public | SSE stream pushing live `Inventory` changes from MongoDB Change Streams |
| `POST` | `/api/medicines/identify` | Public | Identify medicine packaging photo (`image`) via Gemini Vision |
| `POST` | `/api/prescriptions/scan` | Public | Extract medicines from prescription (`image`) & check stock in parallel |
| `POST` | `/api/prescriptions/plan` | Public | Agentic Prescription-to-Pickup fewest-stops plan (max 8 medicines) |
| `GET` | `/api/diseases?q=fever` | Public | Search public disease & symptom catalog |
| `GET` | `/api/diseases/:id/medicines` | Public | Recommended medicines for a disease (`MedicineDisease`) |
| `POST` | `/api/diseases/symptom-check` | Public | Natural-language symptom triage via Gemini AI |

</details>

<details>
<summary><strong>Patient Cabinet, Alerts & Advance Intimation (<code>/api/patient</code>, <code>/api/alerts</code>, <code>/api/intimations</code>)</strong></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/patient/medicines` | Patient JWT | List cabinet medicines (`?type=scheduled|as_needed|saved`) |
| `POST` | `/api/patient/medicines` | Patient JWT | Add medicine to cabinet with schedule & quantity |
| `PUT` | `/api/patient/medicines/:id` | Patient JWT | Update `quantity_remaining`, schedule, or notes |
| `DELETE` | `/api/patient/medicines/:id` | Patient JWT | Remove medicine from cabinet |
| `GET` | `/api/patient/history` | Patient JWT | List patient medical conditions |
| `POST` | `/api/patient/history` | Patient JWT | Add condition to medical history |
| `DELETE` | `/api/patient/history/:id` | Patient JWT | Remove condition from medical history |
| `GET` | `/api/patient/history/medicines` | Patient JWT | Recommended medicines for patient's conditions |
| `GET` | `/api/alerts` | Bearer JWT | Get user alerts (`?unread=true`) |
| `PUT` | `/api/alerts/:id/read` | Bearer JWT | Mark alert as read |
| `POST` | `/api/alerts/restock` | Patient JWT | Set restock alert for an out-of-stock medicine |
| `POST` | `/api/intimations` | Patient JWT | Reserve stock (max 90 min, 4-digit `pickup_code`, caregiver support) |
| `GET` | `/api/intimations/patient` | Patient JWT | List patient's reservations |
| `GET` | `/api/intimations/pharmacy` | Pharmacist JWT | List incoming pharmacy reservations |
| `PUT` | `/api/intimations/:id/status` | Pharmacist JWT | Update status (`confirmed`, `ready`, `collected`, `cancelled`) |

</details>

<details>
<summary><strong>Pharmacy Inventory, Heatmap & Admin (<code>/api/pharmacy</code>, <code>/api/admin</code>)</strong></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/pharmacy/inventory` | Pharmacist JWT | List pharmacy inventory with `stock_status` |
| `POST` | `/api/pharmacy/inventory` | Pharmacist JWT | Add medicine to pharmacy inventory |
| `PUT` | `/api/pharmacy/inventory/:medicineId` | Pharmacist JWT | Update stock quantity, price, or expiry |
| `DELETE` | `/api/pharmacy/inventory/:medicineId` | Pharmacist JWT | Remove medicine from inventory |
| `POST` | `/api/pharmacy/inventory/bulk` | Pharmacist JWT | Bulk CSV upsert (`medicine_name, stock_status, quantity`) |
| `GET` | `/api/pharmacy/heatmap` | Pharmacist JWT | Top 20 searched medicines in city/pincode (`?range=today|week|month`) |
| `GET` | `/api/pharmacy/advisor` | Pharmacist JWT | Agentic Reorder & Demand Advisor summary |
| `GET` | `/api/pharmacy/analytics` | Pharmacist JWT | Patients found nearby, weekly top searches, 14d stock history, 30/60/90d expiry |
| `GET` | `/api/pharmacy/alerts-summary` | Pharmacist JWT | Low-stock items with threshold + patient restock waiting counts |
| `GET` | `/api/admin/pharmacies/pending` | Admin JWT | List pending pharmacies with automated `pre_screen` summary |
| `PUT` | `/api/admin/pharmacies/:id/verify` | Admin JWT | Approve or revoke pharmacy verification |
| `GET` | `/api/admin/medicines/pending` | Admin JWT | List AI-enriched unmatched medicines awaiting approval |
| `PUT` | `/api/admin/medicines/:id/approve` | Admin JWT | Approve or reject `PendingMedicine` draft into `Medicine` |
| `GET` | `/api/admin/interactions/pending` | Admin JWT | List flagged drug interactions (`minor` or confidence `< 80%`) |
| `PUT` | `/api/admin/interactions/:id/verify` | Admin JWT | Verify or override flagged `DrugInteraction` severity |
| `GET` | `/api/admin/overview` | Admin JWT | Overview counts across users, pharmacies, medicines, and pending queues |
| `GET` / `DELETE` | `/api/admin/users` & `/users/:id` | Admin JWT | List or remove non-admin users |
| `GET` / `DELETE` | `/api/admin/pharmacies` & `/pharmacies/:id` | Admin JWT | List or remove any pharmacy and its inventory |
| `POST` / `DELETE` | `/api/admin/medicines` & `/medicines/:id` | Admin JWT | Add or remove medicines in the global catalog |

</details>

---

## Architecture Decisions

<details>
<summary><strong>Why Gemini Vision instead of SuryaOCR / PaddleOCR for Prescription & Medicine Scanning?</strong></summary>

1. **End-to-End Structured Extraction:** Traditional OCR returns raw unstructured text (clinic headers, dates, signatures), still requiring an LLM afterward to extract medicine names. Gemini Vision performs reading and structured JSON extraction in a single step.
2. **Handwriting & Medical Context:** Doctor prescriptions are frequently cursive or abbreviated (e.g., `Tab. Dolo 650`), where general-purpose OCR struggles. A multimodal LLM uses medical context to infer the intended drug names.
3. **Deployment Simplicity:** Isolating Gemini behind `server/services/aiService.js` keeps the Node.js/Express stack lightweight without maintaining a separate Python/PyTorch/PaddlePaddle GPU microservice, while remaining easy to swap later if needed.

</details>

---

## Future Roadmap

- **Medical-History-Aware RAG:** Index OpenFDA drug labels and patient medical history into MongoDB Atlas Vector Search so patients can ask grounded safety questions with exact FDA citations.
- **Regional-Language Clinical Explainer RAG:** Ground dosage and storage warnings from OpenFDA first, then translate verified facts into the patient's `preferred_language` (`hi`, `gu`, `mr`, `ta`, `bn`).
- **Semantic Brand-to-Generic Salt Matching:** Vector embeddings over `Medicine` (`generic_name`, `brand_name`, `strength`) to surface lower-cost in-stock generic equivalents nearby.
- **Reservation Fallback & Caregiver Handoff:** 1-click prompt to switch a rejected or expiring 90-minute hold to the next closest open pharmacy with stock.
- **WhatsApp / SMS Restock Alerts:** Notify rural patients on basic phones when an out-of-stock medicine is restocked nearby.
