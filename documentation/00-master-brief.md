# CARELINK — Master Project Brief

> **Note for this repository (added 2026-12-15):** this brief was written for a single founder building a startup over ~12 months. CareLink is now built by **two co-founders (Youssef & Oumayma) as a university project with a 9-day deadline**. The vision, principles, security rules and MVP definition below still apply; the team setup, timeline and process are replaced by [`CLAUDE.md`](../CLAUDE.md). Where they disagree, `CLAUDE.md` wins.

**Document purpose:** Single source of truth for the CareLink product vision.
**Working name:** CareLink (temporary; final name, domain, logo and branding are not yet decided)
**Market:** Tunisia first
**Target platforms:** iOS, Android and web
**Ambition:** Full healthcare ecosystem, developed incrementally
**Business objective:** Build a credible product with the potential to become a startup, not merely a demo or university exercise
**Original brief date:** 7 December 2026

---

# 0. Instructions for Claude and other AI collaborators

Treat this document as the product brief.

## How to collaborate

1. Recommend a small-team-friendly implementation: a modular monolith, managed services where appropriate, a small number of technologies, automation and incremental releases.
2. Do not attempt to implement the entire ecosystem at once. Keep the long-term vision broad, but keep the current milestone narrow and achievable.
3. Before making major architectural changes, explain the trade-offs and ask for approval.
4. Do not silently invent product requirements, legal permissions, clinical workflows, integrations, provider data or external API capabilities.
5. Clearly label assumptions, confirmed facts, proposed features and items requiring validation.
6. Prefer maintainable, well-documented code over clever abstractions.
7. When writing code, include validation, authorization, error handling, tests and documentation appropriate to the feature.
8. Never use real patient data in development or testing. Use synthetic/fictitious records.
9. Do not claim the application is legally compliant, clinically validated, secure, production-ready or approved by a regulator merely because technical safeguards have been implemented.
10. For legal, medical, regulatory, pricing, competitor and market claims, identify what must be verified using current authoritative sources and qualified Tunisian professionals.
11. Keep a clear record of decisions, unresolved questions, dependencies and next steps.

## Working protocol for Claude Code

Before editing an existing repository:
- Inspect the project structure and existing code.
- Read README, package manifests, environment examples, migrations and existing documentation.
- Identify the current stack and conventions.
- Do not overwrite or restructure working code without explaining why.
- Propose a short implementation plan before substantial changes.
- Make changes in small, reviewable steps.
- Run relevant linting, type checking, tests and builds.
- Report exactly what changed, what was tested, what failed and what remains.
- Never put secrets, API keys, credentials or real patient information into source control.
- Update documentation and environment examples when configuration changes.

When requirements are ambiguous, ask one focused question rather than making a consequential assumption.

---

# 1. Executive summary

CareLink is a proposed Tunisia-first digital healthcare ecosystem. It aims to connect patients, doctors, clinics, laboratories, pharmacies and other healthcare providers through mobile applications and web dashboards.

The goal is not to make another doctor directory. The long-term product vision is to support the patient's healthcare journey:

**Discover a provider → book an appointment → attend a consultation → organize medical documents → manage treatment → receive results → follow up.**

The platform should make healthcare services easier to discover and coordinate, help healthcare professionals manage administrative workflows, and give patients a structured way to organize their own health information.

The platform is intended to be localized for Tunisia, including French and Arabic support, Tunisian phone numbers, governorates and cities, local provider workflows and relevant insurance-related assistance where feasible and lawful.

CareLink is a working name only. Naming, branding and trademark/domain availability must be researched before public launch.

## Product vision

Create a unified digital healthcare platform that makes healthcare easier to access, organize and manage in Tunisia.

## Product mission

- Help patients discover and access healthcare providers.
- Make appointment booking and follow-up more reliable.
- Give patients a structured, permission-controlled personal health record.
- Help doctors and clinics reduce administrative workload.
- Connect healthcare providers through secure, authorized information workflows.
- Build trust through provider verification, privacy, transparency and good product quality.

## Core product principle

