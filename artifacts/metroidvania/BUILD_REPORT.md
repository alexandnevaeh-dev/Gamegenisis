# Android Preview Build Report

## Summary

The first EAS Android preview build failed during Gradle because
`react-native-webview@13.12.5` did not compile against React Native 0.81.5's
stricter Kotlin null-safety (`RNCWebViewManagerImpl.kt:348:27 Argument type
mismatch: actual type is 'String?', but 'String' was expected.`).

## Fix

- Bumped `react-native-webview` to `~13.15.0` (Expo SDK 54 recommended) in
  `artifacts/metroidvania/package.json`.
- Updated `pnpm-lock.yaml` accordingly.
- Removed the now-resolved version-mismatch note from `replit.md`.

## Validation

- `pnpm --filter @workspace/metroidvania run typecheck` — PASS, no warnings:

  ```
  > @workspace/metroidvania@0.0.0 typecheck
  > tsc -p tsconfig.json --noEmit
  ```

- `artifacts/metroidvania: expo` workflow — restarted, Metro bundles cleanly.

## EAS build (Android, preview profile)

Queued from `artifacts/metroidvania/` via:

```
EAS_NO_VCS=1 eas build --profile preview --platform android --non-interactive --no-wait
```

Final `eas build:view fc67b608-a6f6-4bea-ba55-63fb2e382158 --json`:

```json
{
  "id": "fc67b608-a6f6-4bea-ba55-63fb2e382158",
  "status": "FINISHED",
  "platform": "ANDROID",
  "profile": "preview",
  "sdk": "54.0.0",
  "appVersion": "1.0.0",
  "createdAt": "2026-05-17T21:28:08.057Z",
  "completedAt": "2026-05-17T21:49:59.379Z",
  "artifacts": {
    "buildUrl": "https://expo.dev/artifacts/eas/xaKmBnP21XgnwZpKmjFgpf.apk",
    "applicationArchiveUrl": "https://expo.dev/artifacts/eas/xaKmBnP21XgnwZpKmjFgpf.apk"
  }
}
```

## Downloadable APK

- Direct APK (sideload on Android): https://expo.dev/artifacts/eas/xaKmBnP21XgnwZpKmjFgpf.apk
- EAS build page: https://expo.dev/accounts/alexandnevaeh/projects/metroidvania/builds/fc67b608-a6f6-4bea-ba55-63fb2e382158
