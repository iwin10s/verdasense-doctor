# Recommendation contract: what the doctor dashboard reads

What the VerdaSense Clinic doctor website reads today from the recommendation
tables, and how it shows them. Traced from the code on 10 Dec 2026
(`data/recommendations.ts`, `data/supabase/repositories.ts`,
`components/wound/AiRecommendationCard.tsx`; plan §3 decision 34). Read only:
the website never writes these tables and never calls the recommendation
service.

## 1. Which row is shown

The card on the Notes tab shows the recommendation for the **latest check of
the selected wound site** (FR_REC_01). It is not tied to the check selected
for the note.

1. **Assessment:** `time_assessments` where `wound_id = <latest check id>`.
   There is at most one (`wound_id` is unique). Only `id` is read for this.
   No assessment means state **none**.
2. **Snapshot:** `recommendation_snapshots` where `assessment_id = <that id>`,
   `order by created_at desc limit 1`, the newest attempt whatever its status.
   No snapshot means state **none**.

```ts
client.from('time_assessments').select('id').eq('wound_id', checkId).maybeSingle();
client.from('recommendation_snapshots')
  .select('status, recommendation')
  .eq('assessment_id', assessmentId)
  .order('created_at', { ascending: false })
  .limit(1)
  .maybeSingle();
```

`retrieval_snapshots` is not read.

## 2. Columns read

| Table | Column | Used for |
|---|---|---|
| `time_assessments` | `id` | finding the snapshot |
| `recommendation_snapshots` | `status` | the card state (§3) |
| `recommendation_snapshots` | `recommendation` (jsonb) | the content, only when `status = 'ready'` (§4) |

Every other snapshot column is ignored, including `assessment_hash`, `model`,
`prompt_version`, `rules_version`, `validator_version`, `validation_problems`,
`content_sha256`, `error_code`, `finish_reason`, token counts and the lease
columns.

## 3. Status → card state

| `status` | Card state | What the doctor sees |
|---|---|---|
| `ready`, with a `recommendation` object | ready | the content (§4), plus "AI-generated. Review before advising the patient." |
| `ready`, `recommendation` null | none | "No recommendation yet for the latest check." (the database's `recommendation_snapshots_ready_complete` check rules this out; handled anyway) |
| `safety_blocked` | blocked | "Suggestion withheld": "The safety check held back a dressing suggestion for this check." |
| `failed`, `interrupted` | failed | "The recommendation service is unavailable": "The recommendation couldn't be loaded." with Try again (reloads the row; doesn't regenerate) |
| `pending`, `stale`, `review_needed`, any other value | none | "No recommendation yet for the latest check." |
| no assessment or no snapshot | none | same as above |
| the query itself fails | failed | same as `failed` |

Every state is labelled AI-generated. The disclaimer and any content show only
in the ready state.

## 4. JSON paths read (ready only)

Validated with zod; unknown keys are allowed and ignored (`passthrough`).
Every listed key may be missing or null. The whole row (`status` and
`recommendation`) is validated **before** its status is read, so a malformed
`recommendation` shows the failed state whatever the status, including
`safety_blocked`, `pending` and `stale`.

| Path | Type | Shown as |
|---|---|---|
| `dressing_categories[].name` | string | the recommended dressing types, in order |
| `dressing_categories[].code` | string | used when `name` is missing or blank |
| `explanation` | string | the reason (trimmed; blank → not shown) |
| `cautions[]` | string[] | the cautions list (each trimmed; blanks dropped) |

A category with neither a name nor a code is dropped. Anything else in the
JSON (for example sources or citations) is not shown today; the card can show
sources, but the website doesn't read any from the data.

Example of a `ready` row the website accepts:

```json
{
  "status": "ready",
  "recommendation": {
    "dressing_categories": [{ "code": "foam", "name": "Foam dressing" }],
    "explanation": "Suited to moderate fluid and mostly healthy tissue.",
    "cautions": ["Check the skin around the wound at each change."]
  }
}
```

If `recommendation` doesn't match these types (for example `cautions` is a
string, not a list), parsing fails and the card shows the **failed** state,
for any status (see above).

## 5. Access and updates

- **Access:** doctors read both tables through the existing grants and the
  "doctors read" policies (`is_doctor()`). A patient reads only their own
  rows, and signed out gets nothing (access check row 13, 13/13 on 10 Dec
  2026).
- **Updates:** neither table is in `supabase_realtime`. The card reloads:
  - when a new check arrives for the patient;
  - after the doctor saves or edits a note;
  - on Try again;
  - when the card is shown again (opening the Notes tab or the patient again),
    on window focus and on reconnect, once the data is over 30 s old.

  A recommendation finished later shows on the next reload.

## 6. What would break the website

- Renaming or removing `status`, `recommendation`, `assessment_id`,
  `created_at` (snapshots), or `id` / `wound_id` (assessments).
- Changing the type of `dressing_categories`, `explanation` or `cautions`.
- New `status` values are safe: they show as "none" until mapped.
- New JSON keys are safe: they are ignored.
