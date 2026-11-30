import type {ApiError} from "./types";

/**
 * The reason a two-step join's verify step gives a person new to Milesoft who sent no name and password.
 */
const EMAIL_CODE_NEEDS_PASSWORD = "a new user sets a password";

/**
 * The reason `invitationService.accept` gives a person who already has a password: they sign in and accept with
 * `invitationService.acceptSignedIn`.
 */
const INVITATION_SIGN_IN = "sign in to accept this invitation";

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
     * The reason a 400 gives for what was wrong with the request (its `fieldErrors.error`), or null.
     */
    public getReason = (error: any): string | null => {
        const apiError = this.getApiError(error);
        const reason = apiError && apiError.fieldErrors ? apiError.fieldErrors.error : null;

        return typeof reason === "string" ? reason : null;
    }

    private hasReason = (error: any, status: number, prefix: string): boolean => {
        const apiError = this.getApiError(error);
        const reason = this.getReason(error);

        return apiError !== null && apiError.status === status && reason !== null && reason.startsWith(prefix);
    }

    /**
     * Whether a join's verify step failed because the person is new to Milesoft and sent no name and password
     * (accounts-api's `EMAIL_CODE_NEEDS_PASSWORD`). The code stays unused: ask for the name and password, then verify
     * again with the same code or token.
     */
    public isEmailCodeNeedsPassword = (error: any): boolean => this.hasReason(error, 400, EMAIL_CODE_NEEDS_PASSWORD);

    /**
     * Whether accepting an invitation failed because the invited person already has a password: sign them in, then
     * accept with `invitationService.acceptSignedIn`.
     */
    public isSignInToAcceptInvitation = (error: any): boolean => this.hasReason(error, 400, INVITATION_SIGN_IN);
}

export const apiErrorUtils = new ApiErrorUtils();
