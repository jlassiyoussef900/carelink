# Laboratories (row 14, brief 5.6)

Oumayma, 2026-12-19. Group 2.

## What

- **Lab accounts.** The admin creates a laboratory and its first account (role `lab`), like a pharmacy. A lab keeps its list of services: name, price in dinars (optional) and the usual delay in days (optional).
- **Public list.** `/labs`: laboratories by city and name, with their services. No account needed.
- **The patient decides.** On "Mes documents" a patient allows a laboratory to send them results, and can withdraw it at any time. Without that, a lab can't send anything, and it never sees the patient's other documents.
- **Sending a result.** On `/lab`, the lab picks one of the patients who allowed it, and sends a PDF or a photo (5 MB, type read from the first bytes) with a name and a date. It lands in the patient's documents as `lab_result`, marked "Envoyé par …"; the patient gets a notification. The 50-document limit of the patient applies.
- **The lab can't read it back.** It sees the list of what it sent (name, date, patient) as its trail; the file stays the patient's. The patient can delete it like any document.
- **Trail.** Every allow, withdraw and sent result writes one `audit_logs` row, in the same transaction.

## Data

- `labs` (name, city, address, phone), `lab_staff` (lab, user), `lab_services` (lab, name, price in millimes, delay in days), `lab_patient_links` (lab, patient, allowed at, withdrawn at).
- `documents.lab_id`: the lab that sent it, or null.
- Role `lab`, notification type `lab_result`.

## Not built

A lab booking or opening hours; results as structured values (only files); family members allowing a lab for someone else (documents aren't open to family members yet); a lab reading a result again.
