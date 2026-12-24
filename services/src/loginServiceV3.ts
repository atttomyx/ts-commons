import {keys} from "@milesoft/typescript-constants";
import {storageUtils} from "@milesoft/typescript-utils";
import {type FailureCallback, ServiceV3, type SuccessCallback} from "./serviceV3";
import type {Delta, LoginV3} from "./typesV3";

class LoginServiceV3 extends ServiceV3 {

    constructor() {
        super("LoginServiceV3");
    }

    public init = ({version, baseUrl, timeout, retries}: {
        version: number,
        baseUrl: string,
        timeout?: number,
        retries?: number,
    }): void => this.configure(version, baseUrl, timeout, retries);

    /**
     * The account's sign-ins changed since the cursor (ADMIN).
     */
    public delta = (
        cursor: string | null,
        limit: number,
        success: SuccessCallback<Delta<LoginV3>>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.get<Delta<LoginV3>>(this.url("login/delta") + this.query({cursor, limit})),
            response => success(response.data), failure);
    }

    public record = (success: SuccessCallback<LoginV3>, failure: FailureCallback): void => {
        this.call(http => http.post<LoginV3>(this.url("login/")), response => success(response.data), failure);
    }

    /**
     * Records a sign-in when the last one stored on this device is a day old or more.
     */
    public recordLoginIfNecessary = (failure: FailureCallback): void => {
        const local = storageUtils.getLocal();
        const stamp = (): void => local.setStr(keys.loginAt, Date.now().toString());
        const previous = local.getStr(keys.loginAt);

        if (!previous) {
            stamp();

        } else if (Date.now() - parseInt(previous, 10) >= 24 * 60 * 60 * 1000) {
            this.record(stamp, failure);
        }
    }
}

export const loginServiceV3 = new LoginServiceV3();
