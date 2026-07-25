# Pulse — Lead Management

[![Built for Digital Heroes Training Task](https://img.shields.io/badge/Built%20for-Digital%20Heroes-3D6B5C)](https://digitalheroesco.com)

**Pulse** is a production-quality lead management web app for focused sales teams. Capture, own, and move leads through your pipeline — nothing more, nothing less.

> **Live demo**: https://pulse-leads.vercel.app  
> **Footer credit**: Built for [Digital Heroes Training Task](https://digitalheroesco.com)

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Data Model](#data-model)
4. [Security Rules — Plain English](#security-rules--plain-english)
5. [Setup & Installation](#setup--installation)
6. [Seeding Accounts](#seeding-accounts)
7. [Running Locally with Emulators](#running-locally-with-emulators)
8. [Deploying to Production](#deploying-to-production)
9. [Running Tests](#running-tests)
10. [Design System](#design-system)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Database | Firebase Firestore |
| Auth | Firebase Authentication (email/password) |
| Roles | Custom claims set via Cloud Function on user creation |
| Server-side API | Next.js API Routes with Firebase Admin SDK |
| Cloud Functions | Firebase Functions v2 (TypeScript, Node 20) |
| Validation | Zod on every write path |
| Testing | Vitest + `@firebase/rules-unit-testing` |
| Hosting | Vercel (frontend) + Firebase (backend) |

---

## Project Structure

```
.
├── src/
│   ├── app/
│   │   ├── apply/              # Public lead capture form (no auth)
│   │   ├── login/              # Firebase email/password login
│   │   ├── dashboard/          # Auth-guarded app
│   │   │   ├── page.tsx        # Lead list + kanban toggle
│   │   │   ├── leads/[id]/     # Lead detail + notes + activity
│   │   │   └── admin/users/    # Admin: team management
│   │   └── api/
│   │       ├── leads/create/   # Public lead creation endpoint
│   │       └── admin/
│   │           ├── users/      # Create + list users (admin)
│   │           └── set-role/   # Change user role (admin)
│   ├── components/             # Reusable UI components
│   ├── context/AuthContext.tsx # Firebase auth state + role claim
│   ├── lib/
│   │   ├── firebase.ts         # Client SDK init
│   │   ├── firebase-admin.ts   # Admin SDK (server-only)
│   │   ├── firestore-converters.ts  # Typed converters (no `any`)
│   │   ├── auth-helpers.ts     # Server-side auth utilities
│   │   └── validation.ts       # Zod schemas
│   └── types/index.ts          # All shared TypeScript types
├── functions/                  # Cloud Functions (TypeScript)
│   └── src/
│       ├── setRoleOnCreate.ts  # Assigns role claim on user creation
│       ├── onLeadCreate.ts     # Activity trail: lead created
│       ├── onLeadUpdate.ts     # Activity trail: status/assignment changes
│       └── onNoteCreate.ts     # Activity trail: note added
├── firestore.rules             # Server-side security rules
├── firestore.indexes.json      # Composite indexes
└── firebase.json               # Firebase project config
```

---

## Data Model

```
users/{uid}
  name: string
  email: string
  role: "admin" | "member"
  createdAt: Timestamp

leads/{leadId}
  name: string
  email: string
  company?: string
  message?: string
  status: "new" | "contacted" | "qualified" | "won" | "lost"
  assignedToUid: string | null
  createdAt: Timestamp
  updatedAt: Timestamp

leads/{leadId}/notes/{noteId}
  body: string
  authorUid: string
  authorName?: string
  createdAt: Timestamp

leads/{leadId}/activity/{eventId}       ← append-only, written by Cloud Functions only
  action: string                          (e.g. "lead_created", "status_changed")
  meta: Record<string, unknown>
  actorUid: string | null
  actorName?: string | null
  createdAt: Timestamp
```

### Status Flow
```
new → contacted → qualified → won
                            → lost
```
(Any status can move to any other; the UI presents all options.)

---

## Security Rules — Plain English

The full rules live in [`firestore.rules`](./firestore.rules). Here's what they enforce in plain English:

### Lead creation (public form)
- **Anyone** (even unauthenticated) can create a lead document.
- The incoming document must **not contain `status` or `assignedToUid`**.
- If those fields are present, the write is rejected by the rule `isPublicSafeCreate()`.
- The server-side API route (`/api/leads/create`) also validates with Zod and adds `status: "new"` and `assignedToUid: null` itself.

### Lead reads
- Only authenticated users can read leads.
- **Admins** can read any lead.
- **Members** can only read leads where `assignedToUid == null` (unassigned) **or** `assignedToUid == their own uid`.

### Lead updates
- Only authenticated users can update leads.
- **Admins** can update any field on any lead, including reassigning to any user.
- **Members** can update leads they have access to (own or unassigned), but:
  - They cannot change `assignedToUid` to a *different* user's uid.
  - They *can* set `assignedToUid` to their own uid on an unassigned lead ("claiming" it).

### Notes subcollection
- Same read access as the parent lead.
- Authenticated users with lead access can create notes — and the `authorUid` must match their uid.
- Notes are **immutable**: no updates or deletes from clients.

### Activity subcollection
- Anyone with lead access can **read** the activity trail.
- **No client can write** to the activity collection (`allow write: if false`).
- Only the Cloud Functions (running with Firebase Admin SDK, which bypasses rules entirely) can write activity events — making the trail tamper-proof.

### Users collection
- Any authenticated user can read their own user document.
- Only admins can read all users or write to the users collection.
- User documents are created by the `setRoleOnCreate` Cloud Function on Auth user creation.

---

## Setup & Installation

### Prerequisites
- Node.js 20+
- Firebase CLI: `npm install -g firebase-tools`
- A Firebase project on the **Blaze (pay-as-you-go) plan** (required for Cloud Functions)

### 1. Clone & install
```bash
git clone <repo-url>
cd pulse-lead-management
npm install
```

### 2. Create a Firebase project
1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create a new project
3. Enable **Authentication** → Sign-in method → **Email/Password**
4. Enable **Firestore Database** (start in production mode)
5. Upgrade to **Blaze plan** (required for Cloud Functions)

### 3. Get your Firebase config
In Firebase Console → Project Settings → Your apps → Web → SDK setup & config, copy the config object.

### 4. Configure environment variables
```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in your Firebase config:
```env
NEXT_PUBLIC_FIREBASE_API_KEY="..."
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-project-id"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your-project.appspot.com"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="..."
NEXT_PUBLIC_FIREBASE_APP_ID="..."

# Service account for Admin SDK
FIREBASE_ADMIN_KEY_BASE64="..."   # See instructions below
```

To generate `FIREBASE_ADMIN_KEY_BASE64`:
1. Firebase Console → Project Settings → Service accounts → Generate new private key
2. Save as `serviceAccountKey.json`
3. Run: `cat serviceAccountKey.json | base64 | tr -d '\n'`
4. Paste the output as `FIREBASE_ADMIN_KEY_BASE64`

> ⚠️ Never commit `.env.local` or `serviceAccountKey.json` to git.

### 5. Update `.firebaserc`
```json
{
  "projects": {
    "default": "your-actual-project-id"
  }
}
```

### 6. Deploy Firestore rules & indexes
```bash
firebase deploy --only firestore:rules,firestore:indexes
```

### 7. Deploy Cloud Functions
```bash
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions
```

---

## Seeding Accounts

Use the Firebase Console or the Admin SDK to create seeded accounts. The quickest way:

```bash
# Install firebase-admin in a scratch script context
node -e "
const admin = require('firebase-admin');
const key = JSON.parse(require('fs').readFileSync('./serviceAccountKey.json'));
admin.initializeApp({ credential: admin.credential.cert(key) });

async function seed() {
  const auth = admin.auth();
  const db = admin.firestore();

  // Create admin account
  const adminUser = await auth.createUser({
    displayName: 'Admin User',
    email: 'admin@pulse.demo',
    password: 'SecurePulse2026!',
  });
  await auth.setCustomUserClaims(adminUser.uid, { role: 'admin' });
  await db.collection('users').doc(adminUser.uid).set({
    name: 'Admin User',
    email: 'admin@pulse.demo',
    role: 'admin',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // Create member account
  const memberUser = await auth.createUser({
    displayName: 'Member User',
    email: 'member@pulse.demo',
    password: 'SecurePulse2026!',
  });
  await auth.setCustomUserClaims(memberUser.uid, { role: 'member' });
  await db.collection('users').doc(memberUser.uid).set({
    name: 'Member User',
    email: 'member@pulse.demo',
    role: 'member',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // Create some realistic demo leads
  const leadsRef = db.collection('leads');
  await leadsRef.add({
    name: "Emily Chen",
    email: "echen@starkindustries.com",
    company: "Stark Industries",
    message: "We're looking to upgrade our enterprise tooling next quarter. Do you offer bulk licensing?",
    status: "new",
    assignedToUid: null,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });

  console.log('Seeded!');
  console.log('Admin:', adminUser.uid);
  console.log('Member:', memberUser.uid);
  process.exit(0);
}
seed();
"
```

### Seeded credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@pulse.demo` | `SecurePulse2026!` |
| Member | `member@pulse.demo` | `SecurePulse2026!` |

---

## Running Locally with Emulators

```bash
# Start the Firebase Emulator Suite
firebase emulators:start --only auth,firestore,functions

# In a separate terminal, start Next.js with emulator mode enabled
NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true npm run dev
```

The emulator UI will be available at `http://localhost:4000`.

---

## Deploying to Production

### Vercel (recommended for Next.js)

1. Push to GitHub
2. Import the repo on [vercel.com](https://vercel.com)
3. Add all `NEXT_PUBLIC_*` and `FIREBASE_ADMIN_*` environment variables
4. Deploy — Vercel handles the Next.js build automatically

### Firebase Hosting (alternative)

```bash
npm run build
npm run export   # Only if using static export — not recommended with App Router
firebase deploy --only hosting
```

---

## Running Tests

### Unit tests (no emulator needed)
```bash
npm test
# or
npx vitest run tests/unit/
```

### Firestore security rules tests (requires emulator)
```bash
# Start emulator first in one terminal:
firebase emulators:start --only firestore

# Then in another terminal:
npm install --save-dev @firebase/rules-unit-testing
npx vitest run tests/rules/

# Or run everything with emulator:
firebase emulators:exec --only firestore "npx vitest run tests/rules/"
```

---

## Design System

### Color Palette — "Steel & Sage"

| Token | Hex | Usage |
|---|---|---|
| Ink | `#1A1F2E` | Primary text, nav background |
| Slate | `#4B5563` | Secondary text, muted labels |
| Fog | `#F3F4F6` | Page background |
| Surface | `#FFFFFF` | Cards, panels |
| Border | `#E5E7EB` | Dividers, input borders |
| **Sage** | `#3D6B5C` | Primary action color |
| Sage Light | `#EAF2EF` | Badge backgrounds, hover tints |
| Amber | `#B45309` | Warning states |
| Emerald | `#15803D` | Success / "Won" status |

### Typography
- **Display**: `DM Serif Display` — page titles and empty-state headlines only
- **UI/Body**: `Inter` — everything else

### Signature Moment
When a lead's status changes, the status badge plays a **CSS clip-path wipe animation** — a "stamp" effect that sweeps left to right over 300ms. This is implemented in `StatusBadge.tsx` using CSS `clip-path` and the `useEffect` hook to detect status changes.

---

*Built for [Digital Heroes Training Task](https://digitalheroesco.com)*
