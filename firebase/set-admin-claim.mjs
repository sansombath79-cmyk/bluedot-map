#!/usr/bin/env node
/**
 * Grant or revoke the `{ admin: true }` Firebase Auth custom claim for BlueDot EV.
 *
 * Prerequisites:
 *   1. Install `firebase-admin` (e.g. `npm install --no-save firebase-admin` in a temp/admin folder
 *      or globally/locally where Node can resolve it).
 *   2. Provide a Firebase service account key via:
 *      - `GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccountKey.json`, OR
 *      - `--service-account /path/to/serviceAccountKey.json`
 *
 * Usage:
 *   node firebase/set-admin-claim.mjs --email admin@bluedotev.com
 *   node firebase/set-admin-claim.mjs --uid <firebase-uid>
 *   node firebase/set-admin-claim.mjs --email admin@bluedotev.com --revoke
 *   node firebase/set-admin-claim.mjs --email admin@bluedotev.com --service-account ./serviceAccountKey.json
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function printUsage() {
  console.log(`
BlueDot EV — Firebase Admin Claim Tool

Usage:
  node set-admin-claim.mjs (--email <email> | --uid <uid>) [options]

Options:
  --email <email>            Target user's email address
  --uid <uid>                Target user's Firebase UID
  --service-account <path>   Path to service account JSON (or set GOOGLE_APPLICATION_CREDENTIALS)
  --revoke                   Remove admin privilege (sets { admin: false })
  --help, -h                 Show this help message
`);
}

function parseArgs(argv) {
  const args = {
    email: null,
    uid: null,
    serviceAccount: null,
    revoke: false,
    help: false
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--help' || token === '-h') {
      args.help = true;
    } else if (token === '--revoke') {
      args.revoke = true;
    } else if (token === '--email' && argv[i + 1]) {
      args.email = argv[++i].trim();
    } else if (token === '--uid' && argv[i + 1]) {
      args.uid = argv[++i].trim();
    } else if (token === '--service-account' && argv[i + 1]) {
      args.serviceAccount = argv[++i].trim();
    }
  }

  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || (!args.email && !args.uid)) {
    printUsage();
    process.exit(args.help ? 0 : 1);
  }

  if (args.email && args.uid) {
    console.error('Error: Specify either --email or --uid, not both.');
    process.exit(1);
  }

  if (!args.serviceAccount && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.error(
      'Error: Missing credentials. Set GOOGLE_APPLICATION_CREDENTIALS or pass --service-account <path>.'
    );
    process.exit(1);
  }

  if (getApps().length === 0) {
    if (args.serviceAccount) {
      const keyPath = resolve(process.cwd(), args.serviceAccount);
      const serviceAccountJson = JSON.parse(readFileSync(keyPath, 'utf8'));
      initializeApp({
        credential: cert(serviceAccountJson)
      });
    } else {
      initializeApp({
        credential: applicationDefault()
      });
    }
  }

  const auth = getAuth();
  const user = args.email
    ? await auth.getUserByEmail(args.email)
    : await auth.getUser(args.uid);

  const nextClaims = {
    ...(user.customClaims ?? {}),
    admin: !args.revoke
  };

  await auth.setCustomUserClaims(user.uid, nextClaims);

  const updated = await auth.getUser(user.uid);
  console.log(
    JSON.stringify(
      {
        status: args.revoke ? 'revoked' : 'granted',
        uid: updated.uid,
        email: updated.email ?? null,
        customClaims: updated.customClaims ?? {}
      },
      null,
      2
    )
  );
  console.log(
    '\nNote: The user must sign out and sign back in (or force-refresh their ID token) for the updated claim to take effect.'
  );
}

main().catch((err) => {
  console.error('Failed to update admin claim:', err?.message || err);
  process.exit(1);
});
