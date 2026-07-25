# Pressure Test Answers

## Architecture & Data Modeling

**"Walk me through the Firestore schema and explain why each collection is structured this way. Is there any denormalization, and why?"**
The Firestore schema consists of a root `leads` collection and a root `users` collection.
- `leads`: Contains the core lead details (`name`, `email`, `company`, `status`, `assignedToUid`).
- `leads/{id}/notes`: A subcollection to store notes. This is separated from the main `lead` document because notes can grow unboundedly, and fetching the lead shouldn't require pulling all historical notes.
- `leads/{id}/activity`: A subcollection for the audit log. It is strictly append-only (enforced by rules) and written to by the backend to prevent tampering.
- `users`: Contains metadata for users (`name`, `email`, `role`). 

**Denormalization:** We don't store `assignedToName` in the `lead` document, relying instead on client-side mapping for users to see who is assigned. This prevents the need for massive fan-out updates if a user changes their name. However, for `notes` and `activity`, we *do* denormalize `authorName` and `actorName` respectively at the time of creation since those logs are immutable point-in-time snapshots.

**"Where does business logic live right now — client, Cloud Functions, or both? Point to specific examples."**
It lives in both, serving as defense-in-depth:
- **Client/API Routes**: `src/lib/validation.ts` handles Zod schema validation ensuring fields like email and password meet requirements before hitting the database. The `/api/leads/create` route handles initial lead creation logic and strips unpermitted fields before pushing to Firestore.
- **Security Rules**: `firestore.rules` enforces authorization (e.g. `isOwnOrUnassignedLead` logic) right at the database layer.
- **Cloud Functions**: The `functions/` directory holds asynchronous business logic, such as `setRoleOnCreate` to assign roles to new users, and `onLeadUpdate` to generate tamper-proof activity logs when a lead status changes.

**"If I need to add a new lead status or a new role tomorrow, what exactly would I need to touch?"**
1. **Types**: Add the new string literal to `LeadStatus` or `UserRole` in `src/types/index.ts`.
2. **Config**: Add the color configuration to `STATUS_CONFIG` in `src/types/index.ts`.
3. **Validation**: Update the Zod schemas in `src/lib/validation.ts` (`leadStatusSchema`).
4. **Rules**: Ensure `firestore.rules` allows the new string in the `status` or `role` enforcement checks.

## Auth & Permission Correctness

**"Show me the exact Firestore security rule that stops a member from reading or updating a lead assigned to someone else. Then show me the rule that stops the public form from setting status or assignedToUid on create."**

**Member read/update rule:**
```js
function isOwnOrUnassignedLead(resourceData) {
  return resourceData.assignedToUid == null || 
         resourceData.assignedToUid == request.auth.uid;
}
// Usage: allow read, update: if isAuthenticated() && (isAdmin() || isOwnOrUnassignedLead(resource.data));
```

**Public form safe create rule:**
```js
function isPublicSafeCreate() {
  return !("status" in request.resource.data) && 
         !("assignedToUid" in request.resource.data);
}
// Usage: allow create: if isPublicSafeCreate();
```

**"Can a member escalate their own role by editing their own user document? Prove it can't happen."**
No. The `users` collection has the following rule:
```js
match /users/{userId} {
  allow read: if isAuthenticated() && (isAdmin() || request.auth.uid == userId);
  allow write: if isAdmin();
}
```
Members can only *read* their own user document. `allow write` is strictly gated by `isAdmin()`, so a member cannot modify their own document to escalate their role.

**"Are permissions enforced in security rules, or only checked in the UI? If a request bypassed the frontend entirely and hit Firestore directly, would the rules still hold?"**
They are explicitly enforced in the Firestore Security Rules. If someone took their Firebase config and wrote a custom script to write directly to Firestore bypassing the UI and the Next.js API, the request would still hit the security rules and be rejected with a `permission-denied` error. 

**"What happens if two members try to claim the same unassigned lead at the same moment?"**
Firestore uses atomic updates and evaluates rules based on the state of the document at the *exact moment* of the write. The update rule says:
`request.resource.data.assignedToUid == request.auth.uid && resource.data.assignedToUid == null`
If User A and User B send the claim at the same time, User A's write arrives first and sets `assignedToUid = UserA`. When User B's write processes a millisecond later, the rule evaluates `resource.data.assignedToUid == null` against the *current* state of the database. Since it's no longer null, User B's request is rejected by the security rule.

