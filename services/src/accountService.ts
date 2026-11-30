import {type AxiosError, type AxiosInstance} from "axios";
import type {
    Account,
    AccountUser,
    AccountUtils,
    Join,
    JoinAccountSingleTenantStart,
    JoinAccountStart,
    JoinAppStart,
    JoinStarted,
    UserUtils,
    VerifyJoin,
} from "./types";
import {authService} from "./authService";

type SuccessCallback<T> = (data: T) => void;
type FailureCallback = (error: AxiosError | Error | string) => void;

class AccountService {

    private version: number;
    private axiosInstance1: AxiosInstance | null;
    private axiosInstance2: AxiosInstance | null;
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
            failure("AccountService not initialized");
        }
    }

    public loadAccount = (success: SuccessCallback<Account>, failure: FailureCallback) => {
        const url = `/api/v${this.version}/account/`;

        this.failIfNotInitialized(failure);
        this.axiosInstance1!.get(url)
        .then(response => {
            const account = response.data;

            this.accountUtils!.sanitizeAccount(account);
            success(account);
        })
        .catch(failure);
    }

    public saveAccount = (account: Partial<Account>, success: SuccessCallback<Account>, failure: FailureCallback) => {
        const url = `/api/v${this.version}/account/`;

        this.failIfNotInitialized(failure);
        this.axiosInstance1!.put(url, {
            name: account.name,
            website: account.website,
            branding: account.branding,
            allowJoin: account.allowJoin,
            settings: account.settings,
        })
        .then(response => {
            const account = response.data;

            this.accountUtils!.sanitizeAccount(account);
            success(account);
        })
        .catch(failure);
    }

    /**
     * Joins in one step, with the person's password up front and no proof of their inbox.
     *
     * @deprecated use `joinAccountStart`, then `joinAccountVerify` with the emailed code or the link's token.
     */
    public joinAccount = (join: Join, success: SuccessCallback<AccountUser>, failure: FailureCallback) => {
        const url = `/api/v${this.version}/account/join`;

        this.failIfNotInitialized(failure);
        this.axiosInstance2!.post(url, {
            user: join.user ? {
                firstName: join.user.firstName,
                lastName: join.user.lastName,
                email: join.user.email,
                phone: join.user.phone,
                password: join.user.password,
            } : undefined,
            google: join.google,
            code: join.code,
        })
        .then(response => {
            const json = response.data;

            this.accountUtils!.sanitizeAccount(json.account);
            this.userUtils!.sanitizeUser(json.user);

            success(json);
        })
        .catch(failure);
    };

    /**
     * Starts joining an account with an email (and nothing else) or a Google sign-in. A multi-tenant app takes the
     * account's join code (`JoinAccountStart`); a single-tenant app supplies it (`JoinAccountSingleTenantStart`). For an
     * email, a code goes to it and `codeSent` is true, whoever the email belongs to: finish with `joinAccountVerify`. A
     * Google sign-in whose email Google verified joins at once and signs the person in (the access token is stored).
     */
    public joinAccountStart = (
        start: JoinAccountStart | JoinAccountSingleTenantStart,
        success: SuccessCallback<JoinStarted>,
        failure: FailureCallback
    ): void => {
        this.joinStart(`/api/v${this.version}/account/join/start`, {
            code: "code" in start ? start.code : undefined,
            email: start.email,
            google: start.google ? {token: start.google.token} : undefined,
        }, success, failure);
    }

    /**
     * Finishes joining an account with the emailed code (and the email it went to) or the link's token, and signs the
     * person in (the access token is stored). A person new to Milesoft also gives a name and password; without them the
     * call fails with a 400 that `apiErrorUtils.isEmailCodeNeedsPassword` recognizes, and the code stays unused.
     */
    public joinAccountVerify = (
        verify: VerifyJoin,
        success: SuccessCallback<AccountUser>,
        failure: FailureCallback
    ): void => {
        this.joinVerify(`/api/v${this.version}/account/join/verify`, verify, success, failure);
    }

    /**
     * Starts creating an account, with its details and an email (and nothing else) or a Google sign-in. For an email,
     * a code goes to it and nothing is created yet (`codeSent` is true): finish with `joinAppVerify`. A Google sign-in
     * whose email Google verified creates the account at once and signs the person in (the access token is stored).
     */
    public joinAppStart = (
        start: JoinAppStart,
        success: SuccessCallback<JoinStarted>,
        failure: FailureCallback
    ): void => {
        this.joinStart(`/api/v${this.version}/app/join/start`, {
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

    /**
     * Creates the account with the emailed code (and the email it went to) or the link's token, with the person as its
     * ADMIN, and signs them in (the access token is stored). A person new to Milesoft also gives a name and password;
     * without them the call fails with a 400 that `apiErrorUtils.isEmailCodeNeedsPassword` recognizes, and the code
     * stays unused.
     */
    public joinAppVerify = (
        verify: VerifyJoin,
        success: SuccessCallback<AccountUser>,
        failure: FailureCallback
    ): void => {
        this.joinVerify(`/api/v${this.version}/app/join/verify`, verify, success, failure);
    }

    private joinStart = (
        url: string,
        body: object,
        success: SuccessCallback<JoinStarted>,
        failure: FailureCallback
    ): void => {
        this.failIfNotInitialized(failure);
        this.axiosInstance2!.post<JoinStarted>(url, body)
        .then(response => {
            const json = response.data;

            authService.extractAuthHeader(response.headers);

            if (json.account) {
                this.accountUtils!.sanitizeAccount(json.account);
            }
            if (json.user) {
                this.userUtils!.sanitizeUser(json.user);
            }

            success(json);
        })
        .catch(failure);
    }

    private joinVerify = (
        url: string,
        verify: VerifyJoin,
        success: SuccessCallback<AccountUser>,
        failure: FailureCallback
    ): void => {
        this.failIfNotInitialized(failure);
        this.axiosInstance2!.post<AccountUser>(url, {
            email: verify.email,
            code: verify.code,
            token: verify.token,
            firstName: verify.firstName,
            lastName: verify.lastName,
            password: verify.password,
        })
        .then(response => {
            const json = response.data;

            authService.extractAuthHeader(response.headers);
            this.accountUtils!.sanitizeAccount(json.account);
            this.userUtils!.sanitizeUser(json.user);

            success(json);
        })
        .catch(failure);
    }

    public joinAdditionalAccount = (code: string, success: SuccessCallback<AccountUser>, failure: FailureCallback) => {
        const url = `/api/v${this.version}/account/joinAdditional`;

        this.failIfNotInitialized(failure);
        this.axiosInstance1!.put(url, {
            code: code,
        })
        .then(response => {
            const json = response.data;

            this.accountUtils!.sanitizeAccount(json.account);
            this.userUtils!.sanitizeUser(json.user);

            success(json);
        })
        .catch(failure);
    };
}

export const accountService = new AccountService();
