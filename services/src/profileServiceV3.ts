import {type FailureCallback, ServiceV3, type SuccessCallback} from "./serviceV3";
import type {VerifyEmail} from "./types";
import type {PatchProfile, ProfileV3} from "./typesV3";

class ProfileServiceV3 extends ServiceV3 {

    constructor() {
        super("ProfileServiceV3");
    }

    public init = ({version, baseUrl, timeout, retries}: {
        version: number,
        baseUrl: string,
        timeout?: number,
        retries?: number,
    }): void => this.configure(version, baseUrl, timeout, retries);

    public loadProfile = (success: SuccessCallback<ProfileV3>, failure: FailureCallback): void => {
        this.call(http => http.get<ProfileV3>(this.url("profile/")), response => success(response.data), failure);
    }

    public patchProfile = (
        patch: PatchProfile,
        success: SuccessCallback<ProfileV3>,
        failure: FailureCallback
    ): void => {
        const body = {
            firstName: patch.firstName,
            lastName: patch.lastName,
            alias: patch.alias,
            email: patch.email,
            phone: patch.phone,
            imageUrl: patch.imageUrl,
            birthday: patch.birthday,
            settings: patch.settings,
        };

        this.call(http => http.patch<ProfileV3>(this.url("profile/"), body),
            response => success(response.data), failure);
    }

    /**
     * Confirms an email change with the code sent to the new address or the token from its link.
     */
    public verifyEmail = (
        verify: VerifyEmail,
        success: SuccessCallback<ProfileV3>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.post<ProfileV3>(this.url("profile/email/verify"), {
            code: verify.code,
            token: verify.token,
        }), response => success(response.data), failure);
    }

    public acceptEula = (success: SuccessCallback<ProfileV3>, failure: FailureCallback): void => {
        this.call(http => http.post<ProfileV3>(this.url("profile/eula"), {agree: true}),
            response => success(response.data), failure);
    }

    public deleteSelf = (success: SuccessCallback<void>, failure: FailureCallback): void => {
        this.call(http => http.delete<void>(this.url("profile/gdpr")), () => success(), failure);
    }
}

export const profileServiceV3 = new ProfileServiceV3();