Patients should be able to organize and manage their healthcare experience. Healthcare professionals should only access the patient information they are authorized and have a legitimate reason to access.

This principle must be reflected in the data model, authorization system, user experience and audit trail.

---

# 2. Delivery constraints

## Implications

- Use a modular monolith rather than microservices initially.
- Avoid maintaining separate backend services for every domain.
- Prefer managed infrastructure and managed services when they reduce operational burden.
- Keep the number of frameworks, databases and infrastructure tools small.
- Use shared TypeScript types and validation where practical.
- Automate formatting, linting, type checking, tests, builds and deployment.
- Create a usable MVP before expanding the product.
- Defer expensive integrations and complex clinical functionality.
- Use AI as a coding and productivity assistant, not as an unsupervised decision-maker for medical or legal matters.
- Budget time for testing, security and documentation; coding is not the only work.

---

# 3. Market and competitor context

## Med.tn as the initial reference

Med.tn is the initial reference product to study. Its public-facing offering has included areas such as:
- Doctor discovery and professional profiles.
- Online appointment booking.
- Medical questions and answers.
- Teleconsultation-related services.
- Pharmacy discovery.
- Medication information.
- Professional tools for doctors, including appointment/calendar and practice-related functions.

Website: https://www.med.tn

## TabibNet and other competitors

TabibNet is another relevant Tunisian competitor. Its public materials have advertised patient and provider workflows including records, family accounts, digital prescriptions, appointment management, practice tools and insurance-related estimates.

Website: https://tabibnet.net/en

Do not assume that features absent from one marketing page are absent from the actual product.

## Competitive analysis principles

Create a competitor matrix that distinguishes:
- Feature publicly advertised.
- Feature actually tested.
- Feature available only on a paid tier.
- Feature availability by user role.
- Feature quality/usability.
- Evidence and date checked.
- Unknown / not verified.

## Initial differentiation hypotheses

1. A genuinely connected patient journey from discovery through follow-up.
2. A clear, longitudinal patient medical timeline.
3. Practical clinic operations: secretary workflows, check-in and waiting-room management.
4. Permission-based sharing of medical documents.
5. Strong document organization and carefully constrained AI extraction.
6. Family and caregiver workflows with appropriate consent.
7. A high-quality Tunisian-localized experience.
8. Good provider onboarding and reliable, verified data.

These are hypotheses to validate, not proven market advantages.

---

# 4. Target users and roles

## 4.1 Patient
- Register and manage their own account.
- Maintain their profile and personal health information.
- Search providers and establishments.
- Book and manage appointments.
- Upload and organize personal medical documents.
- Manage medication reminders based on clinician instructions.
- Manage dependent profiles where legally authorized.
- Share selected records with a provider.
- Manage permissions and consent.
- Receive relevant notifications.

## 4.2 Doctor / healthcare professional
- Create a professional account.
- Submit credentials for verification.
- Manage a professional profile.
- Define availability.
- Manage appointment requests.
- View patient information only when appropriately authorized.
- Record consultation information within the applicable professional and legal framework.
- Create prescriptions only where legally permitted and supported by proper professional authentication.
- Schedule follow-ups.
- Communicate with patients through approved workflows.

## 4.3 Secretary / clinic staff
- Manage appointment schedules.
- Confirm, reschedule and cancel bookings.
- Register arrivals and check-ins.
- Manage waiting lists.
- Update waiting-time estimates.
- Perform permitted administrative tasks.

Secretary access must not automatically include access to diagnoses, clinical notes, prescriptions or other restricted clinical content.

## 4.4 Clinic / healthcare organization administrator
- Manage organization details.
- Manage staff membership and roles.
- Manage locations, departments and services.
- Coordinate provider calendars.
- View organization-level operational information permitted by policy.

## 4.5 Laboratory
- Establishment profile, service catalogue, appointment requests.
- Upload results to an authorized patient record and notify patients.

## 4.6 Pharmacy
- Pharmacy profile, location, opening hours and on-duty information.
- Medication catalogue information.
- Stock availability only if a reliable integration or update process exists.

