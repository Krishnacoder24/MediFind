# MediFind
MediFind is a real-time medicine availability platform that helps rural and urban patients instantly find where a medicine is in stock nearby, understand what it does, and never waste time running pharmacy to pharmacy again.

## User Roles

MediFind caters to two primary types of users:

### 1. Patients / General Users
- **Medicine Identification:** Users can search for a medicine by name or upload a photo for AI-powered detection to view detailed reports and information about it.
- **Symptom/Disease Based Search:** Users can search for available medicines based on a specific disease or body part to find relevant treatments nearby in both rural and urban areas.
- **Nearby Pharmacy Availability (Live Map):** View a live map to check the real-time availability of medicines at nearby pharmacies, eliminating the need to physically travel from shop to shop.
- **Advance Intimation:** Inform pharmacies in advance about their arrival to ensure the stock is held for them.
- **Medication Schedule & Timetable:** Set up morning, afternoon, or evening medication schedules.
- **Low Stock Alerts:** Set alerts when personal medicine stock falls below a certain threshold (e.g., less than 5) and receive prompts to search for and restock it.
- **Future Work:** Delivery services to bring medicines directly to the patient's doorstep.

### 2. Pharmacists
- **Inventory Management:** Update real-time stock availability and manage inventory levels for their pharmacy.
- **Low Stock Alerts & Re-ordering:** Receive alerts when the stock of a particular medicine falls below a critical threshold (e.g., 30 to 40 units), prompting them to place an order to restock.
- **Demand Forecasting (Heatmap):** Utilize a heatmap generated from surveys and previous order data to anticipate demand, ensure adequate stock is available, and ultimately serve more patients effectively.

---

## Database Design

The full Entity Relationship (ER) model for MediFind — including all 13 entities, 19 relationships, and attribute details — is documented here:

📄 **[View ER Model → docs/ER_MODEL.md](./docs/ER_MODEL.md)**

### Quick Overview — 13 Entities
`User` · `Patient` · `PharmacyUser` · `Pharmacy` · `Medicine` · `Inventory` · `PatientMedicine` · `Alert` · `SearchLog` · `Disease` · `PatientMedicalHistory` · `MedicineDisease` · `AdvanceIntimation`

---

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios, Leaflet (`react-leaflet`), Recharts, i18next
- **Backend:** Node.js (ES Modules), Express 5, MongoDB & Mongoose
- **Auth & Security:** JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `morgan`
- **External APIs & AI:** OpenFDA Drug Label API, Google Gemini SDK (`@google/genai`)
- **Real-Time:** MongoDB Change Streams + Server-Sent Events (SSE)

---

## Implemented API Endpoints

### Health Check
- `GET /medifind` — Server health check

### Authentication (`/api/auth`)
- `POST /api/auth/patient/register` — Register a new patient (`User` + `Patient` profile)
- `POST /api/auth/patient/login` — Patient login (returns 7-day JWT)
- `POST /api/auth/pharmacy/register` — Register a new pharmacy owner (`User` + `Pharmacy` + `PharmacyUser`, pending admin verification)
- `POST /api/auth/pharmacy/login` — Pharmacy login (requires `is_verified: true`, returns 7-day JWT)
- `GET /api/auth/me` — Get current logged-in user profile *(Protected — Bearer JWT)*

### Medicines (`/api/medicines`)
- `GET /api/medicines/search?q=paracetamol` — Search medicines in MongoDB + OpenFDA (with Indian-to-US drug name synonym mapping; auto-logged to `SearchLog` via `searchLogger`)
- `GET /api/medicines/:id/info` — Get medicine details + OpenFDA clinical info (`purpose`, `dosage`, `warnings`, `drug_interactions`, `pregnancy_or_breastfeeding`, `storage_and_handling`)
- `GET /api/medicines/:id/explain` — Get a plain-English patient explanation of the medicine powered by Gemini AI
- `GET /api/medicines/interactions?drugs=paracetamol,ibuprofen` — Check drug-drug interactions across medicine pairs via OpenFDA with `minor` / `moderate` / `major` severity labels
- `GET /api/medicines/:id/availability?lat=23.02&lng=72.57&radius=5` — Find nearby pharmacies stocking a medicine using the Haversine formula, sorted nearest-first with `stock_status` *(auto-logged to `SearchLog` via `searchLogger`)*
- `GET /api/medicines/:id/stream` — Server-Sent Events (SSE) stream pushing live `Inventory` stock changes for a medicine from MongoDB Change Streams
- `POST /api/medicines/identify` — Identify a medicine from an uploaded packaging photo (`multipart/form-data`, `image`) via Gemini Vision and match against the `Medicine` database

