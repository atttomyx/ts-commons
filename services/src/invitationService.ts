import {type AxiosError, type AxiosInstance} from "axios";
import type {
    AcceptInvitation,
    AccountUser,
    AccountUtils,
    CreateInvitation,
    Invitation,
    InvitationList,
    InvitationPeek,
    UserUtils,
} from "./types";
import {authService} from "./authService";

type SuccessCallback<T> = (data: T) => void;
type FailureCallback = (error: AxiosError | Error | string) => void;

class InvitationService {

    private version: number;
    private axiosInstance1: AxiosInstance | null;   // includes auth header
    private axiosInstance2: AxiosInstance | null;   // excludes auth header
    private accountUtils: AccountUtils | null;
    private userUtils: UserUtils | null;

    constructor() {
        this.version = 1;
        this.axiosInstance1 = null;
        this.axiosInstance2 = null;
        this.accountUtils = null;
        this.userUtils = null;
    }

    public init = ({version, baseUrl, timeout, retries, accountUtils, userUtils}: {
        version: number,
        baseUrl: string,
        timeout?: number,
        retries?: number,
        accountUtils: AccountUtils,
        userUtils: UserUtils,
    }): void => {
        this.version = version;
        this.axiosInstance1 = authService.createConfiguredAxiosInstance(baseUrl, timeout, retries, true);
        this.axiosInstance2 = authService.createConfiguredAxiosInstance(baseUrl, timeout, retries, false);
        this.accountUtils = accountUtils;
        this.userUtils = userUtils;
    }

    private failIfNotInitialized = (failure: FailureCallback): void => {
        if (!this.axiosInstance1 || !this.axiosInstance2) {
            failure("InvitationService not initialized");
        }
    }

    /**
     * The account's invitations, a page at a time (ADMIN).
     */
    public listInvitations = (
        cursor: string | null,
        limit: number,
        success: SuccessCallback<InvitationList>,
        failure: FailureCallback
    ): void => {
        let url = `/api/v${this.version}/invitation/list?limit=${limit}`;

        if (cursor) {
            url += `&cursor=${encodeURIComponent(cursor)}`;
        }

        this.failIfNotInitialized(failure);
        this.axiosInstance1!.get<InvitationList>(url)
        .then(response => {
            success(response.data);
        })
        .catch(failure);
    }

    /**
     * Invites an email into the account and emails it a link to accept (ADMIN). An email with an open invitation to
     * the account has that one updated and resent; a member of the account fails with a 400.
     */
    public createInvitation = (
        invitation: CreateInvitation,
        success: SuccessCallback<Invitation>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/invitation/`;

        this.failIfNotInitialized(failure);
        this.axiosInstance1!.post<Invitation>(url, {
            email: invitation.email,
            firstName: invitation.firstName,
            lastName: invitation.lastName,
            roles: invitation.roles,
            typeId: invitation.typeId,
            settings: invitation.settings,
        })
        .then(response => {
            success(response.data);
        })
        .catch(failure);
    }

    /**
     * Resends an invitation with a new token and expiry (ADMIN).
     */
    public resendInvitation = (
        invitationId: string,
        success: SuccessCallback<Invitation>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/invitation/${invitationId}/resend`;

        this.failIfNotInitialized(failure);
        this.axiosInstance1!.post<Invitation>(url)
        .then(response => {
            success(response.data);
        })
        .catch(failure);
    }

    /**
     * Cancels an invitation (ADMIN); an accepted invitation can't be cancelled.
     */
    public cancelInvitation = (
        invitationId: string,
        success: SuccessCallback<string>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/invitation/${invitationId}`;

        this.failIfNotInitialized(failure);
        this.axiosInstance1!.delete(url)
        .then(() => {
            success(invitationId);
        })
        .catch(failure);
    }

    /**
     * What an open invitation invites to (the app and the account), for the accept page to show. Needs no sign-in:
     * the token from the invitation's link proves it.
     */
    public peekInvitation = (
        token: string,
        success: SuccessCallback<InvitationPeek>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/invitation/peek`;

        this.failIfNotInitialized(failure);
        this.axiosInstance2!.post<InvitationPeek>(url, {
            token: token,
        })
        .then(response => {
            success(response.data);
        })
        .catch(failure);
    }

    /**
     * Accepts an invitation as a person new to Milesoft, with their name and password, and signs them in to the
     * account (the access token is stored). Anyone else fails with a 400 that
     * `apiErrorUtils.isSignInToAcceptInvitation` recognizes: sign them in, then use `acceptInvitationSignedIn`.
     */
    public acceptInvitation = (
        accept: AcceptInvitation,
        success: SuccessCallback<void>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/invitation/accept`;

        this.failIfNotInitialized(failure);
        this.axiosInstance2!.post<void>(url, {
            token: accept.token,
            firstName: accept.firstName,
            lastName: accept.lastName,
            password: accept.password,
        })
        .then(response => {
            authService.extractAuthHeader(response.headers);
            success();
        })
        .catch(failure);
    }

    /**
     * Accepts an invitation for the signed-in person, whose email must be the invited one.
     */
    public acceptInvitationSignedIn = (
        token: string,
        success: SuccessCallback<AccountUser>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/invitation/acceptSignedIn`;

        this.failIfNotInitialized(failure);
        this.axiosInstance1!.post<AccountUser>(url, {
            token: token,
        })
        .then(response => {
            const json = response.data;

            this.accountUtils!.sanitizeAccount(json.account);
            this.userUtils!.sanitizeUser(json.user);

            success(json);
        })
        .catch(failure);
    }
}

export const invitationService = new InvitationService();