## 4.7 Platform administrator
- Verify professional and organization accounts.
- Manage user accounts and platform configuration.
- Manage specialties and geographic data.
- Handle support cases and complaints.
- Review security and audit events under controlled procedures.
- Manage subscriptions and platform operations.

Platform administrators should not have unrestricted access to clinical records simply because they administer the platform.

---

# 5. Product modules and functional scope (long-term catalogue, not all MVP)

## 5.1 Patient mobile application

### Account and identity
- Registration with phone number or email; OTP verification where supported.
- Login/logout and account recovery.
- Profile management and profile picture.
- French and Arabic language selection.
- Privacy and consent settings; device/session management.
- Optional biometric unlock.
- Account deletion and data-rights workflows as legally required.

### Doctor discovery
Search and filter by: doctor name, specialty, city/governorate, distance, availability, consultation type, language, clinic or hospital, verification status.

Doctor profile fields may include: name and professional title, specialties, verification status, professional identifier, clinic address and map location, contact details, languages, services and consultation types, availability, biography.

Search results should prioritize relevance and transparent criteria. Avoid misleading paid ranking or undisclosed promotion.

### Appointment booking
1. Patient selects a provider.
2. Application shows bookable availability.
3. Patient selects a date and slot.
4. Patient submits a booking request.
5. Provider or authorized staff confirms, or booking is confirmed automatically if the provider has explicitly enabled that workflow.
6. Patient receives confirmation.
7. Reminders are sent.
8. Patient checks in.
9. Consultation takes place.
10. Appointment status is updated.

Appointment statuses: `pending`, `confirmed`, `rescheduled`, `cancelled`, `checked_in`, `in_progress`, `completed`, `no_show`.

Additional functions: cancellation, rescheduling, waiting list, cancellation-slot notifications, appointment history, follow-up booking, reminder preferences.

**Scheduling must prevent double-booking. Use database-level safeguards and transactional booking logic; do not rely only on frontend checks.**

### Personal medical record
Possible sections: health profile, conditions, allergies, consultations, prescriptions, lab results, radiology reports, vaccinations, documents, treatment history. Every record should have provenance, date, source, status and permissions. Distinguish patient-entered from clinician-authored information.

### Medication and treatment manager
Medication list, schedules from clinician instructions, reminders, taken/missed tracking, refill reminders. The system must not independently prescribe or change dosage.

### Family and caregiver management
Dependent profiles, guardian relationships, caregiver permissions, revocation. A family relationship must not automatically grant unrestricted access to medical information.

### Laboratory and examination documents
Upload PDFs/images, categorize, share with a provider, optional OCR. OCR output must be marked as machine-extracted and require user review.

### Pharmacy and medication discovery
Search pharmacies, hours, on-duty info from a reliable source, medication reference data. Do not claim real-time inventory without a working feed.

### Health information and assistant
May explain terminology, help navigate, route to a specialty (non-diagnostic), prepare appointment questions. Must not diagnose, prescribe, change dosage, replace emergency services or present uncertain AI output as fact.

### Notifications and communication
Appointment confirmations and reminders, schedule changes, medication reminders, new documents, follow-ups. Avoid exposing sensitive medical details on lock screens.

