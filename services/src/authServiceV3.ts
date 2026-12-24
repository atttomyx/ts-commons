import {authService} from "./authService";
import {type FailureCallback, ServiceV3, type SuccessCallback} from "./serviceV3";
import type {
    AccountV3,
    AuthUserV3,
    LinkCodeRequest,
    LinkedUser,
    LoginResult,
    ProfileV3,
    RecoveredAccountV3,
    SubmitLinkCode,
} from "./typesV3";

/**
 * Signs in through an app's v3 auth controller. The access token is stored and sent by `authService`, which also has
 * `loggedIn`, `clearAuthToken` and `cancelAllRequests`: initialize it first.
 */
class AuthServiceV3 extends ServiceV3 {

    constructor() {
        super("AuthServiceV3");
    }

    public init = ({version, baseUrl, timeout, retries}: {
        version: number,
        baseUrl: string,
        timeout?: number,
        retries?: number,
    }): void => this.configure(version, baseUrl, timeout, retries);

    public getLoggedInUser = (success: SuccessCallback<AuthUserV3>, failure: FailureCallback): void => {
        this.call(http => http.get<AuthUserV3>(this.url("auth/")),
            response => success(response.data), failure);
    }

    public logout = (success: SuccessCallback<void>, failure: FailureCallback): void => {
        this.call(http => http.post<void>(this.url("auth/logout"), {}), () => {
            authService.clearAuthToken();
            success();
        }, failure);
    }

    /**
     * Signs in with a password (multi- and single-tenant apps).
     */
    public userLogin = (
        email: string,
        password: string,
        accountId: string | null,
        success: SuccessCallback<LoginResult>,
        failure: FailureCallback
    ): void => {
        this.signIn("post", "auth/user", {email: email, password: password, accountId: accountId}, success, failure);
    }

    public googleLogin = (
        token: string,
        accountId: string | null,
        success: SuccessCallback<LoginResult>,
        failure: FailureCallback
    ): void => {
        this.signIn("post", "auth/google", {token: token, accountId: accountId}, success, failure);
    }

    public welcomeLogin = (
        nonce: string,
        success: SuccessCallback<LoginResult>,
        failure: FailureCallback
    ): void => {
        this.signIn("post", "auth/welcome", {nonce: nonce}, success, failure);
    }

    public forgotPassword = (
        email: string | null,
        phone: string | null,
        method: "Email" | "Phone",
        success: SuccessCallback<void>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.post<void>(this.url("auth/forgot"), {email: email, phone: phone, method: method}),
            () => success(), failure, true);
    }

    public recoverPassword = (
        email: string | null,
        phone: string | null,
        code: string,
        success: SuccessCallback<LoginResult>,
        failure: FailureCallback
    ): void => {
        this.signIn("put", "auth/recover", {email: email, phone: phone, code: code}, success, failure);
    }

    /**
     * Undoes an email or phone change with the token from the link in its notice, and sets the owner's new password.
     */
    public recoverAccount = (
        token: string,
        password: string,
        success: SuccessCallback<RecoveredAccountV3>,
        failure: FailureCallback
    ): void => {
        this.signIn("post", "auth/recoverAccount", {token: token, password: password}, success, failure);
    }

    public changePassword = (
        existing: string | null,
        password: string,
        success: SuccessCallback<ProfileV3>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.put<ProfileV3>(this.url("auth/password"), {existing: existing, password: password}),
            response => success(response.data), failure);
    }

    public linkGoogle = (
        token: string,
        success: SuccessCallback<ProfileV3>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.post<ProfileV3>(this.url("auth/linkGoogle"), {token: token}),
            response => success(response.data), failure);
    }

    /**
     * The person's accounts in a multi-tenant app.
     */
    public findAccounts = (success: SuccessCallback<AccountV3[]>, failure: FailureCallback): void => {
        this.call(http => http.get<{accounts: AccountV3[]}>(this.url("auth/accounts")),
            response => success(response.data.accounts), failure);
    }

    public switchAccounts = (
        accountId: string,
        success: SuccessCallback<LoginResult>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.put<LoginResult>(this.url("auth/switch"), {accountId: accountId}),
            response => success(response.data), failure);
    }

    /**
     * Signs a device in without a password (mobile-only apps).
     */
    public simpleLogin = (
        installationId: string,
        success: SuccessCallback<void>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.post<void>(this.url("auth/simple"), {installationId: installationId}), response => {
            authService.extractAuthHeader(response.headers);
            success();
        }, failure, true);
    }

    /**
     * Sends a code to the account named, to link this device's user to it (mobile-only apps).
     */
    public requestLinkCode = (
        request: LinkCodeRequest,
        success: SuccessCallback<void>,
        failure: FailureCallback
    ): void => {
        const body = {alias: request.alias, phone: request.phone};

        this.call(http => http.post<void>(this.url("auth/requestLinkCode"), body), () => success(), failure);
    }

    public submitLinkCode = (
        submit: SubmitLinkCode,
        success: SuccessCallback<LinkedUser>,
        failure: FailureCallback
    ): void => {
        const body = {alias: submit.alias, phone: submit.phone, code: submit.code};

        this.call(http => http.post<LinkedUser>(this.url("auth/submitLinkCode"), body),
            response => success(response.data), failure);
    }

    public linkInstallation = (
        installationId: string,
        success: SuccessCallback<void>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.post<void>(this.url("auth/linkInstallation"), {installationId: installationId}),
            () => success(), failure);
    }

    // a sign-in needs no token, and its response carries the new one
    private signIn = <R>(
        method: "post" | "put",
        path: string,
        body: object,
        success: SuccessCallback<R>,
        failure: FailureCallback
    ): void => {
        this.call(http => http[method]<R>(this.url(path), body), response => {
            authService.extractAuthHeader(response.headers);
            success(response.data);
        }, failure, true);
    }
}

export const authServiceV3 = new AuthServiceV3();
