// auth

export interface AuthUser {
    appId: string;
    accountId: string;
    userId: string;
    email: string;
    roles: string[];
}

export interface LoginResponse {
    accounts?: Account[];
    cursor?: string;
}

/**
 * An undone email or phone change: the restored email, which the person signs in with. With one account of theirs in
 * the app they are signed in and `accounts` is empty; with several, `accounts` lists them, to sign in to one with the
 * new password.
 */
export interface RecoveredAccount {
    email?: string;
    accounts: Account[];
}

export interface Login {
    userId: string;
    created: string;
    updated: string;
}

export interface LoginList {
    users: Login[];
    cursor?: string;
}

// account

export interface Branding {
    logoUrl?: string;
    logoContainsName: boolean;
    primaryColor: string;
    secondaryColor: string;
}

export interface Account {
    id: string;
    name: string;
    website?: string;
    branding: Branding;
    allowJoin: boolean;
    code?: string;
    created: string;
    modified: string;
    settings: Record<string, any>;
    decorations: Record<string, any>;
}

/**
 * @deprecated a two-step join takes the person's name and password in `VerifyJoin`, after the emailed code.
 */
export interface JoinUser {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    password: string;
}

/**
 * @deprecated used by the deprecated one-step `accountService.joinAccount`; use `JoinAccountStart` (or
 * `JoinAccountSingleTenantStart`) with `accountService.joinAccountStart`, then `VerifyJoin` with
 * `accountService.joinAccountVerify`.
 */
export interface Join {
    user?: JoinUser;
    google?: string;
    code: string;
}

export interface AccountUser {
    account: Account;
    user: User;
}

export interface AccountUtils {
    sanitizeAccount: (account: Account) => void;
}

// joins

/**
 * A Google sign-in: the ID token Google's sign-in gave the web page.
 */
export interface GoogleSignIn {
    token: string;
}

/**
 * The first step of joining an account with its join code (a multi-tenant app): the email only, or a Google sign-in.
 * Exactly one of `email` and `google` is set.
 */
export interface JoinAccountStart {
    code: string;
    email?: string;
    google?: GoogleSignIn;
}

/**
 * The first step of joining a single-tenant app's account, whose join code the app supplies: the email only, or a
 * Google sign-in. Exactly one of `email` and `google` is set.
 */
export interface JoinAccountSingleTenantStart {
    email?: string;
    google?: GoogleSignIn;
}

/**
 * The account a person creates by joining the app.
 */
export interface NewAccount {
    name: string;
    website?: string;
    branding?: Branding;
    allowJoin?: boolean;
    settings?: Record<string, any>;
}

/**
 * The first step of creating an account: its details and the email only, or a Google sign-in. Exactly one of `email`
 * and `google` is set.
 */
export interface JoinAppStart {
    account: NewAccount;
    email?: string;
    google?: GoogleSignIn;
}

/**
 * What a join's first step did. For an email, `codeSent` is true and nothing else is set, whoever the email belongs
 * to. For a Google sign-in whose email Google verified, the join is done: `account` and `user` are set and the person
 * is signed in.
 */
export interface JoinStarted {
    codeSent: boolean;
    account?: Account;
    user?: User;
}

/**
 * The second step of a join: the emailed code with the email it went to, or the token from the email's link. A person
 * new to Milesoft also gives a name and password; without them the call fails with a 400 that
 * `apiErrorUtils.isEmailCodeNeedsPassword` recognizes, and the code stays unused.
 */
export interface VerifyJoin {
    email?: string;
    code?: string;
    token?: string;
    firstName?: string;
    lastName?: string;
    password?: string;
}

// invitations

export type InvitationStatus =
    | "Open"
    | "Accepted"
    | "Cancelled"
    | "Expired";

/**
 * Invites an email into the caller's account, with the roles, type and settings it joins with.
 */
export interface CreateInvitation {
    email: string;
    firstName?: string;
    lastName?: string;
    roles: string[];
    typeId?: string;
    settings?: Record<string, any>;
}

export interface Invitation {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    roles: string[];
    typeId?: string;
    settings: Record<string, any>;
    inviterId: string;
    status: InvitationStatus;
    expires: string;
    sends: number;
    lastSent?: string;
    created: string;
    updated: string;
}

export interface InvitationList {
    invitations: Invitation[];
    cursor?: string;
}

/**
 * What an open invitation invites to, for the accept page to show: the app, the account, the invited email masked
 * (`j***@example.com`), and whether that email already has a Milesoft user (`existingUser`), who accepts with their
 * own password rather than a new one.
 */
export interface InvitationPeek {
    appId: string;
    appTitle: string;
    accountId: string;
    accountName: string;
    expires: string;
    maskedEmail: string;
    existingUser: boolean;
}

/**
 * Accepts an invitation: the token from the invitation's link, with exactly one of
 * - `firstName`, `lastName` and `password`: a person new to Milesoft (peek's `existingUser` is false);
 * - `password` alone: an existing person's own password, checked like a sign-in (a wrong one fails with a 400
 *   "incorrect password", with the same lockout);
 * - `google`: a Google sign-in, for either; Google's verified email must be the invited one.
 */
