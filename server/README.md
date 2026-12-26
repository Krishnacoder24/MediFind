# MediFind Backend API Documentation

Base URL: `http://localhost:5000`  
Postman Collection: [`docs/MediFind.postman_collection.json`](./docs/MediFind.postman_collection.json)

---

## Authentication & Roles

Protected endpoints require an HTTP `Authorization` header:
```text
Authorization: Bearer <JWT_TOKEN>
```
- **Patient JWT** (`role: "patient"`): Required for `/api/patient/*` and `POST /api/alerts/restock`.
- **Pharmacist JWT** (`role: "pharmacist"`): Required for `/api/pharmacy/*` (pharmacy must have `is_verified: true`).
- **Any JWT**: Works for `GET /api/auth/me`, `GET /api/alerts`, and `PUT /api/alerts/:id/read`.

---

## 1. Health Check

### `GET /medifind`
- **Access:** Public
- **Response (`200 OK`):** `"Medifind Server is running!"`

---

## 2. Authentication (`/api/auth`)

### `POST /api/auth/patient/register`
- **Access:** Public
- **Body (`application/json`):**
  ```json
  { "name": "Test Patient", "email": "patient@medifind.com", "password": "password123" }
  ```
- **Response (`201 Created`):**
  ```json
  {
    "message": "Patient registered sucessfully",
    "user": { "id": "...", "name": "Test Patient", "email": "patient@medifind.com", "role": "patient" }
  }
  ```

### `POST /api/auth/patient/login`
- **Access:** Public
- **Body (`application/json`):**
  ```json
  { "email": "patient@medifind.com", "password": "password123" }
  ```
- **Response (`200 OK`):**
  ```json
  { "message": "Login successful", "token": "<JWT>", "user": { "id": "...", "name": "...", "email": "...", "role": "patient" } }
  ```

### `POST /api/auth/pharmacy/register`
- **Access:** Public
- **Body (`application/json`):**
  ```json
  {
    "name": "Rakesh Patel",
    "email": "rakesh@testpharmacy.com",
    "password": "password123",
    "pharmacy_name": "Test Care Pharmacy",
    "owner_name": "Rakesh Patel",
    "license_no": "GUJ-TEST-001",
    "address": "12, CG Road",
    "city": "Ahmedabad",
    "pincode": "380009",
    "latitude": 23.0225,
    "longitude": 72.5714,
    "phone_number": "9876543210"
  }
  ```
- **Response (`201 Created`):**
  ```json
  { "message": "Pharmacy registered successfully. Awaiting admin approval.", "user": { ... }, "pharmacy": { ... } }
  ```

### `POST /api/auth/pharmacy/login`
- **Access:** Public (requires `PharmacyUser.is_verified === true`)
- **Body (`application/json`):**
  ```json
  { "email": "rakesh@testpharmacy.com", "password": "password123" }
  ```
- **Response (`200 OK`):**
  ```json
  { "message": "Login successful", "token": "<JWT>", "user": { "id": "...", "role": "pharmacist", "pharmacy_id": "...", "designation": "Owner" } }
  ```

### `GET /api/auth/me`
- **Access:** Protected (Any JWT)
- **Response (`200 OK`):** `{ "user": { "_id": "...", "name": "...", "email": "...", "role": "..." } }`

---

## 3. Medicines & AI Identification (`/api/medicines`)

### `GET /api/medicines/search?q=paracetamol&city=Ahmedabad`
- **Access:** Public *(auto-logged to `SearchLog` via `searchLogger`)*
- **Query Params:** `q` (required), `city` (optional), `pincode` (optional)
- **Response (`200 OK`):**
  ```json
  {
    "query": "paracetamol",
    "local_results": { "count": 1, "source": "Medifind Database", "data": [ ... ] },
    "openFDA_results": { "count": 5, "source": "OpenFDA", "data": [ ... ] }
  }
  ```

### `GET /api/medicines/:id/info`
- **Access:** Public
- **Response (`200 OK`):**
  ```json
  {
    "medicine": { "_id": "...", "name": "Paracetamol", "generic_name": "Acetaminophen", "strength": "500mg" },
    "clinical_info": { "purpose": "...", "dosage": "...", "warnings": "...", "drug_interactions": "...", "pregnancy_or_breastfeeding": { ... }, "storage_and_handling": "..." }
  }
  ```

