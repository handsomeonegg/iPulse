iPulse — Firebase Firestore live chat update

WHAT THIS VERSION DOES
- Email/password sign-in stays in Firebase Authentication.
- Creates a public user profile with a unique-looking friend code (IP-XXXXXX).
- Lets signed-in users add another user by friend code.
- Creates a shared friendship and one-to-one chat.
- Stores messages in Cloud Firestore and listens for new messages in real time.

IMPORTANT SETUP BEFORE USING
1. In Firebase Console open Build > Firestore Database.
2. Click Create database. Choose a location and finish setup.
3. Open Firestore Database > Rules.
4. Replace the rules with the full contents of firestore.rules from this folder, then Publish.
5. Keep Authentication > Email/Password enabled and keep handsomeonegg.github.io in Authentication > Settings > Authorized domains.
6. Upload every file in this folder to the ROOT of the GitHub Pages repository, replacing the old files. Include firestore.rules (it is also provided for copying into the Firestore Rules editor).
7. Open https://handsomeonegg.github.io/iPulse/ in Safari and refresh. If the old version remains, close the PWA completely and reopen it.

HOW TO TEST WITH TWO PEOPLE
1. Register two separate accounts using two different email addresses, ideally on two devices/browsers.
2. In each account open Friends and copy the displayed friend code.
3. On account A, enter account B's code and tap Add.
4. On account B, the friend and chat should appear automatically.
5. Open the chat on either device and send a message. It should appear on the other device in real time.

SECURITY NOTES
- These rules require Firebase Authentication and restrict chats/messages to their two members.
- User profiles are readable by authenticated users to support friend-code lookup; email addresses are not stored in the public profile document.
- This is an early prototype. Friend codes are random client-generated identifiers and are not a substitute for rate limiting/abuse prevention. Add App Check and stronger server-side validation before a public launch.
- Firestore usage may incur charges if usage exceeds the free quota. Set budget alerts in Google Cloud Billing; do not enable billing unless you understand the costs.
- Voice/video calls, media uploads, push notifications, message deletion, blocking and reporting are not implemented yet.
