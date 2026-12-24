import {type FailureCallback, ServiceV3, type SuccessCallback} from "./serviceV3";
import type {Delta, PatchUser, RemovedUsers, UserV3} from "./typesV3";

/**
 * The account's members.
 */
class UserServiceV3 extends ServiceV3 {

    constructor() {
        super("UserServiceV3");
    }

    public init = ({version, baseUrl, timeout, retries}: {
        version: number,
        baseUrl: string,
        timeout?: number,
        retries?: number,
    }): void => this.configure(version, baseUrl, timeout, retries);

    /**
     * The members changed since the cursor; `deltaUtils.loadAll` takes this and loads every page.
     */
    public delta = (
        cursor: string | null,
        limit: number,
        success: SuccessCallback<Delta<UserV3>>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.get<Delta<UserV3>>(this.url("user/delta") + this.query({cursor, limit})),
            response => success(response.data), failure);
    }

    public load = (ids: string[], success: SuccessCallback<UserV3[]>, failure: FailureCallback): void => {
        this.call(http => http.post<{users: UserV3[]}>(this.url("user/load"), {ids: ids}),
            response => success(response.data.users), failure);
    }

    /**
     * The account's admins (ADMIN).
     */
    public listAdmins = (success: SuccessCallback<UserV3[]>, failure: FailureCallback): void => {
        this.call(http => http.get<{users: UserV3[]}>(this.url("user/admins")),
            response => success(response.data.users), failure);
    }

    /**
     * The members softly removed from the account, a page at a time (ADMIN).
     */
    public listRemoved = (
        cursor: string | null,
        limit: number,
        success: SuccessCallback<RemovedUsers>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.get<RemovedUsers>(this.url("user/removed") + this.query({cursor, limit})),
            response => success(response.data), failure);
    }

    /**
     * The member with the alias or email, or null.
     */
    public find = (
        by: {alias?: string, email?: string},
        success: SuccessCallback<UserV3 | null>,
        failure: FailureCallback
    ): void => {
        const query = this.query({alias: by.alias, email: by.email});

        this.call(http => http.get<{user?: UserV3 | null}>(this.url("user/find") + query),
            response => success(response.data.user || null), failure);
    }

    public patchUser = (
        userId: string,
        patch: PatchUser,
        success: SuccessCallback<UserV3>,
        failure: FailureCallback
    ): void => {
        const body = {
            typeId: patch.typeId,
            roles: patch.roles,
            settings: patch.settings,
            metadata: patch.metadata,
        };

        this.call(http => http.patch<UserV3>(this.url(`user/${encodeURIComponent(userId)}/`), body),
            response => success(response.data), failure);
    }

    public softDeleteUser = (userId: string, success: SuccessCallback<string>, failure: FailureCallback): void => {
        this.call(http => http.delete<void>(this.url(`user/${encodeURIComponent(userId)}/soft`)),
            () => success(userId), failure);
    }

    public hardDeleteUser = (userId: string, success: SuccessCallback<string>, failure: FailureCallback): void => {
        this.call(http => http.delete<void>(this.url(`user/${encodeURIComponent(userId)}/hard`)),
            () => success(userId), failure);
    }
}

export const userServiceV3 = new UserServiceV3();
