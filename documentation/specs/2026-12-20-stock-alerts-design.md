# "Tell me when it's back" (stock alerts)

Youssef, 2026-12-20. From Oumayma's ideas in #29. **Status: agreed in #60 (Oumayma builds it, any pharmacy, that button text); built in `feature/stock-alerts`.**

## Why

A patient whose medicine is missing has to call or visit pharmacies again and again. CareLink already knows when a pharmacy has a medicine, so it can tell them.

## What the patient sees

1. On a medicine's page, when no pharmacy says it has it, "Où le trouver" shows a button: **"Me prévenir quand il revient"**.
2. After the press: "Nous vous préviendrons dès qu'une pharmacie en a." and a button "Ne plus me prévenir".
3. When a pharmacy puts it in stock, one notification: "Salbudemo 100 µg est de nouveau disponible : Pharmacie Centrale, Tunis. Appelez avant de vous déplacer." It has a link to the medicine's page.
4. The alert is then finished. To be told again, the patient presses the button again.

"Mes traitements" lists the alerts still waiting, each with "Ne plus me prévenir".

A visitor sees "Se connecter pour être prévenu", which comes back to the same page after the login. A user who isn't a patient doesn't see the button.

## Rules

| # | Rule |
|---|---|
| SA-1 | Only a patient asks, for themselves. One alert per medicine, 20 waiting alerts at most. Asking twice changes nothing. |
| SA-2 | An alert is refused (409) when a pharmacy already has the medicine: the page shows where instead. |
| SA-3 | "Back" means that a pharmacy saves it as available **or** low. It can be any pharmacy of CareLink; the notice gives its name and city. |
| SA-4 | One notice per alert, even when two pharmacies save at the same moment. |
| SA-5 | Nobody else sees who is waiting: not the pharmacist, not the admin. A medicine can reveal an illness. |
| SA-6 | The notice never advises a medicine, another brand or a dose. |
| SA-7 | Deleting the account deletes its alerts. |

The national status of a medicine ("Rupture") doesn't start a notice: only the demo data sets it, and a pharmacy's stock doesn't change it (PH-7).

## Data (one migration, only additions)

- Table `stock_alerts`: patient, medicine, date. Primary key (patient, medicine). An index on the medicine. Both links delete the alert with them.
- Notification type `stock_back`.
- `notifications.medicine_id`, optional, so the notice can open the right page. Emptied if the medicine is deleted.

## API

| Route | Who | Answer |
|---|---|---|
| `GET /stock-alerts` | Patient | Their waiting alerts, with each medicine |
| `PUT /stock-alerts/:medicineId` | Patient | 204, also when it exists already. 404 unknown medicine, 409 already in stock or 20 alerts |
| `DELETE /stock-alerts/:medicineId` | Patient | 204 |

A family member can't use these routes for someone else (no `@ActsFor`, so 400).

**Sending:** `setStock` in `pharmacies.service.ts` saves the stock and sends the notices in one transaction. When the new status is available or low, it deletes the alerts of this medicine with `DELETE ... RETURNING` and writes one notification for each row it gets back. Two pharmacies at the same moment can't both get the same row, which gives SA-4. There is no need to compare with the old status: an alert can only exist while nobody has the medicine.

**Known limit:** a patient who asks in the same instant as a pharmacy saves can keep a waiting alert. The next save by any pharmacy that has it sends the notice, and the page already shows where to find it.

## Files

- API: new module `stock-alerts`, `pharmacies.service.ts`, `notifications.service.ts` (sends `medicineId`), `account-deletion.service.ts`, the schema and the migration.
- Web: a small client component on `medicines/[id]/page.tsx`, the list on "Mes traitements", the link in `notification-list.tsx`.
- Docs 03, 06, 07, 09, 10, 11 and 13.

## Tests

End to end: ask, ask twice, cancel; refused when in stock, for an unknown medicine, at 20 alerts; only a patient; another patient's alerts are never shown or deleted; a notice for available and for low, none for out of stock; one notice only, also with two pharmacies at the same moment on real connections; account deletion. In the browser: visitor, patient and pharmacist, the keyboard, axe and the width at 1280, 390 and 320 px.

## Demo

1. Sami, who has asthma, opens his spray, Salbudemo 100 µg, and presses "Me prévenir quand il revient".
2. The pharmacist (`pharmacie@carelink.test`) sets it to available.
3. Sami's bell shows 1. The notice opens the medicine's page, which now shows the pharmacy.

Two changes in the demo data: Pharmacie de Nuit Bab Saadoun no longer has Salbudemo (today every medicine marked "Rupture" is in stock in at least one demo pharmacy, so the button would never show on them), and `npm run db:seed` deletes the demo patients' alerts and `stock_back` notices, so a rehearsal leaves nothing behind. It already makes the pharmacies' stock again.

## Not built

- Choosing a city or one pharmacy. With six demo pharmacies, "anywhere" is enough.
- Alerts for a child or a relative.
- Emails or SMS. CareLink sends none.
- Reserving the medicine. It is the next idea, only if this one is merged by the evening of 21 December.

## To agree

1. **Who builds it?** Medicines and pharmacies are Oumayma's part.
2. Is "any pharmacy in Tunisia" fine for the first version?
3. Is the name "Me prévenir quand il revient" clear?
