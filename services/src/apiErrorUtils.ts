import type {ApiError} from "./types";

/**
 * The error codes (`ApiError.errorCode`) of the failures a flow answers by asking the person for more, or by telling
 * them what to do instead.
 */
const ERROR_EMAIL_CODE_NEEDS_PASSWORD = "EMAIL_CODE_NEEDS_PASSWORD";
const ERROR_INVITATION_SIGN_IN = "INVITATION_SIGN_IN";
const ERROR_INVITATION_WRONG_EMAIL = "INVITATION_WRONG_EMAIL";
const ERROR_GOOGLE_LINKED_TO_ANOTHER_USER = "GOOGLE_LINKED_TO_ANOTHER_USER";
const ERROR_ALREADY_IN_ACCOUNT = "ALREADY_IN_ACCOUNT";
const ERROR_UNKNOWN_ROLE = "UNKNOWN_ROLE";
const ERROR_SETTINGS_OWNED_BY_PERSON = "SETTINGS_OWNED_BY_PERSON";

/**
 * The reasons (`fieldErrors.error`) the same failures give, for an app whose API sends no error code.
 */
const EMAIL_CODE_NEEDS_PASSWORD = "a new user sets a password";
const INVITATION_SIGN_IN = "sign in to accept this invitation";
const GOOGLE_LINKED_TO_ANOTHER_USER = "this Google account is linked to another user";
const ALREADY_IN_ACCOUNT = "already in account";
const UNKNOWN_ROLE = "unknown role";

class ApiErrorUtils {

    /**
     * The `ApiError` body of a failed request, from the error a service's failure callback receives, or null when it
     * has none (a network error, a timeout, a message).
     */
    public getApiError = (error: any): ApiError | null => {
        const data = error && error.response ? error.response.data : null;

        return data && typeof data === "object" && typeof data.status === "number" ? data as ApiError : null;
    }

    /**
     * The error code a failed request carries (its `errorCode`), or null.
     */
    public getErrorCode = (error: any): string | null => {
        const apiError = this.getApiError(error);
        const errorCode = apiError ? apiError.errorCode : null;

        return typeof errorCode === "string" && errorCode.length > 0 ? errorCode : null;
    }

    /**
     * The reason a 400 gives for what was wrong with the request (its `fieldErrors.error`), or null.
     */
    public getReason = (error: any): string | null => {
        const apiError = this.getApiError(error);
        const reason = apiError && apiError.fieldErrors ? apiError.fieldErrors.error : null;

        return typeof reason === "string" ? reason : null;
    }

    /**
     * Whether a 400 carries the error code, or, when it carries none, a reason starting with the prefix.
     */
    private is400 = (error: any, errorCode: string, prefix: string | null): boolean => {
        const apiError = this.getApiError(error);

        if (apiError === null || apiError.status !== 400) {
            return false;
        }

        const actual = this.getErrorCode(error);

        if (actual !== null) {
            return actual === errorCode;
        }

        const reason = this.getReason(error);

        return prefix !== null && reason !== null && reason.startsWith(prefix);
    }

    /**
     * Whether a join's verify step failed because the person is new to Milesoft and sent no name and password
     * (`EMAIL_CODE_NEEDS_PASSWORD`). The code stays unused: ask for the name and password, then verify again with
     * the same code or token.
     */
    public isEmailCodeNeedsPassword = (error: any): boolean =>
        this.is400(error, ERROR_EMAIL_CODE_NEEDS_PASSWORD, EMAIL_CODE_NEEDS_PASSWORD);

    /**
     * Whether accepting an invitation failed because the invited person already has a Milesoft user and sent neither
     * their password nor a Google sign-in (`INVITATION_SIGN_IN`): ask for their password and accept again with it.
     */
    public isSignInToAcceptInvitation = (error: any): boolean =>
        this.is400(error, ERROR_INVITATION_SIGN_IN, INVITATION_SIGN_IN);

    /**
     * Whether accepting an invitation failed because the person isn't the invited email (`INVITATION_WRONG_EMAIL`):
     * `acceptInvitationSignedIn` while signed in as another email, or `acceptInvitation` with a Google account whose
     * verified email isn't the invited one. Its reason is the same as an invalid token's, so only the error code tells
     * them apart.
     */
    public isInvitationWrongEmail = (error: any): boolean =>
        this.is400(error, ERROR_INVITATION_WRONG_EMAIL, null);

    /**
     * Whether a Google sign-in was refused because that Google account is linked to another user
     * (`GOOGLE_LINKED_TO_ANOTHER_USER`).
     */
    public isGoogleLinkedToAnotherUser = (error: any): boolean =>
        this.is400(error, ERROR_GOOGLE_LINKED_TO_ANOTHER_USER, GOOGLE_LINKED_TO_ANOTHER_USER);

    /**
     * Whether an invitation was refused because the email already belongs to a member of the account
     * (`ALREADY_IN_ACCOUNT`): say they are a member already, and send nothing.
     */
    public isAlreadyInAccount = (error: any): boolean =>
        this.is400(error, ERROR_ALREADY_IN_ACCOUNT, ALREADY_IN_ACCOUNT);

    /**
     * Whether a grant was refused because it names a role that is neither the platform's nor the app's own
     * (`UNKNOWN_ROLE`, message `unknown role: <name>`): fix the role's name. A known role the caller lacks fails
     * with "may only grant roles you possess" and no code.
     */
    public isUnknownRole = (error: any): boolean =>
        this.is400(error, ERROR_UNKNOWN_ROLE, UNKNOWN_ROLE);

    /**
     * Whether a write of a member's settings was refused because only the person writes their own settings
     * (`SETTINGS_OWNED_BY_PERSON`): an admin or the app's robot wrote them after the app set `memberSettingsMigrated`,
     * or an admin sent settings in a user update. Write the member's `metadata` instead. Its reason is not specific,
     * so only the error code tells it apart.
     */
    public isSettingsOwnedByPerson = (error: any): boolean =>
        this.is400(error, ERROR_SETTINGS_OWNED_BY_PERSON, null);
}

export const apiErrorUtils = new ApiErrorUtils();
