# NUSAFLORA OS — Flutter reference client

A thin, typed client over the NUSAFLORA HTTP API. The **web app at the
repository root is the production surface**; this client exists to prove the
design tokens and API contracts are portable to a native shell.

## What it demonstrates

- Consumes the exact same endpoints as the web app (`/api/scan`,
  `/api/interactions`, `/api/trace/:id`).
- All colours, spacing and radii come from `lib/theme/tokens.g.dart`, which is
  **generated** from `../design-tokens/tokens.json` — the same file the web
  Tailwind theme reads. Run `npm run tokens:build` at the repo root to refresh.
- "Mode Mbah" implemented as a `fontSizeFactor` on the whole text theme.
- Risk is presented with a text label *and* colour (`NusaRisk`).

## Run

```bash
# 1. Start the API + web app from the repository root
npm run dev

# 2. In this folder (requires Flutter ≥ 3.19)
flutter pub get
flutter run --dart-define=NUSAFLORA_API=http://10.0.2.2:3000   # Android emulator
# iOS simulator / desktop:
flutter run --dart-define=NUSAFLORA_API=http://localhost:3000
```

`10.0.2.2` is the host loopback address as seen **from inside the Android
emulator**; on a physical device use your machine's LAN IP.

## Quality gates

```bash
flutter analyze     # strict-casts + strict-raw-types enabled
flutter test        # (add widget tests as the client grows)
```

## Not done yet (deliberately)

- Camera capture is wired through `image_picker` in `pubspec.yaml` but the
  assisted-mode flow is the one exercised end-to-end; vision upload from the
  device is the next increment.
- No offline cache — the knowledge base is served by the API.
