# Functional requirements

Each person documents their own features here.

## Doctor profiles

| # | Requirement |
|---|---|
| DP-1 | A doctor creates and edits their own profile: licence number, specialty, city, clinic address and presentation. |
| DP-2 | A new profile is `pending`. Patients can't see it until an admin verifies it. |
| DP-3 | Changing the licence number or the specialty cancels the approval: the profile is `pending` and hidden again. Other changes keep it. |
| DP-4 | A rejected doctor corrects the profile and saves it, which sends it back for review. |
| DP-5 | Two doctors can't use the same licence number. Upper and lower case count as the same. |
| DP-6 | Anyone can open a verified doctor's public profile without logging in. It never shows the licence number, email or phone. |
| DP-7 | The profile of a suspended account is hidden. |
| DP-8 | Anyone can list the specialties and cities, for forms and search filters. |

## Doctor search

| # | Requirement |
|---|---|
| DS-1 | Anyone can search doctors without logging in, by name, specialty and city, alone or combined. |
| DS-2 | Only verified doctors with an active account appear, the same rule as the public profile (DP-2, DP-7). |
| DS-3 | Every word typed must appear in the doctor's first or last name. Upper and lower case count as the same; `%` and `_` are ordinary characters. |
| DS-4 | Results are sorted by last name, or by the earliest free time, 20 per page, and show the public profile fields only (DP-6). |
| DS-5 | The filters are in the page address, so a search can be shared, bookmarked and reached with the back button. |
| DS-6 | A wrong value in the address (for example `page=abc`) is ignored instead of showing an error. A name search that is too long is shortened to 5 words and 100 characters. |
| DS-7 | Each result shows the doctor's next free time within 14 days, or that there is none. It is the same time as on the booking page. |
| DS-8 | The search filters by free time (today, within 3 or 7 days), language and consultation type (at the clinic, at home). |
| DS-9 | A doctor sets their languages and at least one consultation type in their profile, without a new verification. The type is information only: booking is the same for both, and a home visit is arranged with the clinic. |

## Availability

| # | Requirement |
|---|---|
| AV-1 | A doctor sets a usual week: one or more working periods per day, and the length of an appointment. |
| AV-2 | Periods on the same day can't overlap, and each must fit at least one appointment. |
| AV-3 | Anyone can see the free slots of a verified doctor, up to 31 days at a time. |
| AV-4 | A slot is free when it is in the future and touches no accepted appointment. A pending request doesn't take the slot. |
| AV-5 | Changing the week doesn't change or cancel appointments that are already booked. |
| AV-6 | Times are always shown in Tunis time, wherever the visitor is. |

## Appointment lifecycle

| # | Requirement |
|---|---|
| AL-1 | An appointment only follows the steps of the state machine (`08-design-patterns.md`). `completed`, `cancelled`, `no_show` and `rescheduled` are final. |
| AL-2 | The doctor or their secretary confirms or refuses a request and checks the patient in. Only the doctor starts and completes the consultation. |
| AL-3 | The patient can only cancel. Nobody can cancel a confirmed appointment once it has started. |
| AL-4 | Check-in is only possible on the day of the appointment, and "no show" only after its start time. |
| AL-5 | Only one request can be confirmed for the same time. |
| AL-6 | Only the doctor, the doctor's secretaries and the patient of an appointment can see or change it. |
| AL-7 | When an appointment is confirmed or cancelled, the other side gets a notification. For the clinic, that is the doctor and their secretaries. |

## Rescheduling

| # | Requirement |
|---|---|
| RS-1 | A patient moves their own request or confirmed appointment, before it starts, to a free time of the same doctor. A request is replaced at once. |
| RS-2 | **A confirmed appointment is kept until the move is accepted.** The patient's move is a new request; when the doctor or their secretary confirms it, the old time is given up in the same transaction. If the move is refused, withdrawn, or its time goes to someone else, the old appointment stays as it was and can be moved again. |
| RS-3 | The doctor or their secretary moves a confirmed appointment at once. The patient is told. |
| RS-4 | One waiting move per appointment. The new time can't overlap the patient's other appointments. |
| RS-5 | When the old appointment is cancelled, checked in or marked absent, its waiting move is closed. |
| RS-6 | The other side is notified: the clinic of a move request or its withdrawal, the patient of a move by the clinic, or of the answer to their request. |