### `GET /api/medicines/interactions?drugs=warfarin,aspirin`
- **Access:** Public
- **Query Params:** `drugs` (comma-separated, at least 2 distinct names)
- **Response (`200 OK`):**
  ```json
  {
    "drugs": ["warfarin", "aspirin"],
    "interactions_found": 1,
    "interactions": [{ "pair": ["warfarin", "aspirin"], "severity": "major", "description": "...", "source": "OpenFDA" }]
  }
  ```
  If clean: `{ "drugs": [...], "interactions_found": 0, "message": "no interactions found", "interactions": [] }`.

### `GET /api/medicines/:id/availability?lat=23.02&lng=72.57&radius=5`
- **Access:** Public *(auto-logged to `SearchLog` via `searchLogger`)*
- **Query Params:** `lat` (required), `lng` (required), `radius` (optional, km, default `5`)
- **Response (`200 OK`):**
  ```json
  {
    "medicine": { "_id": "...", "name": "Paracetamol", "generic_name": "Acetaminophen" },
    "location": { "lat": 23.02, "lng": 72.57, "radius_km": 5 },
    "count": 2,
    "pharmacies": [
      { "pharmacy_id": "...", "name": "Apollo Pharmacy — CG Road", "distance": 0.31, "stock_status": "in_stock", "quantity_in_stock": 83, "price": 25, "phone": ["9876543210"], "hours_type": "Fixed" }
    ]
  }
  ```

### `POST /api/medicines/identify`
- **Access:** Public
- **Body (`multipart/form-data`):** `image` (JPEG, PNG, or WebP file, max 5 MB)
- **Response (`200 OK`):**
  ```json
  {
    "identified": { "name": "Paracetamol", "manufacturer": "VitPro", "dosage": "500 mg" },
    "matches_found": 1,
    "medicines": [ ... ],
    "availability_trigger": "/api/medicines/6a89f62ad7d3e256283bb5c1/availability"
  }
  ```

---

## 4. Prescriptions (`/api/prescriptions`)

### `POST /api/prescriptions/scan`
- **Access:** Public
- **Body (`multipart/form-data`):** `image` (handwritten or printed prescription image)
- **Response (`200 OK`):**
  ```json
  {
    "total_extracted": 2,
    "results": [ ... ]
  }
  ```

### `POST /api/prescriptions/plan?lat=23.02&lng=72.57&radius=15`
- **Access:** Public
- **Body (`multipart/form-data`):** `image` (max 8 medicines extracted)
- **Response (`200 OK`):** Returns `interactions`, `stops_needed`, and fewest-stops `pickup_plan` (read-only; patient confirms via `POST /api/intimations`).

---

## 5. Pharmacy Inventory & Heatmap (`/api/pharmacy`)

*All routes require **Pharmacist JWT** and are scoped to `req.user.pharmacy_id`.*

### `GET /api/pharmacy/inventory`
- **Response (`200 OK`):** `{ "count": 4, "inventory": [ { ..., "stock_status": "in_stock" } ] }`

### `POST /api/pharmacy/inventory`
- **Body (`application/json`):**
  ```json
  { "medicine_id": "...", "quantity_in_stock": 50, "price": 25, "expiry_date": "2027-12-31", "low_stock_threshold": 30 }
  ```
- **Response (`201 Created`):** `{ "message": "Medicine added to inventory", "item": { ... } }`

### `PUT /api/pharmacy/inventory/:medicineId`
- **Body (`application/json`):** Any of `quantity_in_stock`, `price`, `expiry_date`, `low_stock_threshold`, `is_available`, `stock_status`.
- **Response (`200 OK`):** `{ "message": "Inventory updated successfully", "item": { ..., "stock_status": "in_stock" } }`

### `DELETE /api/pharmacy/inventory/:medicineId`
- **Response (`200 OK`):** `{ "message": "Medicine removed from inventory" }`

