# UI / UX

The interface is in French. Each person documents their own screens here.

## Shared pages

Since 2026-12-19 every page is in French and has the same light look (`apps/web/src/lib/doctor-theme.ts`), also on a computer in dark mode: home, login, sign-up and the header included.

- **Header:** the pages of the user's role, and "Notifications" with the number of unread ones, read again on each page.
- **Login and logout:** after a login, the page asked for before it opens, unless the account has no access to it (`afterLogin` in `lib/home-of.ts`). A logout loads the app again, so nothing of one person stays in the browser's memory for the next: Next.js keeps visited pages, with their forms.
- **Keyboard and screen readers:** the first Tab shows "Aller au contenu", which jumps over the menus. On sign-up the focus goes to the first wrong field, whose error is read. To move the focus to a message, draw it first with `flushSync`.
- **Titles of the patient pages** ("Traitements", "Rendez-vous", "Dossier médical") are also right when acting for a family member.
- Checked with axe at 1280, 390 and 320 px on 21 pages, header included, with the computer in dark mode. Not checked with a real screen reader.

## Look and illustrations

Since the redesign (`feature/premium-design`) the public pages, the sign-in pages and the patient home share this look:

- **Fonts and colours** (`lib/doctor-theme.ts`): Fraunces for titles, Figtree for text; pharmacy green, cream and white, with the warm colour only for what needs someone now.
- **Illustrations** (`lib/art.ts`, files in `assets/art`): eleven drawings, one per part of the app (booking, doctor, confirmation, waiting room, medicines, pharmacy, laboratory, treatments, record, family, sign-in). They were **generated with Figma AI** on 2026-12-21, in our colours. They are only for the look: hidden from screen readers, never the only way to say something.
- **Page titles** (`components/page-intro.tsx`): the four searches and the patient home start with a card holding the title and the page's drawing. On phones only the title shows.
- **Small marks** (`components/marks.tsx`): a drawing per specialty, a cross for pharmacies, a flask for laboratories.
- **Motion** (`components/motion.tsx`, GSAP and Lenis): smooth scrolling, section titles that rise into view, and a short entrance on each page. All of it is off for people who ask for less motion.
- Checked in December 2026 with axe, header included, at 1280, 390 and 320 px: home, the four searches, sign-in, sign-up, patient home and notifications. Not checked with a real screen reader.

## Menu

The header is one row at every width (`components/site-header.tsx`), in a rounded bar that floats over the page.

- **Computers (from 1024 px):** the public pages and the pages of the user's work; a patient's pages are under "Mon espace"; the account and "Se déconnecter" are under the first name.
- **Public pages by role:** visitors and patients see all five searches; a doctor sees medicines, pharmacies, laboratories and clinics; a pharmacist sees medicines and pharmacies; the secretary, the laboratory, the clinic and the admin see only their own page. Only the menu changes: the pages stay open to everyone.
- **Phones and tablets:** the bell with the unread number, and one "Menu" button with everything in groups.
- **Profile photo:** a small circle next to the name, on computers in the header and on phones in the menu. Without a photo, only the name.
- **Keyboard and screen readers:** each menu is a button that says if it is open, followed by a list of links. Escape closes it and keeps the focus on the button; it also closes with a click elsewhere or when the keyboard leaves it. The current page is marked.
- **To add a page:** one line in `links`; a patient page goes under "Mon espace" by itself.
- Checked on 2026-12-20 with axe, menus open and closed, at 1280, 1024, 768, 390 and 320 px, for every role, with a stand-in for the API.

## Logo and wrong addresses

- **Logo:** an eight-point star, as on Tunisian doors and tiles, with a medical cross. It is in the header (`components/logo.tsx`) and it is the browser icon (`app/icon.svg`, `favicon.ico` and `apple-icon.png`, which have the same drawing).
- **"Page introuvable"** (`app/not-found.tsx`): any address that doesn't exist answers 404 in French, with links to the home page and the doctor search. Doctors, medicines and pharmacies keep their own message.
- Checked on 2026-12-20 with axe at 1280, 390 and 320 px.

## Home page

