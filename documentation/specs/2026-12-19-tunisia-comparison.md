# Proposal: what CareLink can learn from Tunisian health sites (Oumayma, 2026-12-19)

Status: **agreed on 2026-12-21** (Youssef's review of #29). Built since: "tell me when it's back" (stock alerts, #64) and the cost and CNAM refund tracker ("Mes dépenses", row 15; the "send before" date is row 20). Future features: reserving a medicine at a pharmacy, nearest first, home visits. Real medicine names, molecules and prices: after the project. Youssef owns `02-competitor-analysis.md`; this can feed it.

## What the main sites do

| Site | What it offers |
|---|---|
| Med.tn | Doctor directory with search by distance, online booking with notifications, health questions answered by doctors (published without the patient's name), a medicine and pharmacy database built from DPM and PCT data |
| DabaDoc | Booking, home visits, teleconsultation (also for psychology) |
| Tobba.tn | Teleconsultation. The law allows it only for a patient the doctor has already seen in person |
| ApothiCare (Ordre des pharmaciens) | Official on-duty pharmacies |
| DAWI.tn, MédicaNow | Which pharmacies probably have a medicine |
| E-CNAM, Khadamet | Following one's CNAM refunds, yearly ceiling, chronic-disease files |

No site puts medicines, pharmacies, treatments, documents and appointments together. That is CareLink's edge.

## What patients struggle with (press, 2025–2026)

Long waits, missing medicines (90 % of the missing ones have no local substitute, Sept. 2025), high prices, CNAM refunds that can take months, the tiers payant suspended in private pharmacies since 8 December 2025 (patients pay everything first), and specialists far away (118 km on average for some specialties, Sina Connect study, Sept. 2026).

## Proposed ideas (ordered)

1. **Reserve my medicine at a pharmacy.** The patient sends their prescription (the scan of #14) to a pharmacy; the pharmacist confirms they have it and keeps it for a time. Builds on pharmacies (#24), the pharmacist account and the scan. No Tunisian site does it.
2. **"Tell me when it's back".** A notice when a missing medicine is in stock again, nationally or in a chosen pharmacy.
3. **Cost and refund tracker.** What a prescription will cost, receipts paid, how much of the CNAM yearly ceiling is left, where each claim stands. Entered by hand (no CNAM link). Gives row 15 (`feature/expenses`) this angle.
4. **Nearest first.** Doctors and pharmacies sorted by distance from the patient's governorate; when there is no specialist nearby, the closest one.
5. **Arabic.** Already row 16; important for older patients.

**Future feature (not now):** home visits, maybe for psychology first, next to teleconsultation (which needs a first in-person visit by law).

## Proposed: real medicine data from DPM, PCT and CNAM

Today the medicines are invented brands with real molecules (decision log, 2026-12-17), so that an invented stock never sits next to a real brand.

What is public:
- **PCT prices**: "Prix des médicaments (juillet 2026)" on idaraty.tn (reference, name, wholesale, pharmacy and public price). Only about 300 rows are shown, there is no download and no license stated.
- **CNAM "VEI" list** (3 December 2025): PCT code, brand name, molecule (DCI) and category (vital, essential, intermediate), which gives the refund level.
- **DPM**: the register of authorised medicines; the site did not answer when we tried.
- **Stock is not public** anywhere. Availability would stay invented.

Proposal: take real names, molecules, forms, prices and the CNAM category from these lists (a file in `apps/api/prisma/demo/`, with the source and date), keep the stock invented and say so on every medicine page ("Disponibilité : données de démonstration"). To decide together, because it changes the 2026-12-17 decision. Files have to be downloaded by hand (our tools can't reach these sites), and we must check the terms of reuse first.

Sources: med.tn, apps.apple.com (Med.tn, ApothiCare), dabadoc.com, webmanagercenter.com (Tobba.tn), managers.tn (teleconsultation rule; CNAM VEI list), allafrica.com and businessnews.com.tn (CNAM, shortages, Sina Connect study), idaraty.tn (PCT prices).
