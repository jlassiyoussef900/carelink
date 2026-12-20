# Four features for Tunisian needs

Oumayma, 2026-12-20. **Status: agreed with Youssef in #62 (2026-12-20).** B is built now, D only if there is time, A and C are future features. Everything comes after `feature/stock-alerts` (#60), which stays first.

Why these four: the rest of the comparison with Tunisian health sites (SMS, a map, public hospitals, Arabic, a vaccine calendar, questions to a doctor, video follow-up) needs outside services or more time; it goes to "Future features" in the report. **Real medicine and pharmacy data waits until after the project**, as decided on 2026-12-19.

| | Feature | Decision | Owner | Migration |
|---|---|---|---|---|
| B | "Urgence" page | **Built**, after the stock alerts | Oumayma | no |
| D | CNAM deadline in "Mes dépenses" | **Only if there is time**: the date on the page, without the notice | Youssef | no |
| A | WhatsApp alerts | **Future feature** | | (would need one) |
| C | Blood donation | **Future feature** | | (would need one) |

Order for Oumayma: stock alerts (by the evening of 21 December), B, the AI test with a real key, then her report sections. Whatever isn't merged by the evening of 22 December becomes a future feature.

Why A and C wait (Youssef, #62): A needs a Meta account, a token and an approved template, and it would put real phone numbers in our shared database, which is for fake data only. C is too big for the time left: new tables, patient and admin pages, and more health data to protect. Both go to "Future features" in the report, with the text below.

## A. WhatsApp alerts (future feature)

Kept as the design of the future feature, for the report. Rule WA-2 (no health detail in a message) is agreed.

**Why:** most Tunisians use WhatsApp more than email, and a patient who doesn't open CareLink misses a reminder or "your medicine is back".

**What the patient sees:** on `/account`, "Recevoir les alertes sur WhatsApp": a phone number (+216 and 8 digits), a box to tick ("J'accepte de recevoir ces alertes CareLink sur WhatsApp"), and "Ne plus recevoir". Nothing is sent without that box.

**Which notifications:** `appointment_confirmed`, `appointment_cancelled`, `appointment_reminder`, `queue_turn`, `stock_back` (from #60), `lab_result`. Not the dose reminders: too many messages.

**Rules**

| # | Rule |
|---|---|
| WA-1 | Only with the patient's own consent, stored with its date; withdrawn in one click. |
| WA-2 | **No health detail in the message.** No medicine, doctor, specialty, result or child's name: WhatsApp isn't ours. Only the kind of notice and a link, e.g. « CareLink : un médicament que vous attendez est de nouveau disponible. Ouvrez CareLink : http://localhost:3000/notifications ». |
| WA-3 | One WhatsApp per notification, at most. A failure is retried 3 times, then given up; the notice in CareLink stays. |
| WA-4 | A child's notices go to the guardian's number, like the bell today. |
| WA-5 | Without a token in `.env.local`, messages go to `/dev/outbox` (like the password e-mails). The token is never in git or in chat. |

**How it is sent:** a timer every minute (like the reminders) takes the notifications of those types that have no `whatsapp_sent_at` yet, for patients who agreed, and sends them through Meta's WhatsApp Cloud API (one approved template with one text parameter). So no existing `notification.create` has to change.

**Data:** `users.whatsapp_phone`, `users.whatsapp_opt_in_at`; `notifications.whatsapp_sent_at`, `notifications.whatsapp_tries`.

**Demo limit:** Meta's free test number sends to at most 5 numbers that we add by hand (ours and the professor's). Enough for the demo, not for real users; real use needs a verified business number.

**Setup (Oumayma, later):** a Meta developer app, the test number, the template, a permanent token, then `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_ID` in `.env.local`.

## B. "Urgence" page (built now)

**Why:** in an emergency, people search for the number. A heart attack or a stroke loses time at home.

**What:** `/urgence`, public, linked from the footer and the patient home: three buttons that call (`tel:`) **190** (SAMU), **198** (Protection civile), **197** (Police); a short list of warning signs (chest pain, sudden weakness of one side, speech trouble, heavy breathing difficulty) with « Appelez le 190 ou allez aux urgences les plus proches » ; and « CareLink ne remplace pas les urgences ».

**Rules:** no diagnosis, no medicine, no dose. No hospital list (we have none that is real). **Every number checked by hand before the merge**, and the source written in the PR.

## C. Blood donation (future feature)

Kept as the design of the future feature, for the report.

**Why:** the CNTS lacks about 40,000 donations a year, and donations drop during Ramadan and the summer.

**What the patient sees** (`/patient/blood`, "Don de sang"):
- Their blood group (optional, only they see it) and the date of their last donation.
- « Prochain don possible à partir du … »: last donation + 3 months (the longest minimum interval), and a reminder (`blood_ready`) that day.
- The CNTS donor card's end date (it gives priority access to blood for one year), with a reminder a week before.
- Urgent calls in their governorate for their group, and a link to cnts.tn to book.

**Urgent calls:** the admin publishes one (`/admin/blood`: governorate, groups, message, end date). Patients who gave that group and that governorate get one `blood_call` notice. The admin sees only how many got it, never who.

**Rules:** blood group is health data: never shown to a doctor, a pharmacist, a lab or the admin. CareLink doesn't say who may give: « Le CNTS vérifie si vous pouvez donner ». Deleting the account deletes it.

**Data:** table `blood_donors` (patient, group, last donation, card end, governorate), table `blood_calls`, notification types `blood_ready` and `blood_call`. Demo: one call in Tunis for O+.

## D. CNAM deadline (Youssef, only if there is time)

**Why:** a claim sent late may not be refunded, and refunds already take months.

**What:** in "Mes dépenses", an expense « à envoyer » shows « À envoyer à la CNAM avant le … » (date of care + 60 days). A link to Khadamet and e-CNAM to follow the refund there, since CareLink has no CNAM link. **No notice** 7 days before: it would need a migration (a new notification type); it stays a future feature.

**To check:** the 60 days with the CNAM before the merge, and keep it in one constant.

## Tests

B: in the browser, the page at 1280, 390 and 320 px with axe and the keyboard, and each `tel:` link. D, if built: the date shown for an expense « à envoyer », and nothing for the others. A and C: the tests in their text above, when they are built.

## Agreed (Youssef, #62, 2026-12-20)

1. Not all four: B now, D if there is time, A and C in "Future features" of the report.
2. Youssef builds D.
3. Yes, a message with no health detail is the right rule; it stays in the text of the future feature A.