### `POST /api/pharmacy/inventory/bulk`
- **Body (`multipart/form-data`):** `file` (CSV with columns `medicine_name,stock_status,quantity`)
- **Response (`200 OK`):**
  ```json
  { "total_rows": 6, "success_count": 4, "failed_count": 2, "failed_rows": [ { "row": 6, "medicine_name": "UnknownMagicPill", "reason": "Medicine not found in database" } ] }
  ```

### `GET /api/pharmacy/heatmap?pharmacy_id=xxx`
- **Query Params:** `pharmacy_id` (optional, defaults to logged-in pharmacist's `pharmacy_id`)
- **Response (`200 OK`):**
  ```json
  {
    "pharmacy": { "_id": "...", "name": "Apollo Pharmacy — CG Road", "city": "Ahmedabad", "pincode": "380009" },
    "count": 15,
    "heatmap": [ { "medicine_id": "...", "name": "Metformin", "search_count": 16, "unmet_demand_count": 6, "stocked_by_pharmacy": true, "quantity_in_stock": 190 } ]
  }
  ```

### `GET /api/pharmacy/advisor`
- **Access:** Protected (Pharmacist JWT)
- **Response (`200 OK`):** Returns `ai_summary`, `urgent_restock`, `new_demand_opportunities`, and `expiring_soon` (advisory only).

---

## 6. Patient Cabinet & Medical History (`/api/patient`)

*All routes require **Patient JWT**.*

### `GET /api/patient/medicines?type=scheduled`
- **Query Params:** `type` (optional: `scheduled`, `as_needed`, `saved`)
- **Response (`200 OK`):** `{ "count": 1, "medicines": [ { ..., "is_low_stock": false } ] }`

### `POST /api/patient/medicines`
- **Body (`application/json`):**
  ```json
  { "medicine_id": "...", "type": "scheduled", "quantity_remaining": 10, "morning_time": "08:00", "evening_time": "20:00", "notes": "After food" }
  ```
- **Response (`201 Created`):** `{ "message": "Medicine added to your cabinet", "item": { ... } }`

### `PUT /api/patient/medicines/:id`
- **Body (`application/json`):** Any of `type`, `quantity_remaining`, `low_quantity_threshold`, `morning_time`, `afternoon_time`, `evening_time`, `start_date`, `end_date`, `is_active`, `notes`.
- **Response (`200 OK`):** `{ "message": "Medicine cabinet updates", "item": { ..., "is_low_stock": true } }`

### `DELETE /api/patient/medicines/:id`
- **Response (`200 OK`):** `{ "message": "Medicine removed from cabinet" }`

### `GET /api/patient/history`
- **Response (`200 OK`):** `{ "count": 1, "history": [ { "_id": "...", "disease_id": { "name": "Fever", ... }, "severity": "moderate", "is_current": true } ] }`

### `POST /api/patient/history`
- **Body (`application/json`):**
  ```json
  { "disease_id": "...", "severity": "moderate", "doctor_name": "Dr. Sharma", "notes": "Seasonal fever" }
  ```
- **Response (`201 Created`):** `{ "message": "Condition added to medical history", "record": { ... } }`

### `GET /api/patient/history/medicines`
- **Response (`200 OK`):** `{ "count": 2, "recommendations": [ { "medicine_id": { "name": "Paracetamol", ... }, "disease_id": { "name": "Fever" }, "usage_type": "primary" } ] }`

### `DELETE /api/patient/history/:id`
- **Response (`200 OK`):** `{ "message": "Condition removed from medical history" }`

---

## 7. Alerts (`/api/alerts`)

### `GET /api/alerts?unread=true`
- **Access:** Protected (Any JWT)
- **Response (`200 OK`):** `{ "count": 1, "unread_count": 1, "alerts": [ ... ] }`

### `PUT /api/alerts/:id/read`
- **Access:** Protected (Any JWT)
- **Response (`200 OK`):** `{ "message": "Alert marked as read", "alert": { ..., "is_read": true } }`

### `POST /api/alerts/restock`
- **Access:** Protected (Patient JWT)
- **Body (`application/json`):** `{ "medicine_id": "...", "pharmacy_id": "..." }` (`pharmacy_id` optional)
- **Response (`201 Created`):** `{ "message": "Restock alert created successfully", "alert": { ... } }`

---

## 8. Advance Intimation (`/api/intimations`)

### `POST /api/intimations`
- **Access:** Protected (Patient JWT)
- **Body (`application/json`):**
  ```json
  {
    "pharmacy_id": "...",
    "medicine_id": "...",
    "quantity_requested": 2,
    "hold_minutes": 45,
    "urgency": "urgent",
    "pickup_by_name": "Ramesh (Neighbor)",
    "pickup_by_phone": "9876543210"
  }
  ```
- **Response (`201 Created`):** Returns `pickup_code`, `expires_at` (max 90 min), `pharmacy_phone`, and creates an `advance_intimation` `Alert` for the pharmacist.

### `GET /api/intimations/patient`
- **Access:** Protected (Patient JWT)
- **Response (`200 OK`):** `{ "count": 1, "intimations": [ ... ] }`

### `GET /api/intimations/pharmacy`
- **Access:** Protected (Pharmacist JWT)
- **Response (`200 OK`):** `{ "count": 1, "intimations": [ ... ] }`

### `PUT /api/intimations/:id/status`
- **Access:** Protected (Pharmacist JWT)
- **Body (`application/json`):** `{ "status": "confirmed" | "ready" | "collected" | "cancelled", "pickup_code": "1234" }` (`pickup_code` required when `status === "collected"`)

---

## 9. Diseases & AI Symptom Checker (`/api/diseases`)

### `GET /api/diseases?q=fever`
- **Access:** Public
- **Response (`200 OK`):** `{ "count": 3, "diseases": [ ... ] }`

### `GET /api/diseases/:id/medicines`
- **Access:** Public
- **Response (`200 OK`):** `{ "disease": { ... }, "count": 2, "medicines": [ ... ] }`

### `POST /api/diseases/symptom-check`
- **Access:** Public
- **Body (`application/json`):** `{ "symptoms": "I have high temperature, shivering, and body ache" }`
- **Response (`200 OK`):** `{ "symptoms": "...", "ai_analysis": { "matched_diseases": [...], "advice": "...", "see_doctor_if": "...", "disclaimer": "..." }, "recommended_medicines": [...] }`

---

## 10. Admin (`/api/auth/admin/login` & `/api/admin`)

### `POST /api/auth/admin/login`
- **Access:** Public (Admin account only)
- **Body (`application/json`):** `{ "email": "admin@medifind.com", "password": "..." }`

### `GET /api/admin/pharmacies/pending`
- **Access:** Protected (Admin JWT)
- **Response (`200 OK`):** `{ "count": 0, "pending_pharmacies": [ ... ] }`

### `PUT /api/admin/pharmacies/:id/verify`
- **Access:** Protected (Admin JWT)
- **Body (`application/json`):** `{ "is_verified": true }`

### `GET /api/admin/medicines/pending` & `PUT /api/admin/medicines/:id/approve`
- **Access:** Protected (Admin JWT)
- **Purpose:** View AI-enriched `PendingMedicine` drafts and 1-click approve (`{ "action": "approve" }`) or reject (`{ "action": "reject" }`).

### `GET /api/admin/interactions/pending` & `PUT /api/admin/interactions/:id/verify`
- **Access:** Protected (Admin JWT)
- **Purpose:** Review flagged `DrugInteraction` records (`minor` or AI confidence `< 80%`) and verify or override `severity`.

---

## Background Services & Cron Jobs
- **Real-Time Inventory Watcher** ([`services/realtimeService.js`](./services/realtimeService.js)): Subscribes to MongoDB Change Streams (`Inventory.watch`) on startup.
- **Stock Alert Cron Jobs** ([`jobs/stockAlertJob.js`](./jobs/stockAlertJob.js)):
  - Every 15 minutes (`*/15 * * * *`): Checks `PatientMedicine` low stock, creates `Alert` records, and sends Nodemailer emails.
  - Every hour (`0 * * * *`): Checks `Inventory` low stock and creates pharmacist `Alert` records.
