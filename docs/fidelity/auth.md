# Auth screens: fidelity (architecture §2.12)

Captured 22 Nov 2026 in Chrome against `npm run dev:sample`, 1280 × 691
(the screen's usable height that day; see `patient-notes.md`). Stitch frames
are 1280 × 1024 (downscaled from 2×) with the card centred, so each Stitch
image is the centred 691px band (top 166px), except "Sign-in, error", whose
Stitch render puts the card at the top (band from 0). Stitch screens fetched
fresh before building: **Clinician Sign-in** (`bdd575c6…`), **Clinician
Sign-in** error (`904a431e…`), **Clinician Password Reset** (`4dae9910…`, not
the hidden `ce259880`) and **Password Reset - Link Sent** (`d1a45e21…`).

| Image | Stitch screen | Built URL |
|---|---|---|
| `auth-sign-in.png` | Clinician Sign-in | `/sign-in` |
| `auth-sign-in-error.png` | Clinician Sign-in (error) | `/sign-in`, a doctor's email + a wrong test password |
| `auth-reset.png` | Clinician Password Reset | `/reset-password` |
| `auth-link-sent.png` | Password Reset - Link Sent | `/reset-password` after Send link |
| `auth-1024.png` | – (layout check) | `/reset-password` in a 1024px frame |

Stitch's renders are partly broken: "VerdaSense Clinic" wraps over "Clinician
portal" on Sign-in, the error screen squeezes the fields and the button, and
the Reset screen's illustration panel is a flat blue block. The built pages
follow the served HTML and the owner's `AuthLayout`.

## Differences and reasons

| # | Difference | Reason |
|---|---|---|
| 1 | The owner's illustration fills the whole card, the form on its white right side; Stitch splits the card into an image column and a white column | Plan §3 decision 31; §11 auth row (owner decision) |
| 2 | Email in the error state "aria@example.test" (Stitch "dr.saw@ummc.edu.my") | Neutral demo data (CLAUDE.md, §11 "UMMC" row) |
| 3 | Error message with a lucide alert icon on one line under the field (Stitch: icon above the text in its squeezed render) | `TextField` error (icon + message, `aria-invalid`); the HTML has them on one line |
| 4 | Password field width matches the email field and the button (Stitch error render: narrower, eye icon outside) | Stitch render fault; the HTML has full-width fields |
| 5 | Link sent: the address typed (`aria@example.test`) in bold | Neutral demo data; the page repeats what was typed and never says whether it belongs to a doctor (FR_DAU_04) |
| 6 | Link-sent icon in the success tokens (`success-bg`, `success-border`, `success`) (Stitch emerald-50/100/600) | Tokens only (§2.5) |
| 7 | Hint "Please provide your verified hospital or institutional email." 12px `label-sm` | Captions ≥ 12px token (Stitch `text-xs`, the same size) |
| 8 | Built-only states: field messages ("Enter your email address.", "Enter a valid email address.", "Enter your password.") and a connection-error banner | Architecture §6 (descriptive errors, NFR-03); no Stitch screens for them |

## 1024px layout check

`/sign-in` and `/reset-password` in a 1024px frame: the card (896px, the
illustration still showing from 1024px, decision 31) spans 64–960px; no
overflow, no overlap. `auth-1024.png` is the left 1024px of the capture.
