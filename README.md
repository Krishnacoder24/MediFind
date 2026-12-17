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
- **Backend:** Node.js (ES Modules), Express 5, MongoDB & Mongoose
- **Auth & Security:** JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `morgan`
- **External APIs & AI:** OpenFDA Drug Label API, Google Gemini SDK (`@google/genai`)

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
- `GET /api/medicines/search?q=paracetamol` — Search medicines in MongoDB + OpenFDA (with Indian-to-US drug name synonym mapping)
- `GET /api/medicines/:id/info` — Get medicine details + OpenFDA clinical info (`purpose`, `dosage`, `warnings`, `drug_interactions`, `pregnancy_or_breastfeeding`, `storage_and_handling`)
- `GET /api/medicines/interactions?drugs=paracetamol,ibuprofen` — Check drug-drug interactions across medicine pairs via OpenFDA with `minor` / `moderate` / `major` severity labels
- `GET /api/medicines/:id/availability?lat=23.02&lng=72.57&radius=5` — Find nearby pharmacies stocking a medicine using the Haversine formula, sorted nearest-first with `stock_status`

---

## Getting Started (Backend)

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
4. Start the development server:
   ```bash
   npm run dev
   ```
