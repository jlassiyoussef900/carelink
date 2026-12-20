# Four features for Tunisian needs (proposal)

Oumayma, 2026-12-20. **Status: to agree (both), nothing is built.** They come after `feature/stock-alerts` (#60), which stays first.

Why these four: the rest of the comparison with Tunisian health sites (SMS, a map, public hospitals, Arabic, a vaccine calendar, questions to a doctor, video follow-up) needs outside services or more time; it goes to "Future features" in the report. **Real medicine and pharmacy data waits until after the project**, as decided on 2026-12-19.

| | Feature | Proposed owner | Migration |
|---|---|---|---|
| A | WhatsApp alerts | Oumayma | yes, additions only |
| B | "Urgence" page | Oumayma | no |
| C | Blood donation | Oumayma | yes, additions only |
| D | CNAM deadline reminder in "Mes dépenses" | **Youssef chooses** (his feature) | no |

Order: stock alerts, B, A, C, then D. Whatever isn't merged by the evening of 22 December becomes a future feature.

## A. WhatsApp alerts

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

## B. "Urgence" page

**Why:** in an emergency, people search for the number. A heart attack or a stroke loses time at home.

**What:** `/urgence`, public, linked from the footer and the patient home: three buttons that call (`tel:`) **190** (SAMU), **198** (Protection civile), **197** (Police); a short list of warning signs (chest pain, sudden weakness of one side, speech trouble, heavy breathing difficulty) with « Appelez le 190 ou allez aux urgences les plus proches » ; and « CareLink ne remplace pas les urgences ».

**Rules:** no diagnosis, no medicine, no dose. No hospital list (we have none that is real). Every number checked by hand before the merge.

## C. Blood donation

**Why:** the CNTS lacks about 40,000 donations a year, and donations drop during Ramadan and the summer.

**What the patient sees** (`/patient/blood`, "Don de sang"):
- Their blood group (optional, only they see it) and the date of their last donation.
- « Prochain don possible à partir du … »: last donation + 3 months (the longest minimum interval), and a reminder (`blood_ready`) that day.
- The CNTS donor card's end date (it gives priority access to blood for one year), with a reminder a week before.
- Urgent calls in their governorate for their group, and a link to cnts.tn to book.

**Urgent calls:** the admin publishes one (`/admin/blood`: governorate, groups, message, end date). Patients who gave that group and that governorate get one `blood_call` notice. The admin sees only how many got it, never who.

**Rules:** blood group is health data: never shown to a doctor, a pharmacist, a lab or the admin. CareLink doesn't say who may give: « Le CNTS vérifie si vous pouvez donner ». Deleting the account deletes it.

**Data:** table `blood_donors` (patient, group, last donation, card end, governorate), table `blood_calls`, notification types `blood_ready` and `blood_call`. Demo: one call in Tunis for O+.

## D. CNAM deadline reminder (Youssef's feature)

**Why:** a claim sent late may not be refunded, and refunds already take months.

**What:** in "Mes dépenses", an expense « à envoyer » shows « À envoyer à la CNAM avant le … » (date of care + 60 days), and one notice 7 days before. A link to Khadamet and e-CNAM to follow the refund there, since CareLink has no CNAM link.

**To check:** the 60 days with the CNAM before the merge, and keep it in one constant.

## Tests

End to end for A, C and D: consent and withdrawal, nothing sent without consent, no health detail in the text, one message per notice even with two timers, the outbox without a token; next donation date, card reminder, a call reaching only the right group and governorate, nobody else seeing the group; the deadline and its notice. In the browser: every page at 1280, 390 and 320 px with axe and the keyboard.

## To agree

1. Are these four fine, in this order, after stock alerts?
2. D is in your feature: do you build it, or should I?
3. WA-2: is a message with no health detail fine for you?