### Prescriptions (`/api/prescriptions`)
- `POST /api/prescriptions/scan` — Scan a handwritten or printed doctor's prescription image (`multipart/form-data`, `image`) via Gemini Vision and check pharmacy stock availability for all extracted medicines in parallel (`Promise.all`)
- `POST /api/prescriptions/plan?lat=23.02&lng=72.57&radius=15` — Agentic Prescription-to-Pickup plan (max 8 medicines): OCR + interaction check + fewest-stops pharmacy plan (read-only)

### Pharmacy Inventory (`/api/pharmacy`) *(Protected — Pharmacist JWT)*
- `GET /api/pharmacy/inventory` — Get all medicines in the logged-in pharmacy's inventory with `stock_status`
- `POST /api/pharmacy/inventory` — Add a new medicine to the pharmacy's inventory
- `PUT /api/pharmacy/inventory/:medicineId` — Update stock quantity, `stock_status`, price, or expiry date (scoped to the logged-in pharmacy)
- `DELETE /api/pharmacy/inventory/:medicineId` — Remove a medicine from the pharmacy's inventory
- `POST /api/pharmacy/inventory/bulk` — Bulk upsert inventory via CSV (`multipart/form-data`, `file` with `medicine_name, stock_status, quantity`) using `csv-parser` and `bulkWrite`
- `GET /api/pharmacy/heatmap?pharmacy_id=xxx` — Get top 20 most-searched medicines in the pharmacy's city/pincode (`SearchLog` aggregation) joined with `Inventory` stock status
- `GET /api/pharmacy/advisor` — Agentic Pharmacist Reorder & Demand Advisor (advisory summary of low-stock, expiring-soon, and unmet-demand items)

### Patient Cabinet & Medical History (`/api/patient`) *(Protected — Patient JWT)*
- `GET /api/patient/medicines` — Get all saved and scheduled medicines in the patient's cabinet (supports `?type=scheduled|as_needed|saved`)
- `POST /api/patient/medicines` — Add a medicine to the patient's cabinet with schedule times, quantity, and notes
- `PUT /api/patient/medicines/:id` — Update `quantity_remaining`, schedule times, or notes
- `DELETE /api/patient/medicines/:id` — Remove a medicine from the patient's cabinet
- `GET /api/patient/history` — Get all medical conditions in the patient's history
- `POST /api/patient/history` — Add a disease/condition to the patient's medical history
- `DELETE /api/patient/history/:id` — Remove a condition from the patient's medical history
- `GET /api/patient/history/medicines` — Get recommended medicines for all current conditions in the patient's history (via `MedicineDisease`)

### Alerts (`/api/alerts`) *(Protected — Bearer JWT)*
- `GET /api/alerts` — Get all alerts for the logged-in user (supports `?unread=true`)
- `PUT /api/alerts/:id/read` — Mark an alert as read
- `POST /api/alerts/restock` — Patient sets a restock notification for an out-of-stock medicine *(Patient JWT)*

### Advance Intimation (`/api/intimations`) *(Protected — Bearer JWT)*
- `POST /api/intimations` — Patient reserves medicine at a pharmacy (max `90` min hold, 4-digit `pickup_code`, optional caregiver/neighbor pickup details, immediate pharmacist `Alert`) *(Patient JWT)*
- `GET /api/intimations/patient` — Get the patient's reservations *(Patient JWT)*
- `GET /api/intimations/pharmacy` — Get incoming reservations for the logged-in pharmacy *(Pharmacist JWT)*
- `PUT /api/intimations/:id/status` — Update reservation status (`confirmed`, `ready`, `collected` with `pickup_code`, `cancelled`) *(Pharmacist JWT)*

### Diseases & AI Symptom Search (`/api/diseases`)
- `GET /api/diseases?q=fever` — Public disease & symptom catalog search
- `GET /api/diseases/:id/medicines` — Get recommended medicines for a disease (`MedicineDisease`)
- `POST /api/diseases/symptom-check` — Natural-language symptom triage via Gemini AI + recommended medicines