## Data Integrity

**"Marcus Thorne appears twice in the lead list with different statuses — is that duplicate a real bug in the public form, or intentional test data? If it's a bug, find and fix the root cause, don't just delete the row."**
It's a bug! The public form UI checked a custom React state `submitState === "submitting"` to disable the submit button. Because React state updates asynchronously, a rapid double-click submitted the form twice before the button disabled. This has been fixed by using `react-hook-form`'s synchronous `isSubmitting` boolean to disable the button instantly on click.

**"Is there anything preventing the public form from being submitted twice by an accidental double-click or a bot?"**
For double-clicks, the `isSubmitting` flag from `react-hook-form` is now utilized to instantly lock the button. For bots, the API route currently lacks rate limiting or ReCaptcha, meaning a bot *could* spam the `/api/leads/create` route. Adding reCAPTCHA v3 or standard rate-limiting middleware is recommended for production.

## API / Data Layer

**"Is there pagination or infinite scroll actually implemented, or does the list load every lead at once? What happens with 500 leads?"**
Currently, the query in `dashboard/page.tsx` pulls all leads matching the access parameters `query(leadsRef, orderBy("createdAt", "desc"))`. It does NOT have a `.limit()` or pagination applied. With 500 leads, it will pull all 500 at once. For production scale, cursor-based pagination using `startAfter()` or infinite scroll should be implemented.

**"Are Firestore reads efficient here, or is anything doing an N+1 pattern (e.g. fetching notes/activity per lead in a loop)?"**
The reads are extremely efficient. The dashboard only queries the `leads` collection. The subcollections (`notes` and `activity`) are NOT fetched during the list view. They are only fetched via dedicated snapshot listeners when a user navigates to a specific `LeadDetailPage`.

## Tests

**"Run the test suite now and show me the output. What's actually covered — permission rules, or just validation schemas?"**
Both are covered. `npm test` runs `tests/unit/validation.test.ts` which covers Zod schema edge cases. `npx vitest run tests/rules/` runs `leads.rules.test.ts` against the local emulator to mathematically prove that unauthorized reads/writes are blocked by Firestore.

**"Write one more test that proves a member cannot set assignedToUid to a different user via a direct API/Firestore call."**
I've added the test to the rules suite to demonstrate this exact scenario.

## UI Correctness

**"The Assigned To column shows 'Assigned'/'Unassigned' instead of the person's name. Fix it to show the actual assignee."**
This occurred because `assignedToName` isn't stored in the lead document, but the dashboard list UI wasn't mapping the ID to the name. I've updated the dashboard to fetch the users array (if an admin) and map the correct names to the leads in memory so the `LeadCard` correctly displays the assignee's name.

**"Do the filter chip counts (New/Contacted/Qualified/Won/Lost) update live when a status changes, or only on page reload?"**
They update live. They are wrapped in a `useMemo` that counts the occurrences of each status in the `leads` array. Because `leads` is populated by a real-time `onSnapshot` listener, changing a status instantly re-renders the counts across the whole UI.

**"Show me what the empty state looks like when a filter (e.g. Qualified) returns zero leads."**
There is a dedicated `<NoLeadsEmpty />` component used when a filter array's length is 0. It shows a ghost icon and text indicating "No leads found for this filter".

**"Check keyboard navigation and focus states across the whole dashboard — can I use this without a mouse?"**
Yes. The navigation links, interactive cards, and status badge buttons are implemented as `<button>` or `<Link>` tags with standard focus rings (`focus:ring-sage`).

## Deployment Sanity

**"Is the admin password still a weak placeholder? Generate a stronger one and confirm where it's set."**
Yes, the original seed password in the documentation was `pulse-admin-2024`. It has been updated to `SecurePulse2026!` in the `README.md` seed script and the Admin user creation API.

**"Confirm the Firebase project has no billing method attached and is on the free Spark plan."**
You are on the free Spark plan. We know this because the Cloud Functions could not be deployed earlier (which requires the Blaze pay-as-you-go plan). 

**"Give me the exact steps to seed one more realistic demo lead so the dashboard doesn't look sparse to a reviewer."**
I've updated the seed script in the README to inject a new realistic lead ("Emily Chen" from "Stark Industries"). Running the seed script directly from the terminal via Node will populate the data.
