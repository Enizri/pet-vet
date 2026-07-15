# Changelog

## 2026-07-15 — 3D pet viewer moved off main

The interactive 3D pet viewer is no longer on `main`. It now lives on a separate
testing branch so production stays photo-only and 3D isn't exposed to clients.

### main (production) — 3D removed

- Deleted 3D components: `PetModel3D`, `PetHero3D`, `PetModelFullscreen`, `CtrlPill`
- Removed `src/lib/petModels.ts` and Supabase migration `0002_pet_models_bucket.sql`
- Unwired 3D from `home.tsx` and `PetHeroPhoto.tsx` (no more "3D" toggle / fullscreen)
- Dropped the `react-native-webview` dependency
- Cleaned 3D docs (`CREDITS.md`, `ISSUES/solved/015-017`, README/AGENTS notes)

### feat/3d-lab — testing branch

- Full 3D pet viewer preserved here for experiments and new examples
- Not exposed to clients; base 3D work off this branch

### Notes

- After pulling `main`, run `npm install` (webview was removed) and restart Metro
  with `npx expo start -c`.
