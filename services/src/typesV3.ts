import type {
    AuthUser,
    DeliveryType,
    GoogleSignIn,
    InvitationStatus,
    NewAccount,
    NotificationState,
} from "./types";

// The bodies of an app's v3 controllers (app-stack 3.23.0). A field typed `| null` may come as null; dates are ISO 8601
// strings, and `birthday` is `yyyy-MM-dd`.

// delta sync

/**
 * One page of changes since a cursor: the records changed, the ids deleted and the cursor to send next. Ask again while
 * `hasMore`. With `resync`, drop the stored list and start again with no cursor.
 */
export interface Delta<T> {
    updated: T[];
    deleted: string[];
    cursor: string;
    hasMore: boolean;
    resync: boolean;
}

// accounts

export type AccountStatus =
    | "Active"
    | "Disabled";

export interface BrandingV3 {
    logoUrl?: string | null;
    logoContainsName: boolean;
    primaryColor: string;
    secondaryColor: string;
}

/**
 * An account as sign-ins and joins answer it.
 */
export interface AccountV3 {
    id: string;
    status: AccountStatus;
    name: string;
    website?: string | null;
    branding: BrandingV3;
    created: string;
    updated: string;
}

/**
 * The caller's own account. `code` is its join code.
 */
export interface MyAccountV3 extends AccountV3 {
    code?: string | null;
    settings: Record<string, any>;
}

/**
 * A partial save of the caller's account (ADMIN): a field left out keeps its value. `website: null` and `logoUrl: null`
 * clear; `name` and the colors can't be null or blank. `settings` merge key by key, and a null or blank value removes
 * its key.
 */
export interface PatchMyAccount {
    name?: string;
    website?: string | null;
    allowJoin?: boolean;
    logoUrl?: string | null;
    logoContainsName?: boolean;
    primaryColor?: string;
    secondaryColor?: string;
    settings?: Record<string, any>;
}

export interface AccountUserV3 {
    account: AccountV3;
    user: UserV3;
}

/**
 * The first step of creating an account: its details and the email only, or a Google sign-in. Exactly one of `email`
 * and `google` is set.
 */
export interface JoinAppStartV3 {
    account: Omit<NewAccount, "branding"> & {branding?: BrandingV3};
    email?: string;
    google?: GoogleSignIn;
}

/**
 * What a join's first step did. For an email, `codeSent` is true and nothing else is set. For a Google sign-in whose
 * email Google verified, the join is done: `account` and `user` are set and the person is signed in.
 */
export interface JoinStartedV3 {
    codeSent: boolean;
    account?: AccountV3 | null;
    user?: UserV3 | null;
}

// app

export interface AppVersion {
    major: number;
    minor: number;
    patch: number;
}

export interface Ad {
    appId: string;
    imageUrl: string;
    clickUrl: string;
}

// sign-in

export interface AuthUserV3 extends AuthUser {
    proxy?: AuthUser | null;
}

export type LoginStatus =
    | "SignedIn"
    | "ChooseAccount"
    | "NotSignedIn";

/**
 * What a sign-in did; narrow on `status`. `SignedIn`: the access token is stored and `accounts` is empty.
 * `ChooseAccount`: nobody is signed in yet; sign in again with the `id` of one of `accounts`. `NotSignedIn`: nobody is
 * signed in and there is nothing to choose.
 */
export type LoginResult =
    | {status: "SignedIn", accounts: AccountV3[]}
    | {status: "ChooseAccount", accounts: AccountV3[]}
    | {status: "NotSignedIn", accounts: AccountV3[]};

/**
 * An undone email or phone change: the restored email, which the person signs in with, and what became of the
 * sign-in (narrow on `status`, as for `LoginResult`).
 */
export type RecoveredAccountV3 = LoginResult & {email?: string | null};

/**
 * What linking a device's user to another did (mobile-only apps).
 */
export interface LinkedUser {
    linkedId: string;
    deletedId: string;
}

/**
 * Names the account to link to, by its alias or its phone number; one of them is set.
 */
export interface LinkCodeRequest {
    alias?: string;
    phone?: string;
}

export interface SubmitLinkCode extends LinkCodeRequest {
    code: string;
}

// users

export interface UserV3 {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    alias?: string | null;
    email?: string | null;
    phone?: string | null;
    imageUrl?: string | null;
    birthday?: string | null;
    typeId?: string | null;
    pending: boolean;
    roles: string[];
    settings: Record<string, any>;
    metadata: Record<string, any>;
    created: string;
    updated: string;
}

export interface RemovedUsers {
    users: UserV3[];
    cursor?: string | null;
}

/**
 * A change to what the account holds about a member (ADMIN): a field left out keeps its value. `typeId: null` removes
 * the type; `roles` adds and removes; `metadata` and `settings` merge key by key, and a null or blank value removes its
 * key. A member's settings are theirs: an ADMIN sending them gets a 400.
 */
export interface PatchUser {
    typeId?: string | null;
    roles?: {add?: string[], remove?: string[]};
    settings?: Record<string, any>;
    metadata?: Record<string, any>;
}

export interface ProfileV3 {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    alias?: string | null;
    email: string;
    // the new address of an email change waiting for its code (profileServiceV3.verifyEmail)
    pendingEmail?: string | null;
    phone?: string | null;
    imageUrl?: string | null;
    birthday?: string | null;
    google: boolean;
    temporary: boolean;
    settings: Record<string, any>;
    // the account's, about the person: read-only to them
    metadata: Record<string, any>;
    eula?: string | null;
    created: string;
    updated: string;
}

/**
 * A partial save of the signed-in person's profile: a field left out keeps its value. A null `firstName`, `lastName`,
 * `alias`, `phone` or `imageUrl` clears it. A changed `email` waits for its code and can't be blank. A birthday can't be
 * cleared. `settings` merge key by key, and a null or blank value removes its key.
 */
export interface PatchProfile {
    firstName?: string | null;
    lastName?: string | null;
    alias?: string | null;
    email?: string;
    phone?: string | null;
    imageUrl?: string | null;
    birthday?: string;
    settings?: Record<string, any>;
}

// invitations

/**
 * Invites an email into the caller's account, with the roles (at least one), type and metadata it joins with.
 */
export interface CreateInvitationV3 {
    email: string;
    firstName?: string;
    lastName?: string;
    roles: string[];
    typeId?: string;
    metadata?: Record<string, any>;
}

export interface InvitationV3 {
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    roles: string[];
    typeId?: string | null;
    metadata: Record<string, any>;
    inviterId: string;
    status: InvitationStatus;
    expires: string;
    sends: number;
    lastSent?: string | null;
    created: string;
    updated: string;
}

// logins

export interface LoginV3 {
    id: string;
    userId: string;
    created: string;
    updated: string;
}

// notifications

export interface NotificationV3 {
    id: string;
    type: string;
    mail: boolean;
    state: NotificationState;
    title: string;
    description: string;
    gotoUrl?: string | null;
    metadata: Record<string, any>;
    created: string;
    updated: string;
}

export interface PreferencesV3 {
    messagingToken?: string | null;
    deliveries: Record<string, DeliveryType>;
    topics: Record<string, boolean>;
}

/**
 * A change to the notification preferences: what is left out keeps its value. A null or blank `messagingToken` clears
 * it. `deliveries` and `topics` merge key by key: a null value removes its key, and a null map every key.
 */
export interface PatchPreferences {
    messagingToken?: string | null;
    deliveries?: Record<string, DeliveryType | null> | null;
    topics?: Record<string, boolean | null> | null;
}