## Booking

| # | Requirement |
|---|---|
| BK-1 | A logged-in patient requests an appointment on one of a doctor's free slots. The request is `pending` until the doctor confirms it. |
| BK-2 | Only a real free slot can be requested: on the doctor's schedule, in the future, and not taken by a confirmed appointment. |
| BK-3 | Several patients may request the same slot; the doctor confirms one (the database refuses a second confirmation). |
| BK-4 | A patient can't have two active appointments (pending, confirmed, checked in or in progress) at the same time, with any doctor, even with two requests at the same moment. |
| BK-5 | The doctor and their secretaries are notified of each new request. |
| BK-6 | A visitor who is not logged in sees the free times; choosing one leads to the login page and back to the doctor. |
| BK-7 | A doctor who is also a patient can't book with their own profile. |
| BK-8 | A time that is confirmed for someone else while a booking is being sent is refused, so no request stays open for a taken time. |

## Doctor dashboard

| # | Requirement |
|---|---|
| DD-1 | A doctor sees every request still to answer, earliest first, whatever its day. |
| DD-2 | A doctor sees the appointments of one day, today by default, and can move to other days. |
| DD-3 | Each appointment only offers the steps that are possible now (see "Appointment lifecycle"). |
| DD-4 | Refusing, cancelling and "absent" are final, so the doctor is asked to confirm first. |
| DD-5 | The page updates itself every minute. |
| DD-6 | Confirming a request cancels the other requests for that time with the same doctor, and tells those patients that the time went to someone else. The doctor sees this before confirming. |

## Patient dashboard

| # | Requirement |
|---|---|
| PD-1 | A logged-in patient sees their appointments that are still active and not ended (pending, confirmed, checked in, in progress), soonest first. |
| PD-2 | They also see a history of the others (ended, cancelled, absent, requests nobody answered), newest first, the last 20. |
| PD-3 | They can cancel an appointment when the state machine allows it (a request at any time, a confirmed appointment before it starts), after confirming the choice. |
| PD-4 | Nobody sees another patient's appointments. |

## Secretary

| # | Requirement |
|---|---|
| SE-1 | A doctor adds a secretary with the email of an existing secretary account, and can remove them at any time. |
| SE-2 | A secretary can work for several doctors, and a doctor can have several secretaries. |
| SE-3 | A secretary only sees the appointments of doctors who added them. Once removed, they see nothing more. |
| SE-4 | The waiting list shows the patients who arrived today and haven't been seen yet, in order of arrival. |
| SE-5 | Everyone can read their own notifications and mark them as read. |
| SE-6 | A secretary who is also a patient can't confirm or check in their own appointment. On it, they can only do what a patient can. |
| SE-7 | A secretary sees the week of every doctor who added them on one page (`/secretary/calendar`): each doctor's hours, days off and appointments, day by day, and can hide a doctor. |
| SE-8 | That page shows only the patient's name, the time and the status. A day off shows as "Congé" without the doctor's reason, and never a note, a follow-up or anything from the medical record (brief 5.3). Actions stay on the front desk. |

## Admin

| # | Requirement |
|---|---|
| AD-1 | An admin sees the doctors waiting for verification, oldest first, with their licence number, and verifies or refuses each one. The doctor gets a notification. A verification can be withdrawn later. |
| AD-2 | Only verified doctors with an active account appear in the search and can be booked. |
| AD-3 | An admin finds users by name or email and role, and suspends or reactivates them. A suspended user can't log in, and their open session stops at the next request. An admin can't suspend themselves. |
| AD-4 | An admin creates secretary accounts (nobody can sign up as one). |
| AD-5 | An admin adds specialties and cities. They can't be renamed or deleted, because doctors use them. |
| AD-6 | Every admin change is written to the audit log, in the same transaction as the change. |
| AD-7 | An admin sees totals at `/admin/insights`: active accounts by role (a child's profile has no login, so it isn't counted), doctors to verify, pharmacies, and, for the last 7, 30 or 90 days, the appointments by result and by day and the five most requested specialties. An appointment that was moved counts once. |
| AD-8 | An admin reads the history of sensitive actions (who did what, and when), filtered by type and by date. Nobody can change it from the site. **It never says which patient**, and a patient who acts is shown as "Un patient", also when they are a professional acting for themselves or a relative. |

