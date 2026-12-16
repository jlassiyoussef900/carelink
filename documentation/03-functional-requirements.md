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
