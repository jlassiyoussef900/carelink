# UI / UX

The interface is in French. Each person documents their own screens here.

## Doctor profiles

| Screen | Path | States |
|---|---|---|
| Public doctor profile | `/doctors/[id]` | Loading, profile, not found or not verified, service down (with retry) |
| My profile (doctor) | `/doctor/profile` | Loading, first time, pending, verified, rejected, saved, refused by the API, not logged in, not a doctor, service down (with retry) |

The form tells the doctor, before they save, that changing the licence number or the specialty needs a new verification.
