# API specification

Base URL: `http://localhost:4000/api`. Bodies are JSON. Each person documents their own endpoints.

Errors look like this; `message` is a list of strings when the request is invalid:

```json
{ "statusCode": 404, "message": "Doctor not found", "error": "Not Found" }
```

## Doctor profiles

| Method and path | Who | Answer |
|---|---|---|
| `GET /specialties` | Anyone | `[{ id, name, nameAr }]` |
| `GET /cities` | Anyone | `[{ id, name, nameAr, governorate }]` |
| `GET /doctors/:id` | Anyone | Public profile of a verified doctor. 404 if pending, rejected or suspended |
| `GET /doctors/me` | Doctor | Own profile. 404 if not created yet |
| `PUT /doctors/me` | Doctor | Creates or replaces the own profile |

**Public profile:** `id`, `firstName`, `lastName`, `bio`, `clinicAddress`, `specialty`, `city`.
**Own profile:** the same, plus `licenseNumber` and `verificationStatus` (`pending`, `verified` or `rejected`).

**Body of `PUT /doctors/me`:**

| Field | Rule |
|---|---|
| `specialtyId`, `cityId` | Required, must exist |
| `licenseNumber` | Required, 3 to 50 characters, saved in capitals |
| `bio` | Optional, up to 1000 characters |
| `clinicAddress` | Optional, up to 200 characters |

It replaces the whole profile, so an optional field that is left out is cleared. Unknown fields are refused, which stops a doctor from sending `verificationStatus`.

| Error | When |
|---|---|
| 400 | Invalid body, or unknown specialty or city |
| 401 | Not logged in |
| 403 | Logged in, but not as a doctor |
| 409 | Licence number already used |

## Doctor search

`GET /doctors?q=&specialtyId=&cityId=&page=`. Anyone, no login.

| Parameter | Rule |
|---|---|
| `q` | Optional, at most 100 characters and 5 words. Each word must be in the first or last name (case ignored) |
| `specialtyId`, `cityId` | Optional whole numbers (digits only, up to 2147483647). An id that doesn't exist gives no results |
| `page` | Optional, from 1 to 1000 (default 1). 20 results per page |

An empty value (`?cityId=`) means "no filter". Unknown parameters are refused.

**Answer:** `{ items, total, page, pageSize }`. Each item has the public profile fields: `id`, `firstName`, `lastName`, `bio`, `clinicAddress`, `specialty`, `city`. Sorted by last name, then first name.

| Error | When |
|---|---|
| 400 | `page` or an id is not a whole number in range, more than 5 words, more than 100 characters, a NUL character in `q`, or an unknown parameter |
