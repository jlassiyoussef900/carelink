# Health expenses (row 15, brief 6.6)

Youssef, 2026-12-19. Approved with the option to mark children's expenses.

## What

- `/patient/expenses`: the totals of a year (paid, reimbursed, left to pay, sent without an answer), a form, and the list with a filter by status. Change and delete.
- An expense: date, type, amount in dinars, optionally who was paid, the invoice (one of the patient's documents) and the child it was for.
- The reimbursement is followed by hand: to send, sent, reimbursed, refused, not concerned. It can be corrected at any time.

## Rules

- The amount is above zero, no date is in the future, the refund is at most the amount. Zod checks it, and so does the database.
- Only the patient sees their expenses. Only their own children and documents can be linked.
- Deleting an invoice keeps the expense. Deleting the account deletes the expenses. A child's profile with expenses can't be deleted, or its expenses would look like the parent's.

## Not built

What the CNAM should pay back, reading an invoice with AI, reminders, exports, and family members helping with expenses.
