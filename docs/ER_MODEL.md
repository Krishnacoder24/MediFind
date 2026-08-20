# MediFind — ER Model

![MediFind ER Model](./Medifind%20ER%20Model.jpg)

---

## Chen Notation Legend

| Symbol | Meaning |
|---|---|
| **Rectangle** | Entity (a MongoDB collection) |
| **Single Oval** | Single-valued attribute (stores one value) |
| **Double Oval** | Multi-valued attribute (stores multiple values) |
| **Underlined text in oval** | Primary Key attribute |
| **Diamond** | Relationship between two entities |
| **"IS A" Triangle** | Specialization / Inheritance |
| **1 on line** | "One" side of the relationship |
| **M on line** | "Many" side of the relationship |
| **Dashed line** | Optional / Nullable relationship |

---

## Entities (13 Collections)

| # | Entity | Type | Purpose |
|---|---|---|---|
| 1 | `User` | Core | Master login account for all users (patients + pharmacists) |
| 2 | `Patient` | Child of User | Patient-specific profile (DOB, blood group, city, language) |
| 3 | `PharmacyUser` | Child of User | Pharmacist profile, linked to a Pharmacy, must be verified by admin |
| 4 | `Pharmacy` | Core | Real-world pharmacy store with GPS coordinates |
| 5 | `Medicine` | Core | Master medicine catalog (name, dosage, side effects, etc.) |
| 6 | `Inventory` | Junction | Real-time stock — which pharmacy has which medicine + price |
| 7 | `PatientMedicine` | Junction | Patient's personal medicine schedule + saved medicines |
| 8 | `Alert` | Event | Notifications for low stock and restock available |
| 9 | `SearchLog` | Log | Every medicine search — powers shortage heatmap |
| 10 | `Disease` | Reference | Medical conditions catalog (Diabetes, Fever, etc.) |
| 11 | `PatientMedicalHistory` | Junction | Which diseases a patient has been diagnosed with |
| 12 | `MedicineDisease` | Junction | Which medicine treats which disease (primary / secondary / preventive) |
| 13 | `AdvanceIntimation` | Transaction | Patient notifies pharmacy to hold / reserve medicine stock |

---

## Relationships (19 Total)

| # | Entity A | Relationship | Entity B | Cardinality | Nullable? |
|---|---|---|---|---|---|
| 1 | User | IS A | Patient | 1:1 | No |
| 2 | User | IS A | PharmacyUser | 1:1 | No |
| 3 | PharmacyUser | MANAGES | Pharmacy | M:1 | No |
| 4 | Pharmacy | HAS | Inventory | 1:M | No |
| 5 | Medicine | STOCKED IN | Inventory | 1:M | No |
| 6 | Patient | SCHEDULES | PatientMedicine | 1:M | No |
| 7 | Medicine | SAVED IN | PatientMedicine | 1:M | No |
| 8 | Patient | HAS HISTORY | PatientMedicalHistory | 1:M | No |
| 9 | Disease | DIAGNOSED IN | PatientMedicalHistory | 1:M | No |
| 10 | Medicine | TREATS | MedicineDisease | 1:M | No |
| 11 | Disease | TREATED BY | MedicineDisease | 1:M | No |
| 12 | User | RECEIVES | Alert | 1:M | No |
| 13 | Medicine | TRIGGERS | Alert | 1:M | No |
| 14 | Pharmacy | LINKED TO | Alert | 1:M | **Yes** — patient alerts have no pharmacy |
| 15 | Medicine | LOGGED IN | SearchLog | 1:M | No |
| 16 | User | CREATES | SearchLog | 1:M | **Yes** — guest searches have no user |
| 17 | Patient | SENDS | AdvanceIntimation | 1:M | No |
| 18 | Pharmacy | RECEIVES FROM | AdvanceIntimation | 1:M | No |
| 19 | Medicine | RESERVED IN | AdvanceIntimation | 1:M | No |

---

## Multi-Valued Attributes (Double Ovals)

| Entity | Attribute | Why Multi-Valued? |
|---|---|---|
| User | `phone_number` | Can have mobile, home, and work numbers |
| Patient | `emergency_contact` | Can have multiple emergency contacts |
| Pharmacy | `phone_number` | Can have multiple contact numbers |
| Medicine | `side_effects` | A medicine has many different side effects |
| Medicine | `contraindications` | Multiple groups of people who should not take it |