## Emergency page

| ID | Requirement |
|---|---|
| EM-1 | `/urgence` is public and needs no API, so it works when the rest of CareLink is down. The footer of every page and the patient home link to it. |
| EM-2 | Three buttons call (`tel:`) 190 (SAMU), 198 (Protection civile) and 197 (Police). Each number was checked by hand before the merge. |
| EM-3 | A short list of warning signs (chest pain, sudden weakness of one side, speech trouble, heavy breathing difficulty) says to call 190 or go to the nearest emergency room. No diagnosis, no medicine, no dose, no hospital list. |
| EM-4 | The page says that CareLink doesn't replace the emergency services. |

## Medicines

| # | Requirement |
|---|---|
| ME-1 | Anyone can search a medicine by brand or molecule, with or without accents, without logging in. |
| ME-2 | Each medicine shows its stock: available, low or out of stock, and when it was updated. |
| ME-3 | A medicine shows the other brands with exactly the same molecule, dosage and form, those in stock first. |
| ME-4 | Next to the other brands, the page always says to ask the pharmacist before changing. CareLink never says to change a medicine or a dose. |
| ME-5 | Brands and stock are invented, and every medicine page says so. |

## Pharmacies

| ID | Requirement |
|---|---|
| PH-1 | Anyone can search pharmacies by city and name, without logging in, 20 per page. |
| PH-2 | Each pharmacy shows if it is open now and until when, and its duty ("garde") now or in the next 24 hours. "Ouvertes maintenant" and "De garde" filter the list. Times are Tunis time. |
| PH-3 | A pharmacy page shows the week's hours and the duties of the next 14 days. |
| PH-4 | A medicine page shows "Où le trouver": the pharmacies that say they have it (available or low), and links to the search with that medicine. |
| PH-5 | A pharmacist manages only the pharmacies they work in: stock (available, low, out of stock, or removed), the week's hours, and the duties (at most 90 days ahead, at most 24 hours each, never overlapping). Any other pharmacy answers 404. |
| PH-6 | Nobody signs up as a pharmacist. The admin creates the pharmacy with its first pharmacist account, and can add more pharmacists. Each creation writes an audit row. |
| PH-7 | A pharmacy's stock doesn't change the medicine's national status (ME-2). Pages say to call before going. Pharmacies, hours and stock are invented, and the pages say so. |

## Stock alerts ("Me prévenir quand il revient")

| ID | Requirement |
|---|---|
| SA-1 | Only a patient asks, for themselves, on a medicine page when no pharmacy says it has it. One alert per medicine, 20 waiting alerts at most. Asking twice changes nothing. A visitor sees "Se connecter pour être prévenu"; other roles see no button. |
| SA-2 | An alert is refused (409) when a pharmacy already has the medicine: the page shows where instead. |
| SA-3 | "Back" means that any pharmacy of CareLink saves it as available or low. The notice gives the pharmacy's name and city, says to call before going, and opens the medicine's page. The alert then ends. |
| SA-4 | One notice per alert, even when two pharmacies save at the same moment. |
| SA-5 | Nobody else sees who is waiting: not the pharmacist, not the admin. |
| SA-6 | The notice never advises a medicine, another brand or a dose. |
| SA-7 | Deleting the account deletes its alerts. "Mes traitements" lists the waiting alerts, each with "Ne plus me prévenir". |

The national status of a medicine ("Rupture") doesn't start a notice (PH-7).

## Treatments

