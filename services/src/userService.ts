import {type AxiosError, type AxiosInstance,} from "axios";
import type {Membership, Profile, User, UserList, UserUtils, VerifyEmail} from "./types";
import {authService} from "./authService";

type SuccessCallback<T> = (data: T) => void;
type FailureCallback = (error: AxiosError | Error | string) => void;

class UserService {

    private version: number;
    private axiosInstance: AxiosInstance | null;
    private userUtils: UserUtils | null;

    constructor() {
        this.version = 1;
        this.axiosInstance = null;
        this.userUtils = null;
    }

    public init = ({version, baseUrl, timeout, retries, userUtils}: {
        version: number,
        baseUrl: string,
        timeout?: number,
        retries?: number,
        userUtils: UserUtils
    }): void => {
        this.version = version;
        this.axiosInstance = authService.createConfiguredAxiosInstance(baseUrl, timeout, retries, true);
        this.userUtils = userUtils;
    }

    private failIfNotInitialized = (failure: FailureCallback): void => {
        if (!this.axiosInstance) {
            failure("UserService not initialized");
        }
    }

    public loadProfile = (success: SuccessCallback<Profile>, failure: FailureCallback) => {
        const url = `/api/v${this.version}/profile/`;

        this.failIfNotInitialized(failure);
        this.axiosInstance!.get(url)
        .then(response => {
            const profile = response.data;

            this.userUtils!.sanitizeProfile(profile);
            success(profile);
        })
        .catch(failure);
    }

    public saveProfile = (profile: Profile, success: SuccessCallback<Profile>, failure: FailureCallback) => {
        const url = `/api/v${this.version}/profile/`;

        this.failIfNotInitialized(failure);
        this.axiosInstance!.put(url, {
            firstName: profile.firstName,
            lastName: profile.lastName,
            email: profile.email,
            phone: profile.phone,
            imageUrl: profile.imageUrl,
            settings: profile.settings,
        })
        .then(response => {
            const saved = response.data;

            this.userUtils!.sanitizeProfile(saved);
            success(saved);
        })
        .catch(failure);
    }

    /**
     * Confirms the signed-in person's email change with the code sent to the new address or the token from its link.
     * Until then, `saveProfile` with a new email leaves `email` as it is and puts the new address in `pendingEmail`.
     */
    public verifyEmail = (
        verify: VerifyEmail,
        success: SuccessCallback<Profile>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/profile/email/verify`;

        this.failIfNotInitialized(failure);
        this.axiosInstance!.post<Profile>(url, {
            code: verify.code,
            token: verify.token,
        })
        .then(response => {
            const profile: Profile = response.data;

            this.userUtils!.sanitizeProfile(profile);
            success(profile);
        })
        .catch(failure);
    }

    public deleteSelf = (
        success: SuccessCallback<void>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/profile/gdpr`;

        this.failIfNotInitialized(failure);
        this.axiosInstance!.delete(url)
        .then(() => {
            success();
        })
        .catch(failure);
    }

    public listUsers = (
        cursor: string | null,
        limit: number,
        success: SuccessCallback<UserList>,
        failure: FailureCallback
    ): void => {
        let url = `/api/v${this.version}/user/list?limit=${limit}`;

        if (cursor) {
            url += `&cursor=${cursor}`;
        }

        this.failIfNotInitialized(failure);
        this.axiosInstance!.get<UserList>(url)
        .then(response => {
            const json: UserList = response.data;

            json.users.forEach(user => this.userUtils!.sanitizeUser(user));

            success(json);
        })
        .catch(failure);
    }

    public listRemovedUsers = (
        cursor: string | null,
        limit: number,
        success: SuccessCallback<UserList>,
        failure: FailureCallback
    ) => {
        let url = `/api/v${this.version}/user/removed?limit=` + limit;

        if (cursor) {
            url += "&cursor=" + cursor;
        }

        this.failIfNotInitialized(failure);
        this.axiosInstance!.get<UserList>(url)
        .then(response => {
            const json = response.data;

            json.users.forEach(user => this.userUtils!.sanitizeUser(user));

            success(json);
        })
        .catch(failure);
    }

    /**
     * @deprecated add people by invitation: use `invitationService.createInvitation`. This call creates an invitation
     * and answers its id as the user's.
     */
    public createUser = (
        user: Partial<User>,
        success: SuccessCallback<User>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/user/`;

        this.failIfNotInitialized(failure);
        this.axiosInstance!.post<User>(url, {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            typeId: user.typeId,
            roles: user.roles,
            settings: user.settings,
        })
        .then(response => {
            const created: User = response.data;

            this.userUtils!.sanitizeUser(created);
            success(created);
        })
        .catch(failure);
    }

    /**
     * @deprecated use `saveMembership` for a member's roles, type and account settings. Their name, email, phone and
     * image are theirs to change, through `saveProfile`: another caller sending a different value gets 400 "only the
     * user can change their <field>".
     */
    public saveUser = (
        userId: string,
        user: Partial<User>,
        success: SuccessCallback<User>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/user/${userId}/`;

        this.failIfNotInitialized(failure);
        this.axiosInstance!.put<User>(url, {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            imageUrl: user.imageUrl,
            typeId: user.typeId,
            roles: user.roles,
            settings: user.settings,
        })
        .then(response => {
            const saved: User = response.data;

            this.userUtils!.sanitizeUser(saved);
            success(saved);
        })
        .catch(failure);
    }

    /**
     * Changes a member's place in the account (ADMIN): their roles, type and account settings, never their person.
     */
    public saveMembership = (
        userId: string,
        membership: Membership,
        success: SuccessCallback<User>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/user/${userId}/membership`;

        this.failIfNotInitialized(failure);
        this.axiosInstance!.put<User>(url, {
            roles: membership.roles,
            typeId: membership.typeId,
            settings: membership.settings,
        })
        .then(response => {
            const saved: User = response.data;

            this.userUtils!.sanitizeUser(saved);
            success(saved);
        })
        .catch(failure);
    }

    public softDeleteUser = (
        userId: string,
        success: SuccessCallback<string>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/user/${userId}/soft`;

        this.failIfNotInitialized(failure);
        this.axiosInstance!.delete(url)
        .then(() => {
            success(userId);
        })
        .catch(failure);
    }

    public hardDeleteUser = (
        userId: string,
        success: SuccessCallback<string>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/user/${userId}/hard`;

        this.failIfNotInitialized(failure);
        this.axiosInstance!.delete(url)
        .then(() => {
            success(userId);
        })
        .catch(failure);
    }

    /**
     * @deprecated use `invitationService.resendInvitation`, which answers the invitation.
     */
    public reinviteUser = (
        userId: string,
        success: SuccessCallback<string>,
        failure: FailureCallback
    ): void => {
        const url = `/api/v${this.version}/user/${userId}/reinvite`;

        this.failIfNotInitialized(failure);
        this.axiosInstance!.post(url)
        .then(() => {
            success(userId);
        })
        .catch(failure);
    }
}

export const userService = new UserService();
