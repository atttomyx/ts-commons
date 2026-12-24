# `@milesoft/typescript-services` ☁️

[![npm version](https://badge.fury.io/js/%40milesoft%2Ftypescript-services.svg)](https://www.npmjs.com/package/@milesoft/typescript-services)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**A collection of client-side service classes for interacting with Milesoft's standardized REST APIs. This package
centralizes HTTP configuration, authentication, and error handling.**

This library provides ready-to-use, initialized service objects (`authService`, `userService`, etc.) that abstract away
network logic, allowing application code to focus purely on data flow.

-----

## ✨ Features

The package exports singleton instances of service classes, each managing API calls for a specific domain:

| Service Export            | Domain                           | Key Responsibilities                                                                                                                                                                          |
|:--------------------------|:---------------------------------|:----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **`authService`**         | Authentication and Authorization | Initializes and manages `axios` instances (including one *without* auth headers for login/recovery). Handles JWT storage, request cancellation, and unauthenticated response interceptors.    |
| **`accountService`**      | Account Management and Joining   | Provides logic for loading and saving accounts, and two-step joins (an account by its join code, or a new account in the app) that prove the person's email with an emailed code. Requires external `AccountUtils` and `UserUtils` objects for entity sanitation. |
| **`userService`**         | User and Profile Management      | Lists, removes and deletes users, and changes a member's roles, type and account settings (`saveMembership`). Manages the signed-in person's profile, including confirming an email change (`verifyEmail`). Requires an external `UserUtils` object for entity sanitation. |
| **`invitationService`**   | Invitations                      | Lists, creates, resends and cancels invitations into the account (ADMIN), and lets the invited person see (`peekInvitation`) and accept one, signed in or not. Requires external `AccountUtils` and `UserUtils` objects for entity sanitation. |
| **`typeService`**         | User Typ Management              | Provides standardized CRUD operations for custom user types and permissions.                                                                                                                  |
| **`notificationService`** | Notifications and Preferences    | Provides methods for listing, marking, and deleting user notifications. Manages user preference settings for different notification types and topics.                                         |
| **`nodeService`**         | Node/Entity Management           | Provides CRUD and list operations for generic graph nodes, including contact information and metadata.                                                                                        |
| **`edgeService`**         | Edge/Relationship Management     | Provides CRUD and list operations for relationships (edges) between nodes.                                                                                                                    |
| **`oauthService`**        | OAuth integrations               | Provides CRUD operations for OAuth integrations and manages tokens (load, save, delete) for connected third-party services.                                                                   |
| **`cloudinaryService`**   | Image Uploads                    | Dedicated service for uploading user and account images to the configured Cloudinary instance.                                                                                                |
| **`templateService`**     | Template Management              | Provides CRUD operations for managing templates.                                                                                                                                              |

The package also exports **`apiErrorUtils`**, which reads the `ApiError` body of a failed request and recognizes the
failures a flow answers by asking the person for more (see [Invitations, joins and recovery](#3-invitations-joins-and-recovery)).

For an app with `app-stack`'s v3 controllers there are `authServiceV3`, `loginServiceV3`, `accountServiceV3`,
`profileServiceV3`, `userServiceV3`, `invitationServiceV3` and `notificationServiceV3` (see [v3 services](#4-v3-services)).

-----

## ⚙️ Peer Dependencies

This library is designed to work within the Milesoft ecosystem and relies on the following packages (which you must
install alongside this one):

| Package                          | Purpose                                                                       |
|:---------------------------------|:------------------------------------------------------------------------------|
| `@milesoft/typescript-constants` | Provides keys for JWT and temporary password storage.                         |
| `@milesoft/typescript-utils`     | Provides `storageUtils` for browser storage and `stringUtils` for JWT checks. |
| `axios` & `axios-retry`          | The underlying HTTP client and its robust retry logic.                        |

-----

## 🚀 Installation

Install the service package and its required peer dependencies:

```bash
# Install the core service package
npm install @milesoft/typescript-services

# Install peer dependencies
npm install @milesoft/typescript-constants @milesoft/typescript-utils axios axios-retry
```

-----

## 💡 Usage

### 1\. Initialization (Required)

Before making any requests, the service objects **must be initialized** to configure the base URL, timeouts, and error
handling. It's recommended to do this once at application startup.

**Note:** `userService` and other services rely on `authService` for its configured `axios` instance.

```typescript
import {authService, userService, accountService, invitationService, cloudinaryService, templateService} from "@milesoft/typescript-services";

// Define unauthenticated handler
const handleUnauthenticated = () => {
    // Redirect user to login page, clear state, etc.
    authService.clearAuthToken();
    window.location.href = '/login';
};

// Required utilities for data formatting
const myAppUserUtils = {
    sanitizeUser: (user) => { /* ... */
    },
    sanitizeProfile: (profile) => { /* ... */
    },
};

const myAppAccountUtils = {
    sanitizeAccount: (account) => { /* ... */
    },
};

// 1. Initialize Auth Service (Must be first)
authService.init({
    version: 1,
    baseUrl: 'https://api.yourdomain.com',
    timeout: 30000,
    retries: 3,
    onUnauthenticated: handleUnauthenticated,
});

// 2. Initialize other services
accountService.init({
    version: 1,
    baseUrl: 'https://api.yourdomain.com',
    accountUtils: myAppAccountUtils,
    userUtils: myAppUserUtils,
});

userService.init({
    version: 1,
    baseUrl: 'https://api.yourdomain.com',
    userUtils: myAppUserUtils,
});

invitationService.init({
    version: 1,
    baseUrl: 'https://api.yourdomain.com',
    accountUtils: myAppAccountUtils,
    userUtils: myAppUserUtils,
});

typeService.init({
    version: 1,
    baseUrl: 'https://api.yourdomain.com',
});

notificationService.init({
    version: 1,
    baseUrl: 'https://api.yourdomain.com',
    notificationTypes: {
        'new_user': {role: 'ROLE_ADMIN', description: 'Someone signed up', delivery: 'App'},
        // ... other types
    },
    topicTypes: {
        'announcement': {role: 'ROLE_USER', description: 'Something interesting happened', delivery: 'App'},
        // ... other topics
    }
});

nodeService.init({
    version: 1,
    baseUrl: 'https://api.yourdomain.com',
});

edgeService.init({
    version: 1,
    baseUrl: 'https://api.yourdomain.com',
});

oauthService.init({
    version: 1,
    baseUrl: 'https://api.yourdomain.com',
});

cloudinaryService.init({
    cloudinaryId: 'your-cloudinary-cloud-name', // e.g., 'milesoft'
});

templateService.init({
    version: 1,
    baseUrl: 'https://api.yourdomain.com',
});
```

### 2\. Making Requests

All service methods utilize standardized success and failure callback patterns.

```typescript
// --- Example: Getting the logged-in user ---
authService.getLoggedInUser(
    (user) => {
        console.log("Logged-in user:", user.email);
    },
    (error) => {
        console.error("Failed to fetch user:", error.message);
    }
);

// --- Example: Creating a new Type Entity ---
const newTypeData: Partial<Type> = {
    title: "New Role",
    description: "A description of the role.",
    roles: ["admin", "editor"],
};

typeService.createType(
    newTypeData,
    (createdType) => {
        console.log("Type created with ID:", createdType.id);
    },
    (error) => {
        console.error("Type creation failed:", error);
    }
);

// --- Example: Marking notifications as read ---
notificationService.markAsRead(
    ["id-1", "id-2"],
    (ids) => {
        console.log(`Successfully marked ${ids.length} notifications as read.`);
    },
    (error) => {
        console.error("Failed to mark notifications as read:", error);
    }
);

// --- Example: Creating a new Node Entity ---
const newNodeData: Partial<Node> = {
    firstName: "John",
    lastName: "Doe",
    emails: [{label: "Work", value: "john@work.com"}],
};

nodeService.createNode(
    newNodeData,
    (createdNode) => {
        console.log("Node created with ID:", createdNode.id);
    },
    (error) => {
        console.error("Node creation failed:", error);
    }
);

// --- Example: Creating an Edge (relationship) between two Nodes ---
const newEdgeData: Partial<Edge> = {
    sourceNodeId: "node-123",
    targetNodeId: "node-456",
    category: "WorksWith",
    label: "Colleague",
};

edgeService.createEdge(
    newEdgeData,
    (createdEdge) => {
        console.log("Edge created from", createdEdge.sourceNodeId, "to", createdEdge.targetNodeId);
    },
    (error) => {
        console.error("Edge creation failed:", error);
    }
);

// --- Example: Listing available OAuth integrations ---
oauthService.listIntegrations(
    null, // No cursor (first page)
    10,
    (integrationList: OauthIntegrationList) => {
        console.log(`Found ${integrationList.integrations.length} integrations.`);
    },
    (error) => {
        console.error("Failed to list integrations:", error);
    }
);

// --- Example: Saving tokens after a successful OAuth flow ---
oauthService.saveTokens(
    "slack-integration-id",
    "authorization-code-from-url",
    { installationId: "i-12345" }, // Optional metadata
    () => {
        console.log("Tokens saved successfully.");
    },
    (error) => {
        console.error("Failed to save tokens:", error);
    }
);

// --- Example: Uploading an image ---
const imageFile: File = new File(["..."], "logo.png");  // Assume you have a file object
const accountId: string = "a1b2c3d4e5f6";

cloudinaryService.uploadAccountImage(
    accountId,
    imageFile,
    (secureUrl) => {
        console.log("Image uploaded to:", secureUrl);
    },
    (error) => {
        console.error("Image upload failed:", error);
    }
);

// --- Example: Creating a new Template ---
const newTemplateData: Partial<Template> = {
    title: "New Template",
    body: "The content of the template.",
};

templateService.createTemplate(
    newTemplateData,
    (createdTemplate) => {
        console.log("Template created with ID:", createdTemplate.id);
    },
    (error) => {
        console.error("Template creation failed:", error);
    }
);
```

### 3\. Invitations, joins and recovery

These calls need an app built on `app-stack` 3.5.0 or later, with its invitation, join, profile, auth and user
controllers mapped to the paths below and their security rules in place. Peek's `maskedEmail` and `existingUser`,
accepting with an existing person's password or with Google, and the error codes need app-stack 3.6.0 or later.

| Call | Endpoint | Who |
|:--|:--|:--|
| `invitationService.listInvitations(cursor, limit, ...)` | `GET /api/v1/invitation/list` | ADMIN |
| `invitationService.createInvitation(invitation, ...)` | `POST /api/v1/invitation/` | ADMIN |
| `invitationService.resendInvitation(invitationId, ...)` | `POST /api/v1/invitation/{id}/resend` | ADMIN |
| `invitationService.cancelInvitation(invitationId, ...)` | `DELETE /api/v1/invitation/{id}` | ADMIN |
| `invitationService.peekInvitation(token, ...)` | `POST /api/v1/invitation/peek` | anyone with the token |
| `invitationService.acceptInvitation(accept, ...)` | `POST /api/v1/invitation/accept` | the invited person, with a new name and password, their own password, or Google; signs them in |
| `invitationService.acceptInvitationSignedIn(token, ...)` | `POST /api/v1/invitation/acceptSignedIn` | the signed-in invited person |
| `accountService.joinAccountStart(start, ...)` | `POST /api/v1/account/join/start` | anyone; a verified Google sign-in signs them in |
| `accountService.joinAccountVerify(verify, ...)` | `POST /api/v1/account/join/verify` | anyone with the code; signs them in |
| `accountService.joinAppStart(start, ...)` | `POST /api/v1/app/join/start` | anyone; a verified Google sign-in signs them in |
| `accountService.joinAppVerify(verify, ...)` | `POST /api/v1/app/join/verify` | anyone with the code; signs them in |
| `userService.verifyEmail(verify, ...)` | `POST /api/v1/profile/email/verify` | USER |
| `authService.recoverAccount(token, password, ...)` | `POST /api/v1/auth/recoverAccount` | anyone with the token; signs them in |
| `userService.saveMembership(userId, membership, ...)` | `PUT /api/v1/user/{id}/membership` | ADMIN |

The calls that sign a person in store the access token from the response's `Authorization` header, as
`authService.userLogin` does. Tokens from emailed links travel in the request body, never the URL.

```typescript
// --- An ADMIN invites someone ---
invitationService.createInvitation(
    {email: "pat@example.com", firstName: "Pat", roles: ["USER"]},
    (invitation) => console.log("Invited", invitation.email, "until", invitation.expires),
    (error) => console.error("Invitation failed:", error)
);

// --- The invitation's link opens the accept page with its token ---
invitationService.peekInvitation(token, (peek) => {
    console.log(`Join ${peek.accountName} in ${peek.appTitle} as ${peek.maskedEmail}`);
    // peek.existingUser: ask for their own password; otherwise for a name and a new password
}, onFailure);

// A person new to Milesoft: name and a new password.
invitationService.acceptInvitation({token, firstName, lastName, password}, onSignedIn, onFailure);

// An existing person (peek.existingUser): their own password, checked like a sign-in ("incorrect password" on a wrong
// one, with the same lockout). It works in an app they have no account in yet, which they couldn't sign in to.
invitationService.acceptInvitation({token, password}, onSignedIn, onFailure);

// Either, with a Google sign-in instead: Google's verified email must be the invited one.
invitationService.acceptInvitation({token, google: {token: googleIdToken}}, onSignedIn, (error) => {
    if (apiErrorUtils.isInvitationWrongEmail(error)) {
        // this Google account's email isn't the invited one
    } else if (apiErrorUtils.isGoogleLinkedToAnotherUser(error)) {
        // this Google account belongs to someone else
    }
});

// Already signed in: accept as the signed-in person, whose email must be the invited one.
invitationService.acceptInvitationSignedIn(token, ({account, user}) => {
    // joined the account
}, (error) => {
    if (apiErrorUtils.isInvitationWrongEmail(error)) {
        // signed in as another email: sign out and accept with the invited email's password
    }
});

// --- Joining an account in two steps: the email first, then the emailed code ---
// A multi-tenant app sends the account's join code; a single-tenant app sends only the email (or google).
accountService.joinAccountStart({code: joinCode, email}, (started) => {
    if (started.codeSent) {
        // ask for the 6-digit code
    } else {
        // a verified Google sign-in joined at once: started.account and started.user are set
    }
}, onFailure);

accountService.joinAccountVerify({email, code}, (joined) => {
    // signed in: joined.account and joined.user
}, (error) => {
    if (apiErrorUtils.isEmailCodeNeedsPassword(error)) {
        // a person new to Milesoft: ask for a name and password, then verify again with the same code
        // accountService.joinAccountVerify({email, code, firstName, lastName, password}, ...)
    }
});

// The emailed link carries a token instead: verify with {token} (and the name and password from a new person).
// accountService.joinAppStart({account: {name: "Acme"}, email}, ...) and joinAppVerify(...) create a new account
// the same way, with the person as its ADMIN.

// --- Confirming an email change ---
// saveProfile with a new email keeps `email` and puts the new address in `pendingEmail` until it is confirmed.
userService.verifyEmail({code}, (profile) => console.log("Email is now", profile.email), onFailure);

// --- Undoing an email or phone change from the link in its notice ---
authService.recoverAccount(token, newPassword, (recovered) => {
    if (recovered.accounts.length > 0) {
        // several accounts: sign in to one with authService.userLogin(recovered.email, newPassword, accountId, ...)
    } else {
        // signed in (or nothing to sign in to)
    }
}, onFailure);

// --- An ADMIN changes a member's roles, type and account settings ---
userService.saveMembership(userId, {roles: ["USER", "ADMIN"], typeId, settings}, onSaved, onFailure);
```

`apiErrorUtils.getApiError(error)` returns the failed request's body (`errorCode`, `message`, `status`,
`fieldErrors`), `apiErrorUtils.getErrorCode(error)` its `errorCode`, and `apiErrorUtils.getReason(error)` the reason a
400 gives for what was wrong with the request (its `fieldErrors.error`).

| Helper | Error code | When |
|:--|:--|:--|
| `isEmailCodeNeedsPassword(error)` | `EMAIL_CODE_NEEDS_PASSWORD` | a join's verify step from a person new to Milesoft without a name and password |
| `isSignInToAcceptInvitation(error)` | `INVITATION_SIGN_IN` | `acceptInvitation` from an existing person with neither their password nor Google |
| `isInvitationWrongEmail(error)` | `INVITATION_WRONG_EMAIL` | `acceptInvitationSignedIn` signed in as another email; `acceptInvitation` with a Google account whose verified email isn't the invited one |
| `isGoogleLinkedToAnotherUser(error)` | `GOOGLE_LINKED_TO_ANOTHER_USER` | a Google sign-in whose Google account is linked to another user |
| `isAlreadyInAccount(error)` | `ALREADY_IN_ACCOUNT` | `invitationService.createInvitation` for an email that already belongs to a member of the account |
| `isUnknownRole(error)` | `UNKNOWN_ROLE` | a grant that names a role that is neither the platform's nor the app's own (`unknown role: <name>`); a known role the caller lacks answers "may only grant roles you possess", with no code |
| `isSettingsOwnedByPerson(error)` | `SETTINGS_OWNED_BY_PERSON` | an admin or the app's robot wrote a member's settings after the app set `memberSettingsMigrated`, or an admin sent settings in a user update; only the person writes their own settings, so write the member's `metadata` instead |

Each matches a 400 by its error code. A 400 without one (an API that sends no error codes) is matched by its reason
instead, except `INVITATION_WRONG_EMAIL`, whose reason is the same as an invalid or expired token's, and
`SETTINGS_OWNED_BY_PERSON`, which has no reason of its own.

These calls are deprecated. `userService.saveUser` keeps working: use `userService.saveMembership` for a member's
roles, type and account settings; their name, email, phone and image are theirs to change, through
`userService.saveProfile`. The platform no longer serves the others, which fail: `userService.createUser` (use
`invitationService.createInvitation`), `userService.reinviteUser` (use `invitationService.resendInvitation`) and the
one-step `accountService.joinAccount` (use `joinAccountStart`, then `joinAccountVerify`).

### 4\. v3 services

These call an app's v3 controllers (`app-stack` 3.23.0 or later, mapped at `/api/v3/<resource>` with their security
rules). Their types mirror those controllers' bodies (`UserV3`, `ProfileV3`, `MyAccountV3` and so on), and records are
answered as the server sends them, without `AccountUtils`, `UserUtils` or configured notification types.

Initialize `authService` first: the v3 services use its interceptors, which store and send the access token. Sign in
and out through `authServiceV3`.

```typescript
const config = {version: 3, baseUrl: "https://api.yourdomain.com", timeout: 30000, retries: 3};

authService.init({...config, onUnauthenticated: handleUnauthenticated});
authServiceV3.init(config);
accountServiceV3.init(config);
profileServiceV3.init(config);
userServiceV3.init(config);
// likewise loginServiceV3, invitationServiceV3 and notificationServiceV3
```

| Service | Calls, under `/api/v3` |
|:--|:--|
| `authServiceV3` | `getLoggedInUser` `GET auth/`, `logout` `POST auth/logout`, `userLogin` `POST auth/user`, `googleLogin` `POST auth/google`, `welcomeLogin` `POST auth/welcome`, `forgotPassword` `POST auth/forgot`, `recoverPassword` `PUT auth/recover`, `recoverAccount` `POST auth/recoverAccount`, `changePassword` `PUT auth/password`, `linkGoogle` `POST auth/linkGoogle`, `findAccounts` `GET auth/accounts`, `switchAccounts` `PUT auth/switch`; mobile-only: `simpleLogin` `POST auth/simple`, `requestLinkCode` `POST auth/requestLinkCode`, `submitLinkCode` `POST auth/submitLinkCode`, `linkInstallation` `POST auth/linkInstallation` |
| `loginServiceV3` | `delta` `GET login/delta` (ADMIN), `record` and `recordLoginIfNecessary` `POST login/` |
| `accountServiceV3` | `loadAccount` `GET account/`, `patchAccount` `PATCH account/` (ADMIN), `joinAccountStart` and `joinAccountVerify` `POST account/join/start` and `verify`, `joinAdditionalAccount` `PUT account/joinAdditional`, `joinAppStart` and `joinAppVerify` `POST app/join/start` and `verify`, `loadAppVersion` `GET app/version`, `loadAds` `GET app/ads` |
| `profileServiceV3` | `loadProfile` `GET profile/`, `patchProfile` `PATCH profile/`, `verifyEmail` `POST profile/email/verify`, `acceptEula` `POST profile/eula`, `deleteSelf` `DELETE profile/gdpr` |
| `userServiceV3` | `delta` `GET user/delta`, `load` `POST user/load`, `listAdmins` `GET user/admins` (ADMIN), `listRemoved` `GET user/removed` (ADMIN), `find` `GET user/find`, `patchUser` `PATCH user/{id}/`, `softDeleteUser` and `hardDeleteUser` `DELETE user/{id}/soft` and `hard` |
| `invitationServiceV3` | `delta` `GET invitation/delta`, `load` `POST invitation/load`, `createInvitation` `POST invitation/`, `resendInvitation` `POST invitation/{id}/resend`, `cancelInvitation` `DELETE invitation/{id}/` (all ADMIN), `peekInvitation` `POST invitation/peek`, `acceptInvitation` `POST invitation/accept`, `acceptInvitationSignedIn` `POST invitation/acceptSignedIn` |
| `notificationServiceV3` | `delta` `GET notification/delta`, `load` `POST notification/load`, `markAsRead` `POST notification/markAsRead`, `deleteNotification` `DELETE notification/{id}/`, `deleteNotifications` `POST notification/bulkDelete`, `loadPreferences` `GET notification/preferences`, `patchPreferences` `PATCH notification/preferences` |

Who may call each is the app's `SecurityConfig`; the roles above are the app templates'.

#### Sign-in results

A sign-in answers a `LoginResult`; narrow on its `status`.

```typescript
authServiceV3.userLogin(email, password, null, (result) => {
    switch (result.status) {
        case "SignedIn":
            // the access token is stored
            break;
        case "ChooseAccount":
            // nobody is signed in yet: let them pick one of result.accounts and sign in again with its id
            break;
        case "NotSignedIn":
            break;
    }
}, onFailure);
```

#### Delta sync

`delta(cursor, limit, ...)` answers one page of what changed since the cursor: `updated`, `deleted` (ids), the next
`cursor`, `hasMore` and `resync`. `deltaUtils.loadAll` follows the pages until `hasMore` is false, and calls its failure
callback when the server would keep it asking forever.

```typescript
deltaUtils.loadAll(userServiceV3.delta, storedCursor, 100, (delta) => {
    // resync: the stored cursor was refused, and `updated` is the whole list
    const users = delta.resync ? new Map() : storedUsers;
    delta.updated.forEach(user => users.set(user.id, user));
    delta.deleted.forEach(id => users.delete(id));
    // keep users and delta.cursor
}, onFailure);
```

#### Partial saves

A PATCH changes only what it is given: a field left out keeps its value. Where a field's type allows `null`, `null`
clears it. `settings` and `metadata` merge key by key, and a null or blank value removes its key.

```typescript
profileServiceV3.patchProfile({phone: null, settings: {theme: "dark"}}, onSaved, onFailure);
userServiceV3.patchUser(userId, {roles: {add: ["ADMIN"]}, metadata: {team: "blue"}}, onSaved, onFailure);

// preferences: a null delivery or topic removes its key, and a null map every key
notificationServiceV3.patchPreferences({topics: {announcement: false}, messagingToken: null}, onSaved, onFailure);
```
