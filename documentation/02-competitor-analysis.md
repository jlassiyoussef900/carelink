# Competitor analysis

Owner: Youssef. Checked on **21 December 2026**, by reading the public pages of each site (no account was created, nothing was tested inside the products). Section 4 of the report summarises it. Earlier notes by Oumayma, with ideas from the same sites and from the press: `documentation/specs/2026-12-19-tunisia-comparison.md` (PR #29).

**How to read it.** "Yes" means the feature is advertised or visible on the pages read. "Not seen" means it was not on those pages, **not** that the product lacks it. Pricing, "about" and pharmacy pages were not read, except where listed.

## Pages read

| Site | Pages read (21 Dec 2026) | Loaded |
|---|---|---|
| Med.tn | https://www.med.tn/ and https://www.med.tn/medicament | Yes |
| DabaDoc (Tunisia) | https://www.dabadoc.com/tn | Yes |
| TabibNet | https://tabibnet.net/en and https://tabibnet.net/en/fonctionnalites | Yes |
| Tobba | https://www.tobba.tn/ | Yes, but much of the page shows untranslated interface keys |
| ApothiCare (Ordre des pharmaciens) | https://www.apothicare.tn and https://www.ordre-pharmaciens.tn | **No**: neither address resolved. To check again in a browser, with the right address |

## Features

| Feature | Med.tn | DabaDoc | TabibNet | Tobba | CareLink |
|---|---|---|---|---|---|
| Doctor search (specialty, city) | Yes | Yes | Yes (also language and availability) | Yes | Yes (also language, consultation type, next free time) |
| Online booking | Yes | Yes | Yes | Yes | Yes (a request the clinic confirms) |
| Teleconsultation | Not seen | Yes | Unclear | No | No |
| Home visits | Not seen | Yes | Not seen | Not seen | Information and filter only |
| Medical record, documents | Not seen | Not seen | Yes | Not seen | Yes |
| Family accounts | Not seen | Not seen | Yes | Not seen | Yes |
| Medicine database | Partly: names, laboratories, therapeutic classes; no molecule or price seen in the list | Not seen | Not seen | Not seen | Yes (invented): molecule, other brands |
| Medicine stock in pharmacies | Not seen | Not seen | Not seen | Not seen | Yes (invented), with a notice when back |
| Pharmacies, on duty | Yes (filter "Garde 24/24") | Only "Pharmacie" as a search filter | Not seen | Not seen | Yes |
| Medication reminders | Not seen | Not seen | Not seen | Not seen | Yes |
| Appointment reminders | Yes | Yes | Yes | Not seen | Yes |
| Queue position, estimated wait | Not seen | Not seen | Not seen | Not seen | Yes |
| Insurance (CNAM) | Not seen | Not seen | Yes: refund estimates | Not seen | Manual refund tracking |
| Lab results to the patient | Not seen | Not seen | Not seen | Not seen | Yes |
| Tools for doctors, secretaries | Not read | SMS confirmations and reminders | Yes, secretary accounts | On a separate site, not read | Yes |

## Notes per site

- **Med.tn.** « Sélectionnez votre médecin, choisissez la date et l'heure de votre rdv et recevez votre sms/mail de confirmation. » and « Recevez des sms/mail de rappel personnalisés » (appointments). The pharmacy filters include « Garde 24/24 ».
- **DabaDoc.** « Prenez rendez-vous avec votre médecin au cabinet ou en vidéo »; search tabs « Au cabinet », « En vidéo », « A Domicile », « À la clinique ». For doctors: « Accès illimité à la vidéo consultation ».
- **TabibNet.** "Filter by specialty, city, language and availability to find the right practitioner."; "Family account (loved ones)"; "TabibNet estimates the covered share and your out-of-pocket cost."; "Create a dedicated secretary account to handle calls, appointments and routine tasks." Reminders are for appointments. For doctors: "From 399 TND / month" on the home page.
- **Tobba.** « Aucun service de téléconsultations médicales n'est actuellement disponible sur ce site. » The same paragraph says patients can book with doctors and health professionals. The practitioner area is on another site, not read.
- **ApothiCare.** Not loaded. Oumayma's notes (PR #29) describe it as the official list of on-duty pharmacies; not checked by us on 21 December.

## What it means for CareLink

- Doctor search and online booking are common. TabibNet already has records, family accounts, insurance estimates and secretary accounts. We don't claim to be first on these.
- Not seen on any page read: medicine stock in pharmacies, medication reminders, the queue position with an estimated wait, and lab results sent to the patient. These are what CareLink adds to the appointment, in one path.
- The others have real doctors and real data; CareLink's are invented. Teleconsultation (DabaDoc) and home visits are future features for us.
