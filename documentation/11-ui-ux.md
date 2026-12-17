# UI / UX

The interface is in French. Each person documents their own screens here.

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

A GET form with the filters in the address: name, specialty, and city grouped by governorate. Each result card opens the public profile. It works without JavaScript.

The page cleans the address before calling the API: bad ids or page numbers are dropped, and a name search longer than 5 words or 100 characters is shortened, so a hand-edited link never shows an error.

Known limit: after a search the form is redrawn with the new values, so the keyboard focus goes back to the top of the page, as with a classic form submit.

## Availability

| Screen | Path | States |
|---|---|---|
| My hours (doctor) | `/doctor/availability` | Loading, no profile yet, closed day, invalid hours, saved, service down (with retry). Sends visitors who aren't logged in to `/login` |
| Free slots | On `/doctors/[id]` | Loading, slots by day, no free slot, service down (with retry). Moves 7 days at a time |

## Doctor dashboard

| Screen | Path | States |
|---|---|---|
| My appointments (doctor) | `/doctor/dashboard` | Loading, no request, no appointment that day, step refused, page out of date, service down (with retry). Sends visitors who aren't logged in to `/login` |

The doctor pages share a menu: Rendez-vous, Mes horaires, Mon profil.
