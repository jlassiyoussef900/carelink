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
| DS-4 | Results are sorted by last name, 20 per page, and show the public profile fields only (DP-6). |
| DS-5 | The filters are in the page address, so a search can be shared, bookmarked and reached with the back button. |
| DS-6 | A wrong value in the address (for example `page=abc`) is ignored instead of showing an error. A name search that is too long is shortened to 5 words and 100 characters. |