`/` shows the whole path, from the appointment to the medicine: the promise beside a drawing, a doctor search (specialty and city, sent to `/doctors`), tiles for each part of the app and for the emergency number, the three steps of an appointment (the drawing changes with the step being read), a medicine search with pharmacies open now or on duty, and the patient's pages. "Vous êtes médecin ?" is only for visitors.

- States: loading (an empty box of the same size), ready, API down (a short message instead of the search; the rest of the page still works).
- Every page ends with a footer: a link "Urgence : appelez le 190 (SAMU)", then university project, invented data, not a replacement for a doctor.
- Checked on 2026-12-20 with axe at 1280, 390 and 320 px, with a stand-in for the API.

## Patient home ("Mon espace")

`/patient` is the first page of a patient after login or sign-up (`lib/home-of.ts`); the other roles start on their own page too (dashboard, desk, pharmacy, laboratory, clinic, administration), and a doctor without a profile on `/account`, which asks for it. It shows the patient's own day:

- their place in the queue, once they have arrived at the clinic, with the wait always called an estimate;
- the next appointment as a ticket, with its status;
- today's doses on a line, with "J'ai pris" and "Annuler" for the doses that can be marked, and the treatments that are almost finished;
- the three newest unread notifications, and links to the other pages.

- **States:** each part loads and can fail on its own, with "Réessayer"; a warning says when the page may be out of date; empty states for no appointment, no dose, nothing to read.
- **Warm colour** (`warm` in `doctor-theme.ts`): only for what needs the patient now. It always comes with a text or an icon.
- **Icons:** `components/icons.tsx`, hidden from screen readers because a text is always next to them.
- The movement of a tick is off for people who ask for less motion.
- The page is about the patient only. A family member's data stays on the pages with "Pour qui ?".
- Checked on 2026-12-20 with axe at 1280, 390 and 320 px, with a stand-in for the API.

## Doctor profiles

| Screen | Path | States |
|---|---|---|
| Public doctor profile | `/doctors/[id]` | Loading, profile, not found or not verified, service down (with retry) |
| My profile (doctor) | `/doctor/profile` | Loading, first time, pending, verified, rejected, saved, refused by the API, not logged in, not a doctor, service down (with retry) |

The form tells the doctor, before they save, that changing the licence number or the specialty needs a new verification.

## Doctor search

| Screen | Path | States |
|---|---|---|
| Find a doctor | `/doctors` | Loading, results (with paging when more than 20), no results (with "Effacer les filtres"), page after the last one, service down (with retry) |

A GET form with the filters in the address: name, specialty, city grouped by governorate, free time, consultation type, language and order. Each result card shows the next free time ("Prochain créneau : lundi 21 décembre à 09:00") and opens the public profile, which shows the languages and consultation types, and how a home visit is arranged. It needs JavaScript: the results arrive after the page and are hidden without it (checked on 2026-12-19).

Since 2026-12-20 the page has the same look as the others. The filters are beside the results on a computer and above them on a phone, where free time, consultation type, language and order are under "Plus de filtres"; that part opens by itself when one of them is used. The whole card can be clicked, but screen readers hear the link as the doctor's name only. Checked with axe at 1280, 768, 390 and 320 px.

The page cleans the address before calling the API: bad ids or page numbers are dropped, and a name search longer than 5 words or 100 characters is shortened, so a hand-edited link never shows an error.

Known limit: after a search the form is redrawn with the new values, so the keyboard focus goes back to the top of the page, as with a classic form submit.

## Availability

| Screen | Path | States |
|---|---|---|
| My hours (doctor) | `/doctor/availability` | Loading, no profile yet, closed day, invalid hours, saved, service down (with retry). Sends visitors who aren't logged in to `/login` |
| Free slots | On `/doctors/[id]` | Loading, slots by day, no free slot, service down (with retry). Moves 7 days at a time |

## Booking

On the doctor's page, the free times are buttons.

| Who | What a click does |
|---|---|
| Not logged in | Goes to `/login?next=/doctors/<id>`, then back |
| Patient | Selects the time (darker) and opens the confirmation box below the list; the keyboard focus moves to the box |
| Doctor, secretary, admin | Nothing: the times are labels, with "Seuls les patients peuvent prendre rendez-vous." |

