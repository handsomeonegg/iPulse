iPulse PWA — email/password authentication update

1. Upload all files inside this folder to the ROOT of your GitHub Pages repository, replacing the previous files.
2. In Firebase Console > Authentication > Sign-in providers, enable Email/Password and save.
3. In Authentication > Settings > Authorized domains, make sure handsomeonegg.github.io is present.
4. Open https://handsomeonegg.github.io/iPulse/ in Safari and refresh. If an old screen remains, close the PWA fully and reopen it; if needed clear Safari website data for the site.
5. Choose Register, enter a display name, email, and password (at least 6 characters), then create the account.

This build uses Firebase Authentication for email/password accounts and password reset. The chat list, friend codes, and messages remain local demo data; they are NOT synchronized between users yet. Do not describe this build as a fully functioning public messenger.

Firebase web config is included in app.js. Web API keys are identifiers, not service-account private keys. Never upload service-account JSON or private keys.
