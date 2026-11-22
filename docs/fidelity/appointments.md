# Appointments: fidelity (architecture §2.12)

Captured 22 Nov 2026 in Chrome against `npm run dev:sample`, 1280 × 691
(the screen's usable height that day; see `patient-notes.md`), with the
owner's logo. Stitch frames are downscaled from 2× (Appointments
1280 × 1102, the others 1280 × 1024) and cropped to the top 691px. Stitch
screens fetched fresh before building: **Appointments** (`22903202…`, not the
hidden `97f5a972`), **Appointments - Past** (`9ba14ed8…`), **Appointments -
Empty State** (`ddde27b7…`) and **Appointments - Error State** (`13c7dfdd…`).
No loading screen is used (the hidden `ed48aedc` is ignored).

| Image | Stitch screen | Built URL |
|---|---|---|
| `appointments.png` | Appointments (detail panel open) | `/appointments?appointment=a-4` (A2-style video call) |
| `appointments-past.png` | Appointments - Past | `/appointments?view=past` (A3; 4 rows incl. "Status unknown") |
| `appointments-empty.png` | Appointments - Empty State | `/appointments?sample=empty` |
| `appointments-error.png` | Appointments - Error State | `/appointments?sample=error` |
| `appointments-calendar-error.png` | – (A6) | `/appointments?sample=calendar-error` |
| `appointments-live-update.png` | – (FR_DAP_04) | `/appointments?fire=appointment` |
| `appointments-1024.png` | – (layout check) | `/appointments` in a 1024px frame |

## Differences and reasons

### Every state

| # | Difference | Reason |
|---|---|---|
| 1 | Owner's logo; lucide icons; sample doctor "Dr. Aria / Wound care" with initials | Patients #2–3; Notes #1 (logo) |
| 2 | No "Synced with Google Calendar · Updated 2 min ago" and no Search / Filter | §10; §11 "Synced…" and "search and Filter" rows |
| 3 | Upcoming / Past is the `Tabs` segmented control across the width (Stitch: a compact pill group in a white bar, with search on the right) | `Tabs` `segmented` (§4 component map); the bar's other contents (search, filter) aren't built |
| 4 | Sample names, dates and times (8 rows + 1 calendar event, from today) | Sample data A1–A6, relative to the clock (§2.2); neutral demo names |

### Upcoming and the detail panel (`appointments.png`)

| # | Difference | Reason |
|---|---|---|
| 5 | Status "Confirmed" (Stitch "Booked") | §10; §11 "Booked chip" row |
| 6 | Calendar-only row: type "Calendar event" (Stitch "Staff Meeting") with "Added in Google Calendar" | The event has no appointment type; one label set (§11 last row); FR_DAP_02 |
| 7 | Day group rows without a calendar icon | `DataTable` group header rows are text (§4) |
| 8 | No pagination bar; "Showing 6 upcoming appointments" under the table | Every appointment in the 90-day calendar window fits one page (Stitch shows one disabled page) |
| 9 | Panel title "Appointment details" without the icon and without "Last updated 20 Oct, 9:15 AM" | Sentence case as every panel title; the table has no last-updated time to show (missing text hides, CLAUDE.md) |
| 10 | Patient card without the phone for this patient | Phone from data; Farid Hassan has none in the sample (missing hides) |
| 11 | Schedule & status rows: label above value (Stitch: label left, value right) | `ListRow` (mirrors the app's ListRow, §4) |
| 12 | "Type" / "Video call" (Stitch "Consultation Type" / "Video Call") and "Video call link" (Stitch "Teleconsultation Link") | §11 "Video call vs Teleconsultation" row: one label set |
| 13 | No "Synced with Google Calendar" card and no "Clinical Context & Notes" | §10; §11 "panel shows Clinical Context & Notes" and "panel Synced card" rows |
| 14 | Copy button is an icon button with the label "Copy link" for screen readers | `Button` icon-only, 40px target (`touch`) |

### Past (`appointments-past.png`)

| # | Difference | Reason |
|---|---|---|
| 15 | "Confirmed" for past confirmed rows (Stitch "Completed") | §10 (the database can't know whether a visit happened); §11 "Completed chip" row |
| 15a | A row with a value the app never writes (sample a-9, `pending`) shows a neutral "Status unknown" chip | Plan §3 decision 39 (never a guessed status; nothing writes `completed`) |
| 16 | Dates "13 Nov 2026" (Stitch "07 Oct 2026" with a leading zero) | `lib/format` = the app's formatters (§2.4) |
| 17 | No count and pagination above the table | The main Appointments screen shows the count under the table only; Stitch's screens disagree |

### Empty and error

| # | Difference | Reason |
|---|---|---|
| 18 | Empty: no "New Appointment" button and no counts on the tabs ("0", "14") | §10 no booking; §11 "New Appointment" row; counts follow the main screen |
| 19 | Empty: `StateView` lg with a calendar icon (Stitch: a two-ring icon and a soft gradient) | `StateView` (§4), as Patients empty; tokens only |
| 20 | Error: "Check your connection and try again." without "Clinical records cache is currently offline." | Architecture §6 descriptive errors; there is no such cache |
| 21 | Error: no "Sync error · 2 min ago" pill, no Filter | The calendar status shows only when its own call fails (plan §6, decision 12), here the table failed; Filter §10 |
| 22 | Error icon in the warning tone (Stitch red) | `StateView` error kind, as Patients error (Patients #19a) |

### States without a Stitch screen

| # | State | Built from |
|---|---|---|
| 23 | Google Calendar fails (A6): "Google Calendar sync error" chip + Retry beside the title; the table still shows the clinic's rows, without calendar-only rows or "Not found" flags | Plan §6 "calendar sync status appears only when the calendar call fails"; `CalendarSyncError` (§4); NFR-03 |
| 24 | A5: "Not found in Google Calendar" warning chip next to "Confirmed"; the panel explains it | Plan §6 merging rule |
| 25 | Live change: the row appears in place, Toast "New appointment: Grace Wong · Tue, 24 Nov 2026 · 9:00 AM (1h)" + View ("Appointment cancelled: …" / "Appointment updated: …" for changes); an open panel stays open | FR_DAP_04; §2.9; plan §3 decision 40 |

## 1024px layout check

Upcoming, Past, the calendar-error state and an open panel in a 1024px
frame: no page overflow and no sideways table scroll. Found and fixed: the
table scrolled sideways by 90px (the chevron column cut off) until status
chips and type labels could wrap. `appointments-1024.png` is the left 1024px
of the capture.