| # | Requirement |
|---|---|
| TR-1 | A patient copies a treatment from the prescription: medicine, dose, 1 to 6 times a day, start, optional end, optional instructions. The medicine can be linked to CareLink's list, so its stock shows. |
| TR-2 | CareLink never chooses, suggests or changes a dose. The dose is the patient's text, and the page says so. |
| TR-3 | Only the patient sees and changes their treatments. For anyone else, a treatment doesn't exist (404). |
| TR-4 | Each dose of today can be marked taken or missed, from an hour before it, and up to a week later. Pressing the same choice again takes it back. |
| TR-5 | When the patient counts units, a taken dose comes off the count, and goes back on if changed. |
| TR-6 | When 5 days of medicine or fewer are left, and the treatment goes on longer, the page warns and one notification is sent. A refill allows a new notice later. |
| TR-7 | When the linked medicine is low or out of stock, the warning says so, and says whether the same molecule exists under another brand in stock, asking the patient to see their pharmacist. |
| TR-8 | Within 30 minutes after a dose nobody marked, the patient gets one "time to take" notification. Nothing for stopped, finished or not yet started treatments. |
| TR-9 | A patient can stop a treatment; it then goes to "finished", with the ones past their end date. |

## Prescription scan

| # | Requirement |
|---|---|
| PS-1 | A logged-in user takes or chooses a photo of a prescription, and an AI copies the names and dosages. |
| PS-2 | The user always checks the list against the paper and can correct, add or remove a medicine. One that was hard to read must be ticked before going on. |
| PS-3 | Only the exact name and dosage are matched. If there is none, the page says so and suggests nothing close. |
| PS-4 | CareLink saves neither the photo nor the list. The page says that the photo goes to Anthropic, and asks for a made-up prescription. |
| PS-5 | The AI never gives advice, a dose or a diagnosis. |

## Waiting room

| ID | Requirement |
|---|---|
| WR-1 | A checked-in patient sees, at `/patient/waiting-room`, their place in the doctor's waiting room today: position, how many patients are ahead, how many wait in all, and whether a consultation is running. The order is the waiting list of the doctor and the secretary: first arrived first. |
| WR-2 | The page shows an estimated wait, always called an estimate, with how it was calculated: the average length of today's consultations once there are two, otherwise the booked length of the appointments (20 minutes if nothing is known). What is left of the running consultation counts (at least 5 minutes), then one consultation per patient ahead, rounded up to 5 minutes. |
| WR-3 | The first patient waiting gets one notice "Vous êtes le prochain patient du Dr …" (once per appointment), and a patient gets "C’est votre tour" when the doctor starts the consultation. |
| WR-4 | Other patients are counted, never named. The page reloads every 30 seconds, and a change of place is read out by screen readers. |
| WR-5 | The lifecycle records when a consultation starts and ends (`started_at`, `completed_at`); the database refuses an end before the start. |

## Reminders and freed times

| ID | Requirement |
|---|---|
| RM-1 | A patient gets a reminder of each confirmed appointment the day before (within 24 hours) and one on the day (within 2 hours), each once. An appointment confirmed less than 2 hours ahead gets only the one of the day. |
| RM-2 | The reminder of the day before asks the patient to cancel if they can't come, to free the time. |
| RM-3 | When a confirmed time comes free more than an hour ahead (cancelled, or the appointment moved), the doctor's patients booked later within 14 days (pending or confirmed, at most 10) get one notice each, about their soonest appointment, and can move it. Nobody is told who cancelled. Nothing is sent if the time is already taken again. |
| RM-4 | On `/notifications`, a patient's notices link to where they can act: their appointments, the waiting room or their treatments. |

## Documents

