# MediFind — Frontend Routes & API Reference

> **Full reference** for all 19 React frontend routes (`/client`) and 35+ Express REST/SSE endpoints (`/server`).  
> Looking for a high-level overview? See [README.md](../README.md) · [User Guide](./USER_GUIDE.md) · [Technical Architecture](./ARCHITECTURE.md)

---

## 1. Frontend Web App (`/client`)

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

## 2. Backend API Reference (`/server`)

### Health & Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/medifind` | Public | Server health check |
| `POST` | `/api/auth/patient/register` | Public | Register patient (`User` + `Patient`), returns 7-day JWT |
| `POST` | `/api/auth/patient/login` | Public | Patient login, returns 7-day JWT |
| `POST` | `/api/auth/pharmacy/register` | Public | Register pharmacy owner (pending admin verification) |
| `POST` | `/api/auth/pharmacy/login` | Public | Pharmacy login (requires `is_verified: true`) |
| `POST` | `/api/auth/admin/login` | Public | Admin login |
| `GET` | `/api/auth/me` | Bearer JWT | Get current logged-in user profile |

### Medicines, AI Vision & Live Stream (`/api/medicines`, `/api/prescriptions`, `/api/diseases`)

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

### Patient Cabinet, Alerts & Advance Intimation (`/api/patient`, `/api/alerts`, `/api/intimations`)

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

### Pharmacy Inventory, Heatmap & Admin (`/api/pharmacy`, `/api/admin`)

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

---

## 3. Architecture Decisions

<details>
<summary><strong>Why Gemini Vision instead of SuryaOCR / PaddleOCR for Prescription & Medicine Scanning?</strong></summary>

1. **End-to-End Structured Extraction:** Traditional OCR returns raw unstructured text (clinic headers, dates, signatures), still requiring an LLM afterward to extract medicine names. Gemini Vision performs reading and structured JSON extraction in a single step.
2. **Handwriting & Medical Context:** Doctor prescriptions are frequently cursive or abbreviated (e.g., `Tab. Dolo 650`), where general-purpose OCR struggles. A multimodal LLM uses medical context to infer the intended drug names.
3. **Deployment Simplicity:** Isolating Gemini behind `server/services/aiService.js` keeps the Node.js/Express stack lightweight without maintaining a separate Python/PyTorch/PaddlePaddle GPU microservice, while remaining easy to swap later if needed.

</details>