## 5.2 Doctor web dashboard
Overview (today's appointments, pending requests, checked-in and waiting patients, cancellations, follow-ups), calendar, availability and leave, patient list, authorized records, consultation workflow, profile, staff management, analytics.

## 5.3 Secretary / clinic dashboard
Booking, confirmation and rescheduling, cancellations, check-in, waiting list, waiting-time updates, doctor availability, multi-doctor calendar, staff permissions. Do not expose clinical notes or diagnoses to secretaries by default.

## 5.4 Clinic and hospital portal
Organization registration and verification, profile, doctors, departments, services, staff accounts, operational reports.

## 5.5 Pharmacy portal
Registration and verification, profile, hours, on-duty status, catalogue.

## 5.6 Laboratory portal
Registration and verification, service catalogue, report upload and delivery, audit trail.

## 5.7 Super administrator dashboard
User management, provider verification, specialty and geographic data, content, support, abuse review, subscriptions, analytics, monitoring, controlled audit-log access. Administrative access to sensitive data must be restricted, justified and logged.

---

# 6. Differentiating product concepts (to validate)

1. **Unified medical timeline:** chronological consultations, prescriptions, results, documents, follow-ups, with source and verification status.
2. **Smart waiting room:** check-in, queue position, estimated waiting time (clearly labelled as an estimate), notifications when the patient's turn approaches.
3. **Document intelligence:** OCR, extraction of values/units/ranges, patient review, keep the original document.
4. **Treatment adherence:** reminders, user-reported doses, refill reminders.
5. **Provider network and interoperability:** long-term, not MVP.
6. **Healthcare expense organizer:** expenses, invoices, manual claim tracking; no promised CNAM integration.

---

# 7. Recommended technical architecture

## 7.1 Approach
Start with a **modular monolith**. One deployable backend with clear internal modules. Split services only when there is a measured reason.

## 7.2 Proposed stack

| Layer | Preferred option | Notes |
|---|---|---|
| Mobile | React Native + Expo + TypeScript | iOS and Android |
| Web | Next.js + React + TypeScript | Public web and role-based dashboards |
| Backend | NestJS + TypeScript | Modular monolith and REST API |
| Database | PostgreSQL | Relational application data |
| Geospatial | PostGIS | Nearby provider search |
| ORM | Prisma | Schema, migrations and queries |
| Cache/queues | Redis, when needed | Cache and background jobs |
| File storage | Private S3-compatible storage | Medical documents |
| API docs | OpenAPI / Swagger | API documentation |
| Real-time | WebSockets where necessary | Queue and booking updates |
| Push | FCM / APNs | Mobile notifications |
| Maps | Mapbox or Google Maps | Evaluate cost and terms |
| Deployment | Docker-compatible managed hosting | Keep operations simple |
| Monitoring | Error tracking and structured logs | No sensitive health data in logs |

## 7.3 High-level architecture

```text
   MOBILE APP (React Native / Expo)     WEB APP (Next.js)
                 \                         /
                  \------ HTTPS / API ----/
                              |
                              v
                 BACKEND (NestJS modular monolith)
                              |
        +---------------------+---------------------+
        |                     |                     |
   PostgreSQL +         Private object         Redis /
     PostGIS               storage          background jobs

External integrations (only when validated): SMS/email/push, maps,
payments, AI/document processing, authorized healthcare integrations.
```

## 7.4 Backend modules (long-term)
Auth, Users, Roles and permissions, Patients, Providers, Organizations, Search, Scheduling, Appointments, Medical records, Documents, Consultations, Diagnoses, Prescriptions, Medications, Laboratory results, Pharmacies, Notifications, Communication, Telemedicine, Billing, Administration, AI/document processing, Audit and security.

Implement only modules needed by the current milestone.

## 7.5 Monorepo structure

```text
carelink/
├── apps/
│   ├── mobile/
│   ├── web/
│   └── api/
├── packages/          (only if needed)
├── documentation/
├── .env.example
├── README.md
└── package.json
```

---

# 8. Initial database design

## 8.1 Initial entities

| Entity | Example fields / purpose |
|---|---|
| User | id, email, phone, password_hash, status |
| Role | id, name |
| UserRole | user_id, role_id |
| PatientProfile | user_id, date_of_birth, profile fields |
| DoctorProfile | user_id, specialty, professional identifier, verification status |
| Organization | id, name, type, address |
| OrganizationMember | organization_id, user_id, role |
| Specialty | id, name and translations |
| Appointment | patient_id, doctor_id, slot, status |
| Availability | doctor_id, start_time, end_time |
| MedicalRecord | patient_id, record_type, date, source |
| MedicalDocument | record_id, storage_key, mime_type, metadata |
| Consultation | patient_id, doctor_id, date, status |
| Diagnosis | consultation_id, code, description |
| Prescription | patient_id, doctor_id, issued_at, status |
| PrescriptionItem | prescription_id, medication_id, instructions |
| Medication | id, name, active ingredient |
| LabResult | patient_id, test_name, value, unit, date, source |
| Allergy | patient_id, substance, reaction |
| FamilyRelationship | owner_id, dependent_id, relationship, status |
| Consent | patient_id, grantee, purpose, status, expiry |
| Notification | user_id, type, content, read_at |
| AuditLog | actor_id, action, resource, timestamp, purpose |

Conceptual starting point, not a final schema.

## 8.2 Data-model rules
1. Authentication identity is separate from patient and doctor profiles. One person may have multiple roles.
2. Organizations and staff memberships are modeled explicitly.
3. Medical records distinguish patient-entered from clinician-authored information.
4. Medical files go in private object storage; the database stores metadata.
5. Every sensitive resource needs resource-level authorization.
6. Consent grants need scope, purpose, status, expiry/revocation and auditability.
7. Clinical record corrections are traceable; do not overwrite history.
8. Store timestamps in UTC; render in local timezone.
9. Use explicit units and reference ranges for lab values.
10. Define retention and deletion rules with legal advice before production.

## 8.3 Appointment integrity rules
- A provider cannot have overlapping confirmed bookings (unless a capacity-based group slot is configured).
- Booking must be transactional.
- Availability is generated from provider schedule, exceptions and existing bookings.
- A cancelled appointment releases its slot according to policy.
- Rescheduling preserves history.
- Time zone and daylight-saving behavior must be tested.
- A booking request must not be shown as confirmed before confirmation occurs.

## 8.4 FHIR interoperability
Design with HL7 FHIR concepts in mind; do not implement a full FHIR server. Mappings: PatientProfile → Patient, DoctorProfile → Practitioner, Organization → Organization, Appointment → Appointment, Consultation → Encounter, Allergy → AllergyIntolerance, Prescription → MedicationRequest, LabResult → Observation, Lab report → DiagnosticReport, MedicalDocument → DocumentReference. Reference: https://hl7.org/fhir/

---

# 9. Security, privacy and regulatory work

## 9.1 Tunisian legal topics to investigate
Organic Law No. 2004-63 on personal data protection; INPDP requirements; professional confidentiality and medical ethics; telemedicine rules (Decree No. 2022-318 and later orders, to be verified against official sources); e-prescriptions and electronic signatures; professional verification; hosting and cross-border transfers; patient rights; advertising and provider ranking rules. INPDP: https://www.inpdp.tn/

## 9.2 Security baseline
HTTPS/TLS; encryption at rest; strong password hashing (Argon2id or managed identity); secure sessions with rotation and revocation; MFA for privileged accounts; role-based and resource-level authorization; consent checks; audit logs for sensitive reads/writes; private file storage with short-lived signed URLs; rate limiting; secrets management; dependency scanning; encrypted backups; monitoring; data minimization; no sensitive health information in logs, analytics or notification previews.

## 9.3 Authorization model
Never rely only on role checks. A `doctor` role does not authorize reading every patient's record. Access decisions consider: authenticated user, active role, patient relationship, organization membership, consent, purpose and scope, sensitivity, expiry, audit. Build and test authorization centrally.

## 9.4 Development data policy
Synthetic data only. No real patient documents in AI tools, screenshots, demos, bug reports or repositories. Demo accounts must be clearly fictitious.

---

# 10. AI feature policy
AI supports organization and education, not clinical decisions. Label AI output, preserve originals, allow review, show uncertainty, never fabricate, diagnose, prescribe or change medication. Keep AI out of the critical path for the MVP.

---

# 11. Business model hypotheses
B2B2C: free patient accounts; paid doctor SaaS (illustrative: Starter 49 TND/month, Professional 99 TND/month, not validated); clinic, lab and pharmacy subscriptions; enterprise agreements. Avoid intrusive patient advertising and paid doctor rankings. Commercial arrangements with medical professionals require legal review.

---

# 12. Roadmap (original long-term plan)

- **Phase 0, Discovery:** competitor research, interviews, MVP definition, prototype.
- **Phase 1, Foundation:** repo, auth, users and roles, profiles, verification, database, API conventions, admin, logging, tests.
- **Phase 2, Appointment MVP:** search, profiles, availability, booking, lifecycle, doctor and secretary dashboards, history, notifications, admin verification.
- **Phase 3, Patient records:** documents, timeline, history, allergies, sharing, audit.
- **Phase 4, Treatment and family.**
- **Phase 5, Provider network:** clinics, labs, pharmacies, waiting room.
- **Phase 6, Advanced:** AI extraction, analytics, FHIR, telemedicine, CNAM, payments (all after validation).
- **Phase 7, Pilot and launch.**

## First MVP scope

**Patient:** registration and login, doctor search, doctor profile, appointment booking, appointment history, notifications.
**Doctor:** professional profile, availability calendar, appointment management, patient list with minimum necessary information.
**Secretary:** appointment administration, check-in, waiting list.
**Administrator:** user management, doctor verification, specialty and geographic data, basic monitoring.

Do not include AI diagnosis, telemedicine, CNAM integration, real-time pharmacy stock, hospital integrations or a complex clinical record system in the first MVP.

---

# 13. Development workflow

## Definition of done
Requirements understood; UI states (loading, empty, success, error); backend validation; authorization checks; database constraints; error handling; tests for important business rules; accessibility and responsiveness; documentation; no secrets committed; manual end-to-end verification.

Do not treat AI-generated code as trusted by default: review it, run it, test it and understand it before merging. Keep one canonical project brief; avoid separate AI conversations inventing conflicting architectures.

---

# 14. Success metrics (potential)
Active patients, verified doctors, active clinics, appointment requests, confirmation and completion rates, cancellation and no-show rates, provider response time, retention, uptime, security incidents.

---

# 15. Risks and mitigation

| Risk | Mitigation |
|---|---|
| Sensitive data leakage | Data minimization, encryption, authorization, audit, security testing |
| Fake providers | Manual credential verification and periodic review |
| Double-booking | Transactional scheduling and database constraints |
| Poor provider adoption | Validate provider value before scaling demand |
| Incorrect health information | Qualified review and source attribution |
| AI hallucinations | Constrained scope, labelled output, human review |
| Outdated pharmacy information | Verified updates and timestamps |
| Legal non-compliance | Qualified local advice before real data |
| Excessive scope | MVP discipline and deferred-feature list |
| Team overload | Managed services, automation, small milestones |
| Vendor lock-in | Portability and export strategy |
| Downtime/data loss | Monitoring, backup and recovery exercises |

Three non-negotiable priorities: **patient privacy**, **trustworthy information and verified providers**, **reliable core workflows**.

---

# 16. Open decisions (not settled)
Final name and brand; launch geography; MVP specialties; request-and-confirm vs instant booking; phone vs email sign-up; credential verification process; hosting and data residency; storage and identity provider; SMS vendor; maps provider; payment provider; patient document vault; clinical records and e-prescription scope; telemedicine scope; CNAM feasibility; pricing; support arrangements; legal authorizations.

---

# 17. Final product definition

- **CareLink Patient:** discover providers, book appointments, organize history, store and share documents, treatment reminders, family coordination.
- **CareLink Professional:** appointments, availability, staff, authorized patient information, consultations, follow-ups.
- **CareLink Network:** clinics, labs, pharmacies, hospitals, authorized data exchange.

The long-term ambition is a connected healthcare journey, not simply a doctor directory.

---

# Appendix: terminology
- **MVP:** Minimum Viable Product.
- **PRD:** Product Requirements Document.
- **RBAC:** Role-Based Access Control.
- **FHIR:** HL7 Fast Healthcare Interoperability Resources.
- **OCR:** Optical Character Recognition.
- **B2B2C:** Business-to-Business-to-Consumer.
- **Modular monolith:** One deployable backend organized into separated business modules.
- **Audit log:** Traceable record of important actions and access.
- **Resource-level authorization:** Permission checks on the specific record, not only the user's role.

This brief is a planning document, not a legal opinion, clinical protocol, security certification or validated business plan.