| ID | Requirement |
|---|---|
| DO-1 | A patient keeps their medical documents at `/patient/documents`: a PDF or a photo (JPEG, PNG, WebP; 5 MB at most, checked from the file's first bytes, not its name), with a name, a category (prescription, lab result, imaging, report, vaccination, other) and an optional date that is not in the future. At most 50 documents per patient. |
| DO-2 | The patient can open, rename, recategorise and delete each document, and filter the list by category. |
| DO-3 | The patient can share one document with a doctor they have had an appointment with (not cancelled or moved), and withdraw the share; the doctor loses access at once. |
| DO-4 | A doctor sees the documents shared with them at `/doctor/documents` and can open them. Every opening by a doctor writes an audit row. |
| DO-5 | On request, the AI reads the text of a document (PDF or photo). It only copies: no summary, no advice, no diagnosis. The text is shown as "Lu par l’IA : à vérifier" until the patient checks or corrects it, and the doctor sees whether it was checked; the file always comes first. |

## Laboratories

| ID | Requirement |
|---|---|
| LB-1 | Anyone finds a laboratory at `/labs`, by city and name, with its analyses (price in dinars and delay, both optional). |
| LB-2 | The admin creates a laboratory and its first account (role `lab`) at `/admin/labs`. Nobody signs up as a lab. |
| LB-3 | A patient allows a laboratory to send them results, and withdraws it, under "Laboratoires autorisés" on `/patient/documents`. The lab then sees only their name and date of birth. |
| LB-4 | The lab keeps its list of analyses and sends a result (PDF or photo, 5 MB, with a name and an optional date) to a patient who allows it, at `/lab`. It lands in the patient's documents as a lab result, marked "Envoyé par …", and the patient is notified. |
| LB-5 | The lab never opens a result again: the file is the patient's, and its category stays "lab result" (400 otherwise). Sending to someone who doesn't allow it, or a lab that isn't theirs, is 404. Every allow, withdraw and sent result writes an audit row. |

## Clinics and hospitals

| ID | Requirement |
|---|---|
| CL-1 | Anyone finds a clinic or a hospital at `/clinics`, by city and name, and opens its page: departments with their services, and the doctors of each. Booking stays on the doctor's page. |
| CL-2 | The admin creates a clinic and its first account (role `clinic`) at `/admin/clinics`. Nobody signs up as a clinic. |
| CL-3 | At `/clinic`, the clinic edits its address, phone and presentation, and its departments (40 at most, no two with the same name). The name and the kind stay the admin's. |
| CL-4 | The clinic invites a verified doctor with an active account. The doctor accepts or refuses at `/doctor/clinic`, and can leave at any time. The clinic can withdraw an invitation or remove a doctor. Each side is told, except of a withdrawn invitation. |
| CL-5 | A doctor belongs to one clinic at a time; the second acceptance is 409, also at the same moment. |
| CL-6 | The public page shows only doctors who accepted and are verified and active now. The doctor's page names their clinic. |
| CL-7 | The clinic sees totals of the current week per department (confirmed, completed, cancelled, missed), only for appointments that start after the doctor joined. Never a patient, a time or a doctor's name. The invitation says that a doctor alone in a department shows their own totals. |
| CL-8 | Another clinic's account gets 404. Joining changes nothing in the doctor's hours, secretaries, appointments or shared records. Every change writes an audit row. |

## Health expenses

| ID | Requirement |
|---|---|
| EX-1 | At `/patient/expenses` ("Mes dépenses") a patient notes what they paid: date, type, amount in dinars and, optionally, who was paid and the invoice from "Mes documents". They can change or delete it. |
| EX-2 | A parent can mark an expense as being for a child whose profile they manage. It stays in the parent's list, because the parent paid. A child's profile with expenses can't be deleted. |
| EX-3 | The patient follows the reimbursement by hand: to send, sent, reimbursed, refused or not concerned, with the dates and the amount received. The amount received is never more than the amount paid. |
| EX-4 | For each year: paid, reimbursed, left to pay, and the expenses sent without an answer. |
| EX-5 | Only the patient sees their expenses: not doctors, not the admin, not family members. The page says that CareLink isn't linked to the CNAM and sends nothing. |
| EX-6 | Deleting an invoice keeps the expense. Deleting the account deletes the expenses. |

## Doctor calendar

| ID | Requirement |
|---|---|
| CA-1 | A doctor sees their week at `/doctor/calendar`, from Monday: each day's hours, days off, and appointments (time, patient's name, status). Cancelled and moved appointments don't show. Previous, this and next week. |
| CA-2 | A doctor adds a period off (first and last day, an optional reason of 120 characters at most), from today on and for one year at most. Two periods off can't overlap. Patients can no longer book a free time on those days; appointments already there stay, and the doctor is told how many so they can move them. |
| CA-3 | Once the patient has arrived (checked in, in consultation, completed or absent), the doctor can write a private note on the appointment (4000 characters at most), with an optional follow-up day that is not before the consultation, and mark the follow-up done. Only that doctor reads the note: not the patient, not the secretaries, not another doctor. It is not part of the patient's record. |
| CA-4 | `/doctor/follow-ups` lists the follow-ups not done yet, soonest first (late ones marked), and the doctor's patients with the minimum information: name, number of consultations, the last one and the next appointment. |

