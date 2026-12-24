import {authService} from "./authService";
import {type FailureCallback, ServiceV3, type SuccessCallback} from "./serviceV3";
import type {JoinAccountSingleTenantStart, JoinAccountStart, VerifyJoin} from "./types";
import type {
    AccountUserV3,
    Ad,
    AppVersion,
    JoinAppStartV3,
    JoinStartedV3,
    MyAccountV3,
    PatchMyAccount,
} from "./typesV3";

/**
 * The caller's account, joining one, and the app's version and ads.
 */
class AccountServiceV3 extends ServiceV3 {

    constructor() {
        super("AccountServiceV3");
    }

    public init = ({version, baseUrl, timeout, retries}: {
        version: number,
        baseUrl: string,
        timeout?: number,
        retries?: number,
    }): void => this.configure(version, baseUrl, timeout, retries);

    public loadAccount = (success: SuccessCallback<MyAccountV3>, failure: FailureCallback): void => {
        this.call(http => http.get<MyAccountV3>(this.url("account/")), response => success(response.data), failure);
    }

    public patchAccount = (
        patch: PatchMyAccount,
        success: SuccessCallback<MyAccountV3>,
        failure: FailureCallback
    ): void => {
        const body = {
            name: patch.name,
            website: patch.website,
            allowJoin: patch.allowJoin,
            logoUrl: patch.logoUrl,
            logoContainsName: patch.logoContainsName,
            primaryColor: patch.primaryColor,
            secondaryColor: patch.secondaryColor,
            settings: patch.settings,
        };

        this.call(http => http.patch<MyAccountV3>(this.url("account/"), body),
            response => success(response.data), failure);
    }

    /**
     * Starts joining an account with an email or a Google sign-in; a multi-tenant app also takes the account's join
     * code. A Google sign-in whose email Google verified joins at once and signs the person in.
     */
    public joinAccountStart = (
        start: JoinAccountStart | JoinAccountSingleTenantStart,
        success: SuccessCallback<JoinStartedV3>,
        failure: FailureCallback
    ): void => {
        this.join("account/join/start", {
            code: "code" in start ? start.code : undefined,
            email: start.email,
            google: start.google ? {token: start.google.token} : undefined,
        }, success, failure);
    }

    public joinAccountVerify = (
        verify: VerifyJoin,
        success: SuccessCallback<AccountUserV3>,
        failure: FailureCallback
    ): void => {
        this.verify("account/join/verify", verify, success, failure);
    }

    public joinAdditionalAccount = (
        code: string,
        success: SuccessCallback<AccountUserV3>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.put<AccountUserV3>(this.url("account/joinAdditional"), {code: code}),
            response => success(response.data), failure);
    }

    /**
     * Starts creating an account (multi-tenant apps).
     */
    public joinAppStart = (
        start: JoinAppStartV3,
        success: SuccessCallback<JoinStartedV3>,
        failure: FailureCallback
    ): void => {
        this.join("app/join/start", {
            account: {
                name: start.account.name,
                website: start.account.website,
                branding: start.account.branding,
                allowJoin: start.account.allowJoin,
                settings: start.account.settings,
            },
            email: start.email,
            google: start.google ? {token: start.google.token} : undefined,
        }, success, failure);
    }

    public joinAppVerify = (
        verify: VerifyJoin,
        success: SuccessCallback<AccountUserV3>,
        failure: FailureCallback
    ): void => {
        this.verify("app/join/verify", verify, success, failure);
    }

    /**
     * The app's version, or null when it has none.
     */
    public loadAppVersion = (success: SuccessCallback<AppVersion | null>, failure: FailureCallback): void => {
        this.call(http => http.get<AppVersion>(this.url("app/version")),
            response => success(response.data || null), failure);
    }

    public loadAds = (success: SuccessCallback<Ad[]>, failure: FailureCallback): void => {
        this.call(http => http.get<{ads: Ad[]}>(this.url("app/ads")),
            response => success(response.data.ads), failure);
    }

    private join = (
        path: string,
        body: object,
        success: SuccessCallback<JoinStartedV3>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.post<JoinStartedV3>(this.url(path), body), response => {
            authService.extractAuthHeader(response.headers);
            success(response.data);
        }, failure, true);
    }

    private verify = (
        path: string,
        verify: VerifyJoin,
        success: SuccessCallback<AccountUserV3>,
        failure: FailureCallback
    ): void => {
        const body = {
            email: verify.email,
            code: verify.code,
            token: verify.token,
            firstName: verify.firstName,
            lastName: verify.lastName,
            password: verify.password,
        };

        this.call(http => http.post<AccountUserV3>(this.url(path), body), response => {
            authService.extractAuthHeader(response.headers);
            success(response.data);
        }, failure, true);
    }
}

export const accountServiceV3 = new AccountServiceV3();
