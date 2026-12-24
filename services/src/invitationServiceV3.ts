import {authService} from "./authService";
import {type FailureCallback, ServiceV3, type SuccessCallback} from "./serviceV3";
import type {AcceptInvitation, InvitationPeek} from "./types";
import type {AccountUserV3, CreateInvitationV3, Delta, InvitationV3} from "./typesV3";

class InvitationServiceV3 extends ServiceV3 {

    constructor() {
        super("InvitationServiceV3");
    }

    public init = ({version, baseUrl, timeout, retries}: {
        version: number,
        baseUrl: string,
        timeout?: number,
        retries?: number,
    }): void => this.configure(version, baseUrl, timeout, retries);

    /**
     * The account's invitations changed since the cursor (ADMIN).
     */
    public delta = (
        cursor: string | null,
        limit: number,
        success: SuccessCallback<Delta<InvitationV3>>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.get<Delta<InvitationV3>>(this.url("invitation/delta") + this.query({cursor, limit})),
            response => success(response.data), failure);
    }

    public load = (ids: string[], success: SuccessCallback<InvitationV3[]>, failure: FailureCallback): void => {
        this.call(http => http.post<{invitations: InvitationV3[]}>(this.url("invitation/load"), {ids: ids}),
            response => success(response.data.invitations), failure);
    }

    /**
     * Invites an email into the account and emails it a link to accept (ADMIN).
     */
    public createInvitation = (
        invitation: CreateInvitationV3,
        success: SuccessCallback<InvitationV3>,
        failure: FailureCallback
    ): void => {
        const body = {
            email: invitation.email,
            firstName: invitation.firstName,
            lastName: invitation.lastName,
            roles: invitation.roles,
            typeId: invitation.typeId,
            metadata: invitation.metadata,
        };

        this.call(http => http.post<InvitationV3>(this.url("invitation/"), body),
            response => success(response.data), failure);
    }

    public resendInvitation = (
        invitationId: string,
        success: SuccessCallback<InvitationV3>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.post<InvitationV3>(
            this.url(`invitation/${encodeURIComponent(invitationId)}/resend`)),
            response => success(response.data), failure);
    }

    public cancelInvitation = (
        invitationId: string,
        success: SuccessCallback<string>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.delete<void>(this.url(`invitation/${encodeURIComponent(invitationId)}/`)),
            () => success(invitationId), failure);
    }

    /**
     * What an open invitation invites to, for the accept page. Needs no sign-in: the token proves it.
     */
    public peekInvitation = (
        token: string,
        success: SuccessCallback<InvitationPeek>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.post<InvitationPeek>(this.url("invitation/peek"), {token: token}),
            response => success(response.data), failure, true);
    }

    /**
     * Accepts an invitation and signs the person in.
     */
    public acceptInvitation = (
        accept: AcceptInvitation,
        success: SuccessCallback<void>,
        failure: FailureCallback
    ): void => {
        const body = {
            token: accept.token,
            firstName: accept.firstName,
            lastName: accept.lastName,
            password: accept.password,
            google: accept.google,
        };

        this.call(http => http.post<void>(this.url("invitation/accept"), body), response => {
            authService.extractAuthHeader(response.headers);
            success();
        }, failure, true);
    }

    public acceptInvitationSignedIn = (
        token: string,
        success: SuccessCallback<AccountUserV3>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.post<AccountUserV3>(this.url("invitation/acceptSignedIn"), {token: token}),
            response => success(response.data), failure);
    }
}

export const invitationServiceV3 = new InvitationServiceV3();
