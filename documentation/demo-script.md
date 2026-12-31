# Demo script

About 10 minutes. One person talks, the other clicks; change halfway. All the accounts are invented, with the password `CareLink123!` (doc 06, "Demo accounts"). The steps are those of Appendix A of `report.md`.

Rehearsed on 21 December 2026 on a copy of the shared database, in a browser, every button clicked: every step works. The pictures in `images/demo/` were taken again on 31 December with the new look (#78), during a run of the same steps on a local copy of the demo data; they are the plan B if the internet or the database fails.

## Before the demo

1. **On the morning:** tell each other, then run `npm run db:seed`. It rebuilds the demo appointments around that day. Sami is in the waiting room only on a weekday.
2. **Check that no leftover of testing shows:** Sami has no photo, his record has only asthma, the flu vaccine, the penicillin allergy; his documents only the two "(fictive)" ones. The seed doesn't remove what someone added by hand.
3. **Log in to each account in its own window before starting**, and keep them open: a normal window, a private window, and another browser if needed. Logins are limited to 5 a minute, and the demo uses 8 accounts.
4. Mark every notification of Sami, Ines and Nour as read ("Tout marquer comme lu"), so the new ones stand out.
5. Load every page once: the database sleeps when nobody uses it, and the first answer is slow.
6. **After 10:00**, step 6 needs two requests for the same time on the next day. Make them before the demo: Walid, then Nour, each asks Dr Amira for 10:00 the next day.

## The steps

| # | Account | Click | Say |
|---|---|---|---|
| 1 | Visitor, not logged in | « Trouver un médecin » → Spécialité « Médecine générale » → « Plus de filtres » → Langue « Anglais », Disponibilité « Dans les 7 jours » → « Rechercher » | No account needed. Only verified doctors, each with the next free time |
| 2 | Visitor, then `ines@` | Dr Amira → a time on another day → the login page opens → log in as Ines → back on the same page → the time again → **scroll down to the box** → « Confirmer » → « Voir mes rendez-vous » | It's a request: the clinic confirms it. « En attente de confirmation » |
| 3 | `secretary@` | « Accueil du cabinet » → « Confirmer » on Ines's request → « Patient arrivé » on Ines's appointment of today | The secretary runs the front desk for two doctors |
| 4 | `ines@` (a phone, or a narrow window) | Her home page after login → « Voir la salle d’attente » (also on « Rendez-vous ») | Her place and an estimate, always called an estimate. The others are counted, never named |
| 5 | `dr.amira@` | « Commencer la consultation » (Sami) → « Terminer la consultation » → « Dossiers partagés » → « Ouvrir le dossier » → « Rédiger le compte rendu » → fill in → « Enregistrer » | Only the doctor does this. Sami shared his record with her; she sees nothing of patients who didn't |
| 6 | `dr.amira@` | « Rendez-vous » → the two requests for 10:00, each with « Une autre demande pour cette heure » → « Confirmer » on one → **press OK in the browser's box** → then show Nour's notifications | The other request is closed and that patient is told at once |
| 7 | `sami@` | « Dossier médical » (the new summary, « Écrit par Dr Amira ») → « Ma famille » (Lina, and Ines whom he helps) | The patient decides who sees what. A child has no account; a relative gets only the areas opened to them |
| 8 | `sami@` | « Traitements » → « Médicaments suivis »: Gastrofict « Bientôt fini », « En rupture » → « Voir Gastrofict 20 mg » → the other brand, « Où le trouver » | What makes CareLink different. The dose is always the patient's text; we never change it |
| 8b | `sami@`, then `pharmacie@`, then `sami@` | « Médicaments » → Salbudemo → « Me prévenir quand il revient » → as the pharmacist, « Disponible » on Salbudemo → Sami's « Notifications » | One notice, as soon as a pharmacy has it |
| 9 | `sami@` | *Only if the real AI was tried:* « Scanner une ordonnance » with an invented prescription | The AI only reads; the patient checks |
| 10 | `admin@` | « Administration » → « Vérifier » on Dr Rania → as a visitor, search « Rania » → back as admin, « Statistiques » | Doctors are checked before patients see them. The statistics name no patient |
| 11 | Visitor | « Urgence » in the footer | 190, 198, 197, one touch away. CareLink never delays an emergency |

## Pictures (plan B)

| Step | Picture |
|---|---|
| 1 | `images/demo/01-search.png` |
| 2 | `02a-login.png`, `02b-request.png`, `02c-my-appointments.png` |
| 3 | `03a-desk.png`, `03b-checked-in.png` |
| 4 | `04-waiting-room-phone.png` |
| 5 | `05a-dashboard.png`, `05b-in-consultation.png`, `05c-summary.png` |
| 6 | `06a-two-requests.png`, `06b-nour-told.png` |
| 7 | `07a-record.png`, `07b-family.png` |
| 8 | `08a-treatments.png`, `08b-medicine.png`, `08c-alert.png`, `08d-pharmacy-stock.png`, `08e-sami-told.png` |
| 10 | `10a-to-verify.png`, `10b-rania-found.png`, `10c-statistics.png` |
| 11 | `11-urgence.png` |

They were taken in the evening, so step 6 shows two requests for 11:00 the next day, and the two requests of the day can only be refused.
