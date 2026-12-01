# Prototype (archived)

`index.html` is the original single-file HTML demo that seeded this project. It
is **frozen for historical reference** and is not part of the build.

The working, tested implementation now lives in `src/` (Next.js) and can be run
with `npm run dev` from the repository root.

Why it was replaced:

- all logic was inline JavaScript with no validation or tests;
- the interaction checker answered "HIJAU · Relatif Aman" for unknown drugs —
  the exact false-safety failure mode the real app is built to prevent;
- no accessibility, no error handling, no data model.

Kept because it is a useful record of the original concept and user flow.