## Medical record

| # | Requirement |
|---|---|
| MR-1 | A patient keeps their conditions, allergies and vaccinations, with dates, on one timeline, newest first, and can show one kind at a time. |
| MR-2 | Each entry shows who wrote it: the patient, or the doctor by name. |
| MR-3 | Nothing is overwritten. A correction replaces an entry and keeps the old version; a removal hides it but keeps it. Only the author corrects or removes an entry. |
| MR-4 | A doctor sees a record only after the patient shares it with them. The patient shares only with a doctor they consult (a request still waiting for an answer is enough, so the doctor can prepare), and can withdraw at any time. Secretaries and admins never see records. |
| MR-5 | A doctor with a share adds entries, and writes one consultation summary per completed appointment with that patient (diagnosis, advice, and a follow-up date that is not before the consultation). The patient reads it in their record. |
| MR-6 | Every read of a record by a doctor, every change and every share or withdrawal is written to the audit log, in the same transaction. |

## Family

| ID | Requirement |
|---|---|
| FA-1 | At `/patient/family`, a patient creates the profile of a child under 18, who has no account and can't log in. The parent confirms being the legal guardian, and can then do everything the child could do as a patient. |
| FA-2 | A child's profile can be deleted only while it has no appointment, treatment or medical record entry. |
| FA-3 | A patient invites an adult who has a patient account, and opens one or more of three areas: appointments, treatments, medical record. All are closed at first. Nothing opens before the person accepts. |
| FA-4 | With the area open, that person (the caregiver) can: see, book, move and cancel appointments and follow the waiting room; see treatments and mark doses; read the record. Only a guardian adds, refills or stops a treatment, writes in the record, or shares it. |
| FA-5 | The patient changes or removes an access at any time, and the caregiver can leave. It applies from the next request. |
| FA-6 | On the patient pages and in the booking box, "Pour qui ?" chooses the person. The page always says who it is for. |
| FA-7 | A child's notifications appear in the guardian's list, with the child's name. An adult's stay their own. |
| FA-8 | Creating or deleting a child, every change of an access, and each time a family member opens a record are written to the audit log, under the name of the person who did it. |

## Account

| ID | Requirement |
|---|---|
| AC-1 | Someone who forgot their password asks for a link with their email. The answer is the same whether the account exists or not. |
| AC-2 | The link works once, for 30 minutes. Choosing a new password logs the account out everywhere. |
| AC-3 | No real email is sent: the last messages show on a development page, only on the computer where the API runs, never in production. |
| AC-4 | Any user adds, changes or removes a photo (JPEG, PNG or WebP; the page turns it into a small JPEG). What a phone writes in it, such as the place, is never kept. A verified doctor's photo is public, in the search and on their page. Any other photo is seen only by its owner. |
| AC-5 | A patient deletes their account with their password. Name, email, phone, photo, date of birth and city are erased; documents, treatments, notifications and what the patient wrote in their record are deleted; coming appointments are cancelled and the clinic is told; every share and family access is closed. |
| AC-6 | Past appointments and what doctors wrote stay, under "Compte supprimé". |
| AC-7 | Deleting is refused for a professional account (the administration closes it), while the person manages a child's profile, and on the day they are registered at the clinic. |
