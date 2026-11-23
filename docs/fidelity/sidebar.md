# Sidebar footer: Sign out below the name (23 Nov 2026)

Owner decision (architecture §11, 23 Nov 2026): "Sign out" sits on its own
line under the doctor's name and specialty. Stitch **Patients**
(`0d66bfd3…`, HTML fetched fresh 23 Nov 2026) puts it to the right of the
name, which squeezes the name and specialty ("Wound C…") and wraps "Sign
out" in its own render. Captured against `npm run dev:sample`, 1280 × 691.

| Image | Stitch screen | Built URL |
|---|---|---|
| `sidebar-sign-out.png` | Patients (bottom 691px, sidebar footer) | `/patients?tools=0` |

| # | Difference | Reason |
|---|---|---|
| 1 | "Sign out" below the name and specialty, its icon aligned with the avatar | Owner decision, 23 Nov 2026 (§11) |
| 2 | Name and specialty use the full sidebar width (Stitch truncates "Wound C…") | Follows from #1 |
| 3 | Initials avatar, sample doctor, owner's logo; table rows are sample data | Patients #2–3 (earlier fidelity notes) |

1024px: `/patients` at 1024px, nothing in the sidebar overflows (0
elements past its edge), no page overflow.
