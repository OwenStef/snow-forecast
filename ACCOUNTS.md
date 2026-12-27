# Accounts

Accounts are optional. They use the `storm-sense` Firebase project set in `CONFIG` in `public/account.js`; an empty `CONFIG` hides them.

1. Create a project at https://console.firebase.google.com (free Spark plan, no card).
2. Authentication > Sign-in method: enable Email/Password.
3. Firestore Database: create a database in production mode, then paste `firestore.rules` into Rules and publish.
4. Project settings: add a Web app, then copy `apiKey` and `projectId` into `CONFIG`.

Sign-in and sign-up are the static pages `account.html` and `signup.html`. Keep their forms in the page HTML: an iPhone would not fill passwords into the earlier script-built pop-up.

Every `localStorage` key that starts with `snow-` (except `snow-account`) is saved to the account,
so a new option is synced as long as it is stored through the app's `LS` helper.

## Storm alerts

`alerts.html` lets a signed-in person choose a snow total. `alerts.mjs` runs after each refresh and sends web push notifications straight to Apple, Google or Mozilla, which is free. On an iPhone they work only from the Home Screen (iOS 16.4 or later).

- Setup: a Google Cloud service account in the `storm-sense` project with only the Cloud Datastore User role. Its JSON key is the repository secret `FIREBASE_KEY`. Without it, nothing runs and the site shows no alert links.
- The first run makes the push signing keys, keeps them in Firestore at `server/push`, and publishes the public one in `data/alerts.json`. Do not delete `server/push`: every phone would have to subscribe again.
- `alertState/{uid}` holds which days each person was already told about. `firestore.rules` needs no change: apps cannot read either collection.

## Favorites in widgets

A widget makes a long random code. Tapping it opens the site at `#widget/<code>`, and `public/widget-link.js` then keeps that person's favorites in Firestore at `widgets/{code}`, where the widget reads them. It works without an account; with one, stars from every device reach the widget. This needs the `widgets` part of `firestore.rules`.