export interface AcceptInvitation {
    token: string;
    firstName?: string;
    lastName?: string;
    password?: string;
    google?: GoogleSignIn;
}

// users

export interface User {
    id: string;
    firstName?: string;
    lastName?: string;
    email: string;
    phone?: string;
    imageUrl?: string;
    pending?: boolean;
    typeId?: string;
    roles: string[];
    created: string;
    updated: string;
    types: Record<string, boolean>;
    settings: Record<string, any>;
    decorations: Record<string, any>;
}

export interface Profile {
    id: string;
    firstName?: string;
    lastName?: string;
    email: string;
    // the new address of an email change waiting for its code (userService.verifyEmail)
    pendingEmail?: string;
    phone?: string;
    imageUrl?: string;
    google?: boolean;
    temporary?: boolean;
    created: string;
    updated: string;
    settings: Record<string, any>;
    decorations: Record<string, any>;
}

export interface UserList {
    users: User[];
    cursor?: string;
}

/**
 * A member's place in the caller's account: their roles, type and account settings. Their name, email and other
 * person fields are theirs to change through their profile.
 */
export interface Membership {
    roles: string[];
    typeId?: string;
    settings?: Record<string, any>;
}

/**
 * Proves an email change: the code sent to the new address, or the token from its link. One of them is set.
 */
export interface VerifyEmail {
    code?: string;
    token?: string;
}

export interface UserUtils {
    sanitizeUser: (user: User) => void;
    sanitizeProfile: (profile: Profile) => void;
}

// types

export interface Type {
    id: string;
    title: string;
    description?: string;
    roles: string[];
    created: string;
    updated: string;
}

export interface TypeList {
    types: Type[];
    cursor?: string;
}

// nodes

export interface LabeledString {
    label: string;
    value: string;
}

export interface LabeledAddress {
    label: string;
    line1?: string;
    line2?: string;
    locality?: string;
    region?: string;
    postalCode?: string;
    country?: string;
}

export interface Node {
    id: string;
    imageUrl?: string;
    firstName?: string;
    lastName?: string;
    phones: LabeledString[];
    emails: LabeledString[];
    urls: LabeledString[];
    addresses: LabeledAddress[];
    dates: LabeledString[];
    others: LabeledString[];
    tags: string[];
    created: string;
    updated: string;
    metadata: Record<string, any>;
    decorations: Record<string, any>;
}

export interface NodeList {
    nodes: Node[];
    cursor?: string;
}

// edges

export interface Edge {
    id: string;
    sourceNodeId: string;
    targetNodeId: string;
    category: string;
    label: string;
    created: string;
    updated: string;
    metadata: Record<string, any>;
    decorations: Record<string, any>;
}

export interface EdgeList {
    edges: Edge[];
    cursor?: string;
}

// notifications

export type DeliveryType =
    | "None"
    | "Mobile"
    | "App"
    | "Email"
    | "Sms";

export type NotificationState =
    | "New"
    | "Read";

export interface Notification {
    id: string;
    type: string;
    mail: boolean;
    state: NotificationState;
    title: string;
    description?: string;
    gotoUrl?: string;
    metadata?: Record<string, any>;
    created: string;
    updated: string;
}

export interface NotificationList {
    notifications: Notification[];
    cursor?: string;
}

export interface NotificationType {
    role: string | null;
    description: string;
    delivery: DeliveryType;
}

export interface TopicType {
    role: string | null;
    description: string;
    subscribed: boolean;
}

export interface Preferences {
    messagingToken: string | null;
    deliveries: Record<string, DeliveryType>;
    topics: Record<string, boolean>;
}

// oauth

export type Environment =
    | "Sand"
    | "Prod";

export type OauthType =
    | "Account"
    | "User";

export interface OauthParameter {
    key: string;
    value: string;
}

export interface OauthIntegration {
    id: string;
    title: string;
    authUrl: string;
    tokenUrl: string;
    redirectUrl: string;
    clientId: string;
    scope: string;
    type: OauthType;
    environment: Environment;
    ephemeral: boolean;
    parameters: OauthParameter[];
    created: string;
    updated: string;
}

export interface OauthIntegrationList {
    integrations: OauthIntegration[];
    cursor?: string;
}

export interface OauthTokens {
    integrationId: string;
    accessToken: string;
    expiresAt: string;
    created: string;
    updated: string;
    metadata?: Record<string, any>;
}

export interface OptionalOauthTokens {
    tokens?: OauthTokens;
}

// errors

/**
 * The body of a failed request. A 400 that says what was wrong with the request carries the reason in
 * `fieldErrors.error`; a failed validation names each field in `fieldErrors`.
 */
export interface ApiError {
    errorCode?: string;
    message?: string;
    status: number;
    timestamp?: string;
    fieldErrors?: Record<string, string>;
}

// cloudinary

export interface ImageType {
    preset: string;
    prefix: string;
}

// templates

export interface Template {
    id: string;
    name: string;
    content: string;
    extra?: Record<string, string>;
    order: number;
    metadata?: Record<string, any>;
    created: string;
    updated: string;
}

export interface TemplateList {
    templates: Template[];
    cursor?: string;
}
