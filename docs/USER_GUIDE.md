# MediFind — User & Product Guide (Non-Technical)

> **Who is this guide for?** Anyone — patients, caregivers, pharmacists, healthcare judges, or reviewers — who wants to understand what MediFind does and how to use it without any technical jargon.

---

## 1. The Problem MediFind Solves

Imagine you or an elderly family member need an urgent medicine at 9 PM:
1. You visit the nearest medical store, wait in line, and hear: **"Out of stock."**
2. You travel to two more stores in the rain, still not finding it.
3. Or you have a handwritten doctor's prescription and don't know if two medicines are safe to take together, or what a cheaper generic equivalent is.

Meanwhile, local pharmacies have the opposite problem: **patients keep asking for medicines they didn't know were in high demand in their neighborhood.**

**MediFind solves both sides in one place:**
- **Patients** see *which nearby pharmacy actually has the medicine in stock right now*, before stepping out.
- **Pharmacists** update stock in one click and see *what medicines people nearby are searching for* so they can restock smartly.

---

## 2. Who Uses MediFind?

| Role | What They Use MediFind For |
| :--- | :--- |
| **Patients & Caregivers** | Search medicines, scan packaging/prescriptions, see live pharmacy stock on a map, reserve medicine for 90 minutes, check drug interactions, and track daily refills. |
| **Pharmacists** | Register their store, toggle stock (`Available` / `Low` / `Out of Stock`) in one click, upload inventory via Excel/CSV, and view local shortage heatmaps & expiry alerts. |
| **Super Admins** | Verify new pharmacies (license + location check), review AI-extracted medicines before they enter the catalog, and verify flagged drug interactions. |

---

## 3. How It Works for Patients (Step-by-Step)

### A. Find a Medicine
1. **Type the name** on the home page (e.g., `Paracetamol`, `Dolo 650`, `Metformin`) **or** tap the **Camera icon** to upload a photo of the medicine strip or box.
2. Open the **Medicine Info** page to read:
   - Plain-language explanation of what the medicine is for (toggle **"Explain simply"**).
   - Dosage, side effects, and warnings.
3. Tap **"Find Nearby Availability"** to open the live map.

### B. Read the Live Availability Map
- Choose your search radius (**1 km, 5 km, 10 km, or 20 km**).
- Each pharmacy pin shows:
  - **Green** = In Stock
  - **Amber** = Low Stock
  - **Red** = Out of Stock
- Tap any pharmacy to **Call**, get **Google Maps Directions**, or **Reserve for Pickup**.
- **Live Updates:** If a pharmacist updates their stock while you are looking at the map, your screen updates automatically without refreshing.

### C. Reserve Before You Step Out (90-Minute Hold)
1. Click **Reserve Stock** on an in-stock pharmacy.
2. MediFind generates a **4-digit Pickup Code** and holds the medicine for **up to 90 minutes**.
3. If an elderly patient cannot go themselves, they can enter a **caregiver/neighbor's name** to pick it up on their behalf.

### D. Scan a Full Prescription
1. Go to **Photo / Rx Scan → Prescription Scan**.
2. Upload a photo of the doctor's prescription.
3. MediFind lists every medicine on it, shows which nearby pharmacies have them in stock, and lets you add them to your **Medicine Cabinet** in one click.

### E. Stay Safe & Never Run Out
- **Drug Interaction Checker:** Enter up to 5 medicines you take together to see `Minor`, `Moderate`, or `Major` interaction warnings.
- **Medicine Cabinet & Refill Alerts:** Track how many tablets you have left (e.g., `5 of 30 left`). Low-stock items turn red with a **"Find nearby"** button.
- **Medical History:** Record your conditions (e.g., Diabetes, Hypertension) and see recommended medicines.
- **Care Assistant:** Tap **Care Assistant** in the top bar anytime to describe symptoms or upload a prescription for pickup guidance.
- **6 Indian Languages:** Switch anytime between **English, Hindi (हिं), Gujarati (ગુ), Marathi (मर), Tamil (த), and Bengali (বাং)** from the top bar.

---

## 4. How It Works for Pharmacists

1. **Sign Up (3 Steps):** Enter account details, pharmacy license & phone, and drop a pin on the map for your exact store location.
2. **Wait for Admin Verification:** An admin checks your license and details before your store goes live (protects patients from fake listings).
3. **Daily Operations (Built for Speed):**
   - **Dashboard Home:** Toggle any medicine between `Available`, `Low Stock`, and `Out of Stock` in **1 click**.
   - **Bulk CSV Upload:** Upload a spreadsheet (`.csv` with `medicine_name, stock_status, quantity`) to update hundreds of medicines at once.
   - **Shortage Heatmap:** See the top 20 most-searched medicines in your city/pincode (`Green` = you stock it, `Red` = missed demand you can add in 1 click).
   - **Analytics & Expiry Alerts:** See how many patients found your store via MediFind and which batches expire in the next `30 / 60 / 90` days.

---

## 5. Safety & Medical Responsibility

- MediFind is an **informational and stock-discovery tool** — it never diagnoses illnesses, prescribes medicines, or replaces a licensed doctor or pharmacist.
- All drug interaction alerts and AI-extracted prescription items are advisory; always verify dosage and interactions with your doctor or pharmacist.
- In a medical emergency, always call **108** or **112** immediately.

---

**Next:** [README Overview](../README.md) · [Technical Architecture](./ARCHITECTURE.md) · [Database ER Model](./ER_MODEL.md)