### Admin (`/api/admin` & `/api/auth/admin/login`) *(Protected — Admin JWT)*
- `POST /api/auth/admin/login` — Admin login
- `GET /api/admin/pharmacies/pending` — List pending pharmacies with automated `pre_screen` risk summary
- `PUT /api/admin/pharmacies/:id/verify` — Approve or revoke a pharmacy (`is_verified`)
- `GET /api/admin/medicines/pending` — List AI-enriched unmatched medicines awaiting 1-click approval
- `PUT /api/admin/medicines/:id/approve` — 1-click approve or reject a `PendingMedicine` draft into `Medicine`
- `GET /api/admin/interactions/pending` — List drug interactions flagged for review (`minor` or AI confidence `< 80%`)
- `PUT /api/admin/interactions/:id/verify` — Verify or override a flagged `DrugInteraction` severity

### Real-Time Inventory Updates
- **MongoDB Change Streams + SSE** (`server/services/realtimeService.js`) — Watches the `Inventory` collection (`Inventory.watch([], { fullDocument: "updateLookup" })`) and streams real-time stock updates to the frontend map via `/api/medicines/:id/stream`.

---

## Frontend Web App (`/client`)

Built with **React + Vite + Tailwind CSS**, Axios interceptors (JWT auth & global 401 handling), and `ProtectedRoute` guards:

- **Landing Page (`/`):** Hero search bar, photo upload shortcut, 3-step workflow, stats, and medical disclaimer.
- **Medicine Search (`/search`):** Live search results with loading skeletons, category badges, and prescription-required indicators.
- **Medicine Info (`/medicines/:id`):** Combined MongoDB + OpenFDA clinical details, Gemini **"Explain simply"** plain-English toggle, **"Add to My Cabinet"** modal, and quick links to availability & interaction checks.
- **Live Availability Map (`/medicines/:id/availability`):** Split-screen pharmacy list + interactive Leaflet map with browser geolocation (plus Ahmedabad demo fallback), radius filter (`1` / `5` / `10` / `20 km`) with search ring, color-coded price/stock pins, Call & Google Maps Directions actions, and live SSE stock updates.
- **Photo Identification & Prescription Scan (`/identify`):** Drag-and-drop or camera upload for medicine strip photos (auto-identifies via Gemini Vision, pre-loads nearby availability, or offers a fallback name search) plus a separate Prescription Scan tab that extracts all medicines, shows stock status & nearest pharmacy, and lets patients bulk-add them to their cabinet.
- **Patient Registration (`/patient/register`):** Validated sign-up form (name, email, 10-digit phone, password, city, pincode, preferred language) that stores the returned 7-day JWT and redirects directly to the patient dashboard.

---

## Getting Started

### Backend (`/server`)

1. Install dependencies:
   ```bash
   cd server
   npm install
   ```
2. Configure `server/.env`:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   GEMINI_API_KEY=your_gemini_api_key
   ```
3. (Optional) Seed sample Ahmedabad pharmacies, medicines, diseases, and inventory:
   ```bash
   node seed.js
   ```
4. Start the backend server:
   ```bash
   npm start
   ```

### Frontend (`/client`)

1. Install dependencies:
   ```bash
   cd client
   npm install
   ```
2. (Optional) Configure `client/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```

---

## Architecture Decisions (FAQ)

### Why use Gemini Vision instead of SuryaOCR or PaddleOCR for Prescription & Medicine Scanning?
While open-source engines like **SuryaOCR** and **PaddleOCR** are strong for printed documents, **Gemini Vision** was chosen for three practical reasons:
1. **End-to-End Structured Extraction:** Traditional OCR returns raw unstructured text (clinic headers, dates, dosage schedules, signatures), which still requires an LLM afterward to extract just the medicine names. Gemini Vision performs both reading and structured JSON extraction in a single step.
2. **Handwriting & Medical Context:** Doctor prescriptions are often cursive or abbreviated (e.g., `Tab. Dolo 650`), where general-purpose OCR struggles. A multimodal LLM uses medical context to infer the correct drug names.
3. **Architecture & Deployment Simplicity:** Since the MediFind backend is Node.js/Express, running PaddleOCR or SuryaOCR would require maintaining a separate Python/PyTorch/PaddlePaddle microservice with large model weights and GPU hosting. Isolating Gemini behind `server/services/aiService.js` keeps the stack lightweight while making it easy to swap in a local OCR pre-processor later for high-volume or on-premise privacy needs.
