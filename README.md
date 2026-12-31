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
| **Quality** | Lighthouse Desktop: 100 Performance · 100 Accessibility · 100 Best Practices · 100 SEO |

---

## Documentation (Start Here)

All detailed guides live inside `/docs` so **README stays clean** while both **non-technical** and **technical** readers can understand the entire system:

| Guide | Who It's For | What's Inside |
| :--- | :--- | :--- |
| **[User & Product Guide](./docs/USER_GUIDE.md)** | Patients, Pharmacists, Judges, Non-Tech Reviewers | Plain-English story, step-by-step walkthroughs by role, and safety rules |
| **[Technical Architecture](./docs/ARCHITECTURE.md)** | Engineers, Recruiters, Contributors | System diagram, SSE real-time pipeline, AI vision flow, auth/CORS, and deployment |
| **[Routes & API Reference](./docs/API_AND_ROUTES.md)** | Frontend & Backend Developers | All 19 React routes, 35+ REST/SSE endpoints, and architecture decisions |
| **[Database ER Model](./docs/ER_MODEL.md)** | Database & Backend Engineers | All 13+ MongoDB/Mongoose collections, cardinalities, and ER diagram |

---

## Problem Statement

Across rural and urban India, patients and elderly caregivers frequently travel from pharmacy to pharmacy only to discover an urgent medicine is out of stock—wasting critical time and money. At the same time, patients struggle to read handwritten prescriptions or spot drug interactions, while local pharmacies lack visibility into unmet neighborhood demand.

**MediFind** bridges this gap by combining **real-time pharmacy inventory updates (SSE)**, **photo & prescription scanning**, **interactive radius maps**, **90-minute pickup holds**, and **local shortage heatmaps** in one multilingual web app.

---

## Key Features

- **Patients & Caregivers:** Medicine search (with Indian brand/salt synonyms), strip & prescription photo scanning, live Leaflet radius map (`1 / 5 / 10 / 20 km`) with SSE updates, 90-minute pickup holds (with caregiver pickup), 5-drug interaction checker, medical history, refill alerts, Care Assistant drawer, and **6 Indian languages** (`en`, `hi`, `gu`, `mr`, `ta`, `bn`).
- **Pharmacists:** 1-click stock status toggle (`Available` / `Low` / `Out`), full inventory CRUD, PapaParse bulk CSV upload, top-20 area Shortage Heatmap, `30 / 60 / 90`-day expiry & stockout analytics, and automated email/in-app restock alerts.
- **Super Admins:** Pre-screened pharmacy verification queue, AI-extracted `PendingMedicine` approval queue, flagged drug interaction verification, and full user/store/catalog management.

---

## Safety & Ethics

- **Medical Disclaimer:** Informational and inventory-discovery tool only — never diagnoses, prescribes, or replaces a doctor or pharmacist.
- **Drug Interaction Warnings:** Sourced from OpenFDA labels with flagged/low-confidence pairs routed to admin review.
- **AI Transparency:** Vision extraction and symptom guidance are strictly assistive; unmatched medicines require admin approval before entering the catalog.
- **Privacy, Security & Holds:** Passwords hashed with `bcryptjs`, 7-day role-scoped JWTs, NoSQL operator sanitization, IP rate limiting on auth & AI routes, strict CORS + `helmet` / Vercel security headers (`X-Frame-Options`, `COOP`, `nosniff`), and 90-minute reservations with no online payments.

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
```bash
node seed.js   # optional sample Ahmedabad data
npm start
```

### 2. Frontend (`/client`)
```bash
cd client
npm install
npm run dev    # defaults to http://localhost:5000/api (override with VITE_API_URL in client/.env)
```

---

## Future Roadmap

- **Medical-History-Aware RAG:** Index OpenFDA drug labels and patient medical history into MongoDB Atlas Vector Search for grounded safety Q&A.
- **Regional-Language Clinical Explainer RAG:** Ground dosage/storage facts from OpenFDA first, then translate into the patient's `preferred_language`.
- **Semantic Brand-to-Generic Matching:** Vector embeddings over `Medicine` to surface lower-cost in-stock generic equivalents nearby.
- **WhatsApp / SMS Restock Alerts & 1-Click Hold Fallback:** Notify rural patients on basic phones and offer 1-click transfer if a hold expires.
