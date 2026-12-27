# Accounts

Accounts are optional. They use the `storm-sense` Firebase project set in `CONFIG` in `public/account.js`; an empty `CONFIG` hides them.

1. Create a project at https://console.firebase.google.com (free Spark plan, no card).
2. Authentication > Sign-in method: enable Email/Password.
3. Firestore Database: create a database in production mode, then paste `firestore.rules` into Rules and publish.
4. Project settings: add a Web app, then copy `apiKey` and `projectId` into `CONFIG`.

Every `localStorage` key that starts with `snow-` (except `snow-account`) is saved to the account,
so a new option is synced as long as it is stored through the app's `LS` helper.
