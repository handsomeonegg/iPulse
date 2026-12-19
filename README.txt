iPulse PWA — Firebase SMS sign-in update

Upload the CONTENTS of this folder to the root of your existing GitHub Pages repository, replacing files with the same names.

Firebase setup required:
1. Firebase Authentication > Sign-in method > Phone: enabled.
2. Authentication > Settings > Authorized domains: handsomeonegg.github.io
3. Use a real phone number in international E.164 format, e.g. +31612345678.
4. Firebase may enforce SMS quotas, regional restrictions, billing, and anti-abuse checks. Do not repeatedly request codes.

This update implements Firebase Phone Authentication with reCAPTCHA and a basic display-name profile. It does NOT yet implement cloud-synced chats, friend discovery, message storage, calls, media uploads, or push notifications. The current chat list/messages remain local demo data on each device.

The Firebase web config is a client-side identifier, not a private service-account key. Protect the project with appropriate Firebase security settings before adding Firestore or Storage.