Confirmation box states: asking (day, time, length, "Le médecin doit confirmer votre demande."), sending ("Envoi…"), sent (green message, the list reloads), refused (the API's message, and for a taken time the list reloads), session expired ("Votre session a expiré. Reconnectez-vous."), failed ("La demande n’a pas pu être envoyée. Réessayez.").

## Doctor dashboard

| Screen | Path | States |
|---|---|---|
| My appointments (doctor) | `/doctor/dashboard` | Loading, no request, no appointment that day, step refused, page out of date, service down (with retry). Sends visitors who aren't logged in to `/login` |

The doctor pages share a menu (`staff-nav.tsx`). On computers it is one row: Rendez-vous, Calendrier, Suivis et patients, Dossiers partagés, Documents partagés, and "Réglages" (Mes horaires, Mes secrétaires, Mon profil). On phones it is one button with the name of the current page. A secretary's two pages ("Accueil du cabinet" and "Calendrier du cabinet") are in the header, so they don't get this menu.

Since 2026-12-20 a card above the board (`now-card.tsx`) shows the one patient that matters now: in consultation (dark green), already there (warm colour) or the next appointment, with the step to take if the API allows it. It shows only for today. In the day's list only the next step is a full button; "Annuler", "Absent" and "Déplacer" are text buttons, 44 px high. On phones a link goes down to the requests. Checked with axe at 1280, 1024, 768, 390 and 320 px with a stand-in for the API, and every doctor page at 1280, 390 and 320 px with the demo data.

## Look of the doctor pages

The public doctor profile and the three doctor pages share one file, `apps/web/src/lib/doctor-theme.ts`: fonts (Fraunces for titles, Figtree for text), colours, cards, buttons and fields. Change the look there, not in each page.

## Accessibility of the doctor pages

| Rule | How |
|---|---|
| Contrast | Text at least 4.5:1, borders of fields and buttons at least 3:1 |
| Keyboard | Thick outline on the selected element. After a step on an appointment, or after removing hours, the focus stays in the same list |
| Announcements | Each change of an appointment is written on the page in a `role="status"` area, so screen readers say it |
| Touch | Buttons and fields are at least 48 px tall |
| Small screens | No sideways scrolling from 320 px wide |

Checked with axe-core at 1280, 390 and 320 px, in light and dark mode, and with the keyboard. Not checked with a real screen reader.

## Patient dashboard

`/patient/appointments` ("Mes rendez-vous", patients only), linked from the header and from the message after a booking. Same look as the doctor pages (`doctor-theme.ts`), since patients book on `/doctors/[id]`.

| Part | Content |
|---|---|
| À venir | Doctor, specialty, day and time, status ("En attente de confirmation", "Confirmé", "Arrivé", "En consultation"), and "Annuler" when it's allowed. Empty: "Aucun rendez-vous à venir." with a link "Trouver un médecin" |
| Historique | The same rows, with "Terminé", "Annulé", "Absent", "Déplacé" (with "Déplacé au …"), or "Sans réponse" for a request nobody answered. Empty: "Aucun rendez-vous passé." |

States: loading, load failed (with "Réessayer"), cancel asks first ("Ce choix est définitif."), cancelling ("Annulation…"), cancelled (green message, announced by screen readers; the keyboard focus goes to "À venir"), cancel failed (session expired; "Ce rendez-vous vient de changer."; service down), page out of date (the list didn't reload: "La page n’est plus à jour : le service ne répond pas." with "Réessayer"). Checked in the browser by Youssef.

## Rescheduling

"Déplacer" appears on "Mes rendez-vous" (patient) and on the day list of the doctor and secretary board, only where the API says `canReschedule`. It opens a box under the row (`components/move-appointment.tsx`, shared): the doctor's free times 7 days at a time, without the appointment's own time; choosing one asks to confirm ("Demander ce déplacement" for a patient, "Déplacer le rendez-vous" for the clinic), or "Choisir une autre heure"; "Fermer" closes it.

- A patient moving a confirmed appointment reads first: "Votre rendez-vous reste prévu tant que le cabinet n’a pas accepté la nouvelle heure."
- Notes on the rows: "Demande de déplacement. Votre rendez-vous du … reste prévu jusqu’à la réponse." and "Déplacement demandé au …" (patient); "Demande de déplacement du rendez-vous du … Si vous la confirmez, l’ancienne heure est libérée." on the request and "Le patient demande à le déplacer au …" on the day list (clinic).
- States: loading the times, no free time on these 7 days, times not loaded ("Réessayer"), sending ("Envoi…"), done (green message, focus on the list title), time just taken (the times reload), other 409, session expired, service down. The keyboard goes to the box title when it opens, to the chosen time's confirmation, and back to "Déplacer" when it closes.

## Secretary and notifications

| Screen | Path | States |
|---|---|---|
| Front desk (secretary) | `/secretary` | Loading, no doctor yet, one doctor, several doctors (list to choose from), then the same states as the doctor dashboard |
| My secretaries (doctor) | `/doctor/secretaries` | Loading, empty, added, removed, unknown email, service down (with retry) |
| Notifications | `/notifications` | Loading, empty, unread, all read, service down (with retry) |

The front desk and the doctor dashboard are the same component (`appointments-board.tsx`). Only the buttons differ, and the API decides which ones each person gets.

## Admin

`/admin` (admins only, French, the look of `doctor-theme.ts`), linked as "Administration" in the header and on `/account`. Four sections:

- **Médecins**: three tabs (à vérifier, vérifiés, refusés). Each doctor shows specialty, city, email, licence number and sign-up date, with "Vérifier" and "Refuser" (or "Retirer la vérification"). Refusing asks first. The doctor leaves the list once decided.
- **Utilisateurs**: search by name or email, a role filter, 20 per page with "Précédent" / "Suivant". "Suspendre" (asks first) or "Réactiver"; no button on your own account.
- **Créer un compte secrétaire**: name, email and a starting password; the success message says what to give the secretary.
- **Spécialités et villes**: two add forms.

States: loading, empty ("Aucun médecin n’attend de vérification.", "Aucun utilisateur ne correspond."), load failed (with "Réessayer"), success (`role="status"`, always on the page so it's announced) and error (`role="alert"`, the API's French message for 403 and 409). Each list is a new component for each tab, search or page, so an old list is never shown with the new buttons.

**`/admin/insights` "Statistiques"**, linked from `/admin`. Two parts, loaded separately, so one can fail without the other:

- **Chiffres**: figures, one bar per day (a label appears over a bar; the same numbers are in a table under it, for the keyboard and screen readers), and the most requested specialties. States: loading, no appointment in the period, load failed.
- **Historique**: sentences in French ("Dr … a ouvert un dossier médical"), filters and pages; the focus goes to the result. A new action needs its sentence in `history.tsx`; without one, its code is shown. States: loading, nothing found, end before the start, load failed.

## Emergency page

`/urgence` (one state: no data is loaded). Three large buttons in the warm colour, each a `tel:` link with the number, the service and what it is for, read as one sentence by screen readers ("190 Appeler le SAMU Urgence médicale, ambulance"). Then "Quand appeler le 190" and "CareLink ne remplace pas les urgences". Linked from the footer and from "Accès rapide" on `/patient`. Checked on 2026-12-20 in headless Chrome with axe and the keyboard at 1280, 390 and 320 px: no problems, no sideways scrolling, the three links come right after the header.

## Medicines

Each medicine in a list has a small drawing of its form (`components/medicine-specimen.tsx`). Our brands are invented, so it shows a form, never a real product. These drawings replaced the Wikimedia photos.

| Screen | Path | States |
|---|---|---|
| Search | `/medicines` | Loading, results, nothing found, service down (with retry) |
| One medicine | `/medicines/[id]` | With other brands, without other brands, not found, service down (with retry) |

The stock is shown with a text and an icon, never with a colour alone.

## Pharmacies

| Screen | Path | States |
|---|---|---|
| Search | `/pharmacies` | Loading, results, nothing found, page past the last, service down (with retry). Filters in the URL |
| One pharmacy | `/pharmacies/[id]` | With or without hours, with or without duties, not found |
| Where to find a medicine | `/medicines/[id]`, "Où le trouver" | Pharmacies, none (link to the open ones), service down |
| Pharmacist | `/pharmacy` | Loading, no pharmacy yet, one or several pharmacies (a menu), service down (with retry) |
| Admin | `/admin/pharmacies` | Form with success and error messages, list of pharmacies, add a pharmacist to one |

"Ouverte", "Fermée" and "De garde" are a text and an icon, never a colour alone. On `/pharmacy`, each change is said out loud (`role="status"`), the stock buttons are in a group named after the medicine and use `aria-pressed`, repeated buttons ("Retirer", "Supprimer", "Ajouter une plage") carry the medicine, the time or the day for screen readers, and the keyboard goes to the new row or field after adding and back to a sensible place after removing. Errors get the focus. Checked with axe at 1280, 390 and 320 px: no problems and no sideways scrolling.

## Stock alerts

| Screen | Path | States |
|---|---|---|
| Ask | `/medicines/[id]`, "Où le trouver", when no pharmacy has it | Visitor ("Se connecter pour être prévenu", back to the page after login), patient not waiting ("Me prévenir quand il revient"), waiting ("Nous vous préviendrons dès qu’une pharmacie en a." and "Ne plus me prévenir"), busy, error (409 or service down, with the reason). Other roles: nothing |
| Waiting alerts | `/patient/treatments`, "Médicaments attendus" | Hidden when there is none or the list can't be loaded (the treatments still show), list with "Ne plus me prévenir", error when stopping one |
| Notice | `/notifications` | "Voir où le trouver" opens the medicine's page |

The message is said out loud (`role="status"`) and the keyboard stays on the button, whose text changes. Checked on 2026-12-20 in headless Chrome as visitor, Sami and the pharmacist, the whole demo path, with axe at 1280, 390 and 320 px: no problems and no sideways scrolling.

## Treatments

| Screen | Path | States |
|---|---|---|
| My treatments | `/patient/treatments` | Loading, nothing yet, today's doses, running out, finished, service down (with retry), list out of date |

- The page says at the top that CareLink never chooses or changes a dose.
- "Pris" and "Oublié" are toggle buttons (`aria-pressed`), named with the medicine and the time. A dose later in the day says "À venir".
- Typing a name suggests medicines from CareLink's list; choosing one links its stock. Any other name can be written as on the prescription.
- After adding, the green message gets the focus; after a stop, the list title. Adding or removing a time moves the focus to the next time field.
- "Arrêter" asks first, and reminds the patient to do it only on the doctor's advice.

## Prescription scan

| Screen | Path | States |
|---|---|---|
| Scan | `/medicines/scan` | Logged out, photo, reading, nothing read, file that doesn't open, AI not available, list to check, results with found and unknown medicines |

The photo stays next to the list, so that the two are easy to compare. At each step the keyboard and the screen reader go to the new title.

## Waiting room

| Screen | Path | States |
|---|---|---|
| Patient | `/patient/waiting-room` | Loading, not in any waiting room (link to "Mes rendez-vous"), waiting (position, people ahead, consultation running, estimate), your turn, update failed (old data kept, with "Réessayer"), service down |

The place is a big number with words ("1er", "Vous êtes le prochain"); the estimate is in its own box and says it is an estimate and how it is calculated. One hidden `role="status"` sentence sums up the place, so screen readers read it again only when it changes. The page reloads every 30 seconds. "Mes rendez-vous" links to it for an appointment where the patient has arrived. Checked with axe at 1280, 390 and 320 px.

Look (2026-12-20): the place is the largest thing on the page, with the estimated wait beside it. A line shows the doctor, the people before, "Vous" and the number of people after; with more than three before, the first ones become "+9". It is only a drawing: the same facts are in words below it, and other patients are never named. The warm colour appears only for the next patient and for "C'est votre tour". Checked with axe in six situations, at 1280 and 390 px, and at 320 px for the fullest ones, with a stand-in for the API.

## Notifications: links

On `/notifications`, a patient's notices have a link to act on them: "Mes rendez-vous" (reminders), "Déplacer mon rendez-vous" (a time came free), "Voir la salle d’attente" (next, your turn), "Mes traitements" (treatment notices), "Voir où le trouver" (a medicine is back). Checked with axe at 1280, 390 and 320 px.

The notices are grouped by day, with an icon and a label per kind, and "Toutes" or "Non lues" to filter them.

## Documents

| Screen | Path | States |
|---|---|---|
| Patient | `/patient/documents` | Loading, no documents, list (filter by category), adding (errors get the focus), sharing and withdrawing, AI reading (not available, to check, checked), service down |
| Doctor | `/doctor/documents` ("Documents partagés" in the doctors' menu) | Loading, nothing shared, list with "Ouvrir" and the AI text in a closed `<details>` with its status |

Repeated buttons ("Ouvrir", "Supprimer", "Retirer le partage", "Lire le texte avec l’IA") carry the document's name for screen readers; changes are said out loud. Checked with axe at 1280, 390 and 320 px.

## Clinics and hospitals

| Screen | Path | States |
|---|---|---|
| Anyone | `/clinics` ("Cliniques" in the header), `/clinics/[id]` | Loading, no match, list, pages, service down; unknown clinic, no department yet, department without a doctor |
| Clinic | `/clinic` ("Ma clinique") | No clinic, totals of the week, doctors and waiting invitations, search and invite, departments, public page; success and refusal said out loud at the top, in sight |
| Doctor | `/doctor/clinic` ("Ma clinique" in "Réglages") | No clinic, no invitation, what accepting means (the totals the clinic sees), accept, refuse or leave (asks first), already in a clinic |
| Admin | `/admin/clinics` | Creating a clinic or a hospital and its account, list |

After a removal the focus goes to the title of the list. Checked with axe at 1280, 390 and 320 px, with no sideways scrolling, also at 1024 px, where the header is the fullest.

## Laboratories

| Screen | Path | States |
|---|---|---|
| Anyone | `/labs` ("Laboratoires" in the header) | Loading, no match, list with analyses, pages, service down |
| Patient | "Laboratoires autorisés" on `/patient/documents` | Loading, none, list with "Retirer" (asks first; the focus goes to the title), search by name, nothing found, "Autoriser"; a result sent by a lab says "Envoyé par …" |
| Lab | `/lab` ("Mon laboratoire") | No lab, nobody allows it yet, sending (errors and success said out loud), sent list, analyses editor (bad price or delay named) |
| Admin | `/admin/labs` | Creating a lab and its account, list |

Checked with axe at 1280, 390 and 320 px, with no sideways scrolling.

## Health expenses

| Screen | Path | States |
|---|---|---|
| Patient | `/patient/expenses` ("Mes dépenses" in the header) | Loading, no expense this year, totals of the year, add (the first wrong field gets the focus), list with a filter, change in place (the focus goes to its title, then back), delete (asks first), service down |

The fields of the reimbursement follow its status: a refund asks for its date and amount. "Pour qui ?" only shows to someone who manages a child's profile. An expense marked "À envoyer" shows the CNAM deadline, 60 days after the care date; a passed deadline says that it expired. Checked with axe at 1280, 390 and 320 px, with no sideways scrolling.

## Doctor calendar

| Screen | Path | States |
|---|---|---|
| Week | `/doctor/calendar` ("Calendrier" in the doctors' menu) | Loading, service down, the 7 days (one column each on a wide screen, one under the other on a phone; today outlined and named), days off in yellow, "Écrire une note" / "Voir la note" once the patient has arrived |
| Days off | same page, under the week | Adding (errors get the focus back), a warning with the number of appointments already on those days, list with "Supprimer" (asks first) |
| Note | `/doctor/notes/[id]` | Loading, not found, the note with a follow-up day and "Suivi fait", saved or refused |
| Follow-ups | `/doctor/follow-ups` ("Suivis et patients") | Loading, nothing to do, follow-ups (late ones in red with the word "En retard"), patient list |

## Secretary's calendar (several doctors)

| Screen | Path | States |
|---|---|---|
| Week of the practice | `/secretary/calendar` ("Calendrier du cabinet" in the header) | Loading (also while another week loads: the old week is never shown under the new title; the week buttons stay usable), service down (with retry), no doctor yet, the 7 days (four columns on a wide screen, two on a tablet, one under the other on a phone; today outlined and named). In each day, one block per doctor: hours, "Congé" in yellow or "Pas de consultation", then the appointments (time, patient, status). "Médecins affichés" checkboxes when there are two doctors or more; all unticked says to tick one. A link back to "Accueil du cabinet", where the actions are |

Checked in headless Chrome as the demo secretary (two doctors): weeks before and after, hiding a doctor, axe with no violation, no sideways scrolling at 1280, 390 and 320 px.

Repeated links and buttons carry the patient's name or the dates for screen readers; changes are said out loud. Checked with axe at 1280, 390 and 320 px, no sideways scrolling.

## Medical record

**`/patient/record` "Mon dossier médical"** (patients), linked from the header ("Mon dossier") and `/account`. Same look as the doctor pages.

| Part | Content |
|---|---|
| Historique de santé | Filters (Tout, Maladies, Allergies, Vaccins, Consultations), then each entry: kind, date, title, facts ("En cours", "Réaction", "Gravité", "Dose", "À revoir le …"), details, who wrote it ("Saisi par vous", "Écrit par Dr …") and "Corrigé". "Corriger" and "Supprimer" only on what the patient wrote. "Ajouter une information" opens the form (type, then the fields of that type). Empty: "Le dossier est vide pour le moment." |
| Partage avec mes médecins | What sharing means (secretaries never see it), then each doctor the patient consults: "Voit votre dossier" or not, with "Partager" or "Retirer le partage" (asks first). No doctor yet: a link "Trouver un médecin" |

Since 2026-12-20 the history is a timeline, for patients and doctors: a title for each year, newest first, then its entries along a line, each with the icon of its kind. The kind is always written too, so nothing depends on the icon or its colour. Screen readers get one list per year, named by the year. Checked with axe at 1280, 768, 390 and 320 px as a patient, and at 1280, 390 and 320 px as a doctor.

**`/doctor/patients` "Dossiers partagés"** (doctors, in the doctor menu): the patients who shared their record, with "Ouvrir le dossier". The record opens on the same page, with "Retour à la liste" (one page, so the doctor menu stays on a static route). Above it, "Comptes rendus à rédiger": each completed consultation without a summary, with "Rédiger le compte rendu". The doctor can't change what the patient wrote.

States: loading, load failed ("Réessayer"), page out of date, saving ("Enregistrement…"), saved (green message, announced; focus on "Historique de santé"), removal asks first, errors from the API shown in the form or above the list (session expired, entry no longer there, not shared any more). The keyboard goes to a form's title when it opens and back to the timeline when it closes; dates can't be after today except "À revoir le".

## Family

**`/patient/family` "Ma famille"** (patients), linked from the header and `/account`. Same look as the doctor pages.

| Part | Content |
|---|---|
| Invitations à répondre | Only if there are some: who asks, what will be open, "Accepter" and "Refuser" |
| Les personnes que j'aide | Links to the open areas of each person; "Ajouter un enfant" opens the form; "Supprimer le profil" or "Ne plus aider" (asks first) |
| Qui peut m'aider | Each person with three checkboxes; "Enregistrer" appears when one changes; "Retirer" (asks first); "Inviter un proche" opens the form |

**"Pour qui ?"** on the appointments, waiting room, treatments and record pages, and in the booking box. It shows only to someone who can act for another person in that area. The choice is in the address (`?pour=`), so a reload keeps it, and a green line says "Vous agissez pour …". Changing the person starts the page from zero, so one person's data never stays under another's name. An address without permission shows a refusal, never the user's own data. What a caregiver can't do isn't shown.

States: loading, empty, service down ("Réessayer"), saved (green message, gets the focus), refused (red message, gets the focus). Repeated buttons carry the person's name for screen readers. Checked with axe at 1280, 390 and 320 px, no sideways scrolling.

## Account

All in French with the look of the doctor pages. `/login` has a link "Mot de passe oublié ?".

| Screen | Path | States |
|---|---|---|
| Forgotten password | `/forgot-password` | Form, sending, sent (the same sentence for every email), wrong address, too many calls, service down |
| New password | `/reset-password#token=…` | Form, too short, two different passwords, link that no longer works (with a link to ask again), saved |
| Demonstration messages | `/dev/outbox` | Loading, none, list with "Ouvrir le lien", not available |
| My account | `/account` | Photo (initials without one; saved, removed, not a photo, refused), my pages, log out, deletion |
| Deletion | same page | What goes and what stays, then the password; wrong password, refused with the reason, then `/account/deleted`. A professional account sees why it can't |

Doctors' photos show in the search and on their page, next to the name, so screen readers skip them. Messages get the focus or are announced. Checked with axe at 1280, 390 and 320 px, no sideways scrolling.
