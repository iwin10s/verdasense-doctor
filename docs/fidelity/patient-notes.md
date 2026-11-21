# Patient detail · Notes tab: fidelity (architecture §2.12)

Captured 22 Nov 2026 in Chrome against `npm run dev:sample`, 1280px wide,
with the owner's logo. The screen's usable height dropped to 834px that day,
so the window can't show more than 1280 × 691: every Notes image compares
1280 × 691 regions (the other tabs' images are 1280 × 747). Stitch frames are
downscaled from 2× (Notes Tab 1280 × 1127, the others 1280 × 1024) and cropped
to the top or the bottom 691px. Sample tools (`?tools=0`)
and the dev badge are hidden. Stitch screens fetched fresh before building:
**Patient Detail - Notes Tab** (`817b436c…`), **Patient Detail - Note Saved**
(`7726fc87…`) and **Patient Detail - No AI Recommendation** (`7f47130c…`).

| Image | Stitch screen | Built URL |
|---|---|---|
| `patient-notes.png`, `patient-notes-bottom.png` | Notes Tab | `/patients/p-aisyah?tab=notes&check=S1-4` (S1; composer on a check without a note) |
| `patient-notes-saved.png` | Note Saved | the same, after typing a note and Save |
| `patient-notes-no-recommendation.png` | No AI Recommendation | `/patients/p-aisyah?tab=notes&site=Default+Wound` (S5) |
| `patient-notes-blocked.png` | – | `/patients/p-daniel?tab=notes` (N3 safety-blocked) |
| `patient-notes-failed.png` | – | `/patients/p-priya?tab=notes` (N3 failed; a saved note) |
| `patient-notes-save-error.png` | – | `/patients/p-daniel?tab=notes&sample=save-error`, after Save |
| `patient-notes-discard.png` | – | `/patients/p-daniel?tab=notes`: unsaved text, then the Progress tab |
| `patient-notes-draft-restored.png` | – | the same check after leaving with Back and returning |
| `patient-notes-1024.png`, `patient-notes-discard-1024.png` | – (layout check) | composer (`p-aisyah`, `check=S1-4`) and the dialog (`p-daniel`) in a 1024px frame |

## Differences and reasons

### Every state (same as the other tabs)

| # | Difference | Reason |
|---|---|---|
| 1 | Logo is the owner's icon (`public/logo/logo.webp`) at 32px beside the name (Stitch: its own placeholder icon); lucide icons; sample doctor; header without phone | Owner-supplied logo (made from `assets/brand/healingVision_icon.png`); Patients #2–3, Checks #3 |
| 2 | Selected site chip filled primary; "(n checks)" labels; tab "Checks" (Notes Tab: "Records") | Checks #4–6 (§11) |
| 3 | "Patient profile" button also on Note Saved (Stitch has none there) | §11 "Note Saved: no Patient profile button" row |
| 4 | Placeholder thumbnails; sample dates, areas, names | Sample data (§2.2), neutral demo values |

### Latest AI recommendation

| # | Difference | Reason |
|---|---|---|
| 5 | "AI-generated" chip on one line, token colours (Stitch: two-line tonal pill; No AI Recommendation: "AI") | `StatusChip`; FR_REC_02: every state is labelled "AI-generated" |
| 6 | Granulation dot `#DC2626` next to "65% granulation" (Stitch `rose-500`) | §11 "Notes Tab, Note Saved: granulation dot rose-500" row |
| 7 | "Foam dressing" chip in `surface-subtle` (Stitch `secondary-container` blue) | Tokens only (§2.5); no secondary-container token |
| 8 | Recommendation for the latest check (21 Nov) while the note card shows the selected check (14 Nov); Stitch shows one date | The note belongs to the selected check (URL `check`, default the latest); captured on an older check because the latest has a note (N1) |
| 9 | No recommendation: "No recommendation yet for the latest check." (Stitch "…latest record.") | Plan §3 decisions 32 and 34 (also for stale / review_needed snapshots) |
| 10 | Disclaimer "AI-generated. Review before advising the patient." (Note Saved: "Please review…") | Plan §3 decision 32 (the Notes Tab wording) |

### Clinical note

| # | Difference | Reason |
|---|---|---|
| 11 | Counter "0 / 2000" under the text box | Plan §3 decision 35 (1–2000 characters); `TextField` multiline shows the count when `maxLength` is set |
| 12 | "Saving attaches this note to the 14 Nov 2026 check." (Stitch "Submitting will attach … the 14 Oct check.") | §11 "Notes Tab, Note Saved, No AI Recommendation" row (owner decision, 22 Nov 2026); dates from `formatDate` (§2.4) |
| 13 | Signature strip "Wound care" (Stitch "Wound Care Specialist") | Specialty from the doctor's data (CLAUDE.md: names and details from data) |
| 14 | No AI Recommendation: the full composer (check strip, signature strip, attach line) instead of Stitch's short one | §11 "Notes Tab, Note Saved, No AI Recommendation" row (owner decision): one composer in every state |
| 15 | Saved note keeps the composer's header ("1 note per check" chip + check-photo strip); Stitch Note Saved moves the thumbnail beside the title and says "1 note recorded for this photo" / "Attached to wound check: …" | §11 "Notes Tab, Note Saved, No AI Recommendation" row (owner decision): one header; Edit sits top right as in Stitch |
| 16 | "Saved 22 Nov 2026, 12:08 AM" (Stitch "Last edited 15 Oct 2026, 9:40 AM") | A new note says "Saved"; "Last edited" appears once a note is edited (FR_REC_05) |
| 17 | Toast "Note saved. Aisyah Rahman can now see it." top right with the success icon (Stitch: orange `tertiary` icon and border) | §11 "tertiary changed to orange" row: tokens only; Toast placement as everywhere (§2.9) |

### Previous notes

| # | Difference | Reason |
|---|---|---|
| 18 | Rows from `DoctorNoteCard`: "<date> · Dr. <name>", chips "Check: <date>" and the area, "Edited by Dr. Ben · <date>" below; no "Single check note", "Attached to check:", "1 note recorded" or right-hand "Signed by" | Plan §3 decision 32; §11 "Notes Tab: 23 Sep note repeats its area line" row (`DoctorNoteCard` from data) |
| 19 | Header without "· 1 note per check" (Notes Tab has it) | Stitch disagrees between screens; follows Note Saved and No AI Recommendation; the rule is in the composer's chip |
| 20 | The notes on the wound's other checks, newest first; S5 shows "No other notes on this wound yet." | Data: notes of this site except the selected check |

### States without a Stitch screen

| # | State | Built from |
|---|---|---|
| 21 | Recommendation withheld (S2) | `AiRecommendationCard` blocked: "Suggestion withheld" + reason (plan §3 decision 32); no disclaimer (FR_REC_02) |
| 22 | Recommendation failed (S3a) | "The recommendation service is unavailable" + "Try again" (refetches) |
| 23 | Save failed | `InfoBanner` danger "Couldn't save the note. Your text is still here; try again."; the text stays (architecture §6) |
| 24 | Unsaved text and the doctor leaves (tab, site, another note, live View, a link, Sign out) | Dialog "Discard unsaved note?" with Keep editing / Discard (`patient-notes-discard.png`); browser beforeunload on close or reload (plan §3 decision 36) |
| 25 | Back/Forward, then return: "Unsaved draft restored." above the text | sessionStorage draft per check, cleared on save, Cancel, Discard and sign-out (plan §3 decision 37) |

## 1024px layout check

All five Notes URLs and the discard dialog in a 1024px frame: no page overflow, no overlapping
text. Found and fixed: the save row squeezed the attach line into a narrow
seven-line column beside the buttons; it now stacks below 1280px (`xl:`).
After saving, "Signed by Dr. Aria" and the saved date no longer break
mid-phrase. `patient-notes-1024.png` is the left 1024px of the capture.
