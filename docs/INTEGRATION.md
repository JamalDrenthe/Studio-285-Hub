# Connected Studio 285 Member Hub (development)

The existing Studio-285-Hub repository stays the source of the member application. Do not create a second Firebase project. The DAW, landing and Hub use the existing jd-studio-285 Firebase Auth and Firestore configuration. Target URL: https://studio.jamaldrenthe.com/hub/. The DAW will build an immutable Hub commit into its own static distribution at /hub/. The landing must route to that same deployed app and retain its existing secure username authentication handoff.

## Implemented in this branch
- Firebase Auth username/password and Google, actual UID-scoped profile, membership, saved Vocal Studio sessions and presets.
- Reuse of the existing Music Drive metadata library, Artist Network and owner membership administration.
- Actual local voice-note recording, no automatic cloud upload.
- Firestore private notes and rights records, artist-alias participant-restricted chat, immutable split proposals and individual consent records. No legal certification or payments.
- Member add-on requests for storage or backup, owner approval with atomic quota grants and no automatic charges. An approved quota is not yet a functioning audio backup entitlement until the DAW server enforces it.
- Gemini personal-key management using the existing authenticated Studio endpoint. No key is placed into Firestore or browser storage.
- Remove deployment of raw AI Studio reference assets. The prototype source remains for reference; it is not the production entrypoint.

## Release gates still open
- Coordinate additional Firestore rules and regression suite from Studio-285; do not deploy rules independently of review.
- Complete and verify same-origin DAW integration, pinned Hub build, real project recall and landing handoff.
- Implement actual member audio backup/storage and atomic server-side quota enforcement using existing infrastructure; no new paid service. Do not equate metadata with backed-up audio.
- Real media sharing, cryptographic provenance, billing and external payments are not implemented. Do not claim prototype placeholders as functioning.
- Confirm actual live Firebase Auth and owner account on the unified project, then authenticated membership and account isolation on the final deployed domain. Test iPhone recording/device behavior separately.
- No production account/data deletion or migration of mock prototype content. No extra paid infrastructure.

## Development verification
The isolated demo-studio285 emulator uses local fixture identities only, never production customers. The DAW rules tests verify private content, participant queries and anti-spoofing, split consent and atomic add-on approval. Use the local browser regression scripts in this repository alongside the emulator; the signed-out build has been inspected at 320, 390, 768 and 1440 pixels. Keep production credentials and raw reference assets out of the build.

Two-account browser run passed: isolated username authentication, persisted private notes, actual bidirectional artist chat, private rights record isolation, two independent split consents, canonical project isolation and editable profile. All four Firestore rules test groups passed including atomic add-on approvals. The Hub now launches same-origin DAW links, including an opaque Vocal document selection; the companion DAW provides an explicit recall confirmation. Combined route/session tests remain a release gate.

## Member Hub menu regression

The authenticated Hub uses one closed-by-default native dialog navigation at every screen size. The current section, active drafts and recording restrictions remain managed by the parent Hub, independent of the menu. Owner navigation is still permission-gated; the unauthenticated screen is unchanged.

With the local demo Auth and Firestore emulators at 127.0.0.1:9198 and :8186, seed with `scripts/seed-hub-emulator.mjs`, build with `VITE_STUDIO_HUB_EMULATOR=true npm run build` and serve the Hub at http://127.0.0.1:4192/hub/. Run `python scripts/verify-hub-menu.py` and `python scripts/verify-hub-browser.py` with FIREBASE_AUTH_EMULATOR_HOST and FIRESTORE_EMULATOR_HOST set to those loopback host:ports. Set CHROMIUM_PATH to your installed Chromium executable and optionally HUB_MENU_SCREENSHOTS to an existing local directory for screenshots. Never use production identities for this regression.
