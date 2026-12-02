# BlueDot EV — Firebase Hosting, RTDB Rules & Admin Claims

This directory contains the Firebase configuration and admin tooling for the BlueDot EV web app:

- `firebase.json` — Firebase Hosting (`public: "../dist"` with SPA rewrite to `/index.html`) and Realtime Database rules reference.
- `database.rules.json` — RTDB security rules allowing public read on `/locations` and restricting writes to authenticated users with `auth.token.admin === true`.
- `set-admin-claim.mjs` — Node.js CLI script using `firebase-admin` to grant (or revoke) the `{ admin: true }` custom claim.

## Granting Admin Access

`firebase-admin` is intentionally not bundled into the frontend `package.json`. Install it in a separate/temporary directory or with `--no-save` when running the script from an admin workstation.

1. Download a **Service Account** private key JSON from **Firebase Console → Project Settings → Service accounts → Generate new private key**.
2. Keep the key file **outside** the repository (never commit service account keys).
3. Run the script:

```bash
# Using GOOGLE_APPLICATION_CREDENTIALS
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/serviceAccountKey.json"
node firebase/set-admin-claim.mjs --email admin@example.com

# Or pass the key path explicitly
node firebase/set-admin-claim.mjs --uid YOUR_USER_UID --service-account /path/to/serviceAccountKey.json

# Revoke admin access
node firebase/set-admin-claim.mjs --email admin@example.com --revoke
```

After updating claims, the target user must **sign out and sign back in** (or call `getIdToken(true)`) so their Firebase ID token includes `admin: true`.

## Deploying Hosting & RTDB Rules

From `app/firebase/`:

```bash
npm --prefix .. run build
npx firebase-tools deploy --only hosting,database
```
