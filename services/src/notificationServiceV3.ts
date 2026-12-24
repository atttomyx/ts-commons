import {type FailureCallback, ServiceV3, type SuccessCallback} from "./serviceV3";
import type {Delta, NotificationV3, PatchPreferences, PreferencesV3} from "./typesV3";

class NotificationServiceV3 extends ServiceV3 {

    constructor() {
        super("NotificationServiceV3");
    }

    public init = ({version, baseUrl, timeout, retries}: {
        version: number,
        baseUrl: string,
        timeout?: number,
        retries?: number,
    }): void => this.configure(version, baseUrl, timeout, retries);

    /**
     * The caller's notifications changed since the cursor.
     */
    public delta = (
        cursor: string | null,
        limit: number,
        success: SuccessCallback<Delta<NotificationV3>>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.get<Delta<NotificationV3>>(
            this.url("notification/delta") + this.query({cursor, limit})),
            response => success(response.data), failure);
    }

    public load = (ids: string[], success: SuccessCallback<NotificationV3[]>, failure: FailureCallback): void => {
        this.call(http => http.post<{notifications: NotificationV3[]}>(this.url("notification/load"), {ids: ids}),
            response => success(response.data.notifications), failure);
    }

    public markAsRead = (ids: string[], success: SuccessCallback<string[]>, failure: FailureCallback): void => {
        this.call(http => http.post<void>(this.url("notification/markAsRead"), {ids: ids}),
            () => success(ids), failure);
    }

    public deleteNotification = (id: string, success: SuccessCallback<string>, failure: FailureCallback): void => {
        this.call(http => http.delete<void>(this.url(`notification/${encodeURIComponent(id)}/`)),
            () => success(id), failure);
    }

    public deleteNotifications = (
        ids: string[],
        success: SuccessCallback<string[]>,
        failure: FailureCallback
    ): void => {
        this.call(http => http.post<void>(this.url("notification/bulkDelete"), {ids: ids}),
            () => success(ids), failure);
    }

    public loadPreferences = (success: SuccessCallback<PreferencesV3>, failure: FailureCallback): void => {
        this.call(http => http.get<PreferencesV3>(this.url("notification/preferences")),
            response => success(response.data), failure);
    }

    /**
     * Changes only the preferences given, and answers all of them.
     */
    public patchPreferences = (
        patch: PatchPreferences,
        success: SuccessCallback<PreferencesV3>,
        failure: FailureCallback
    ): void => {
        const body = {
            messagingToken: patch.messagingToken,
            deliveries: patch.deliveries,
            topics: patch.topics,
        };

        this.call(http => http.patch<PreferencesV3>(this.url("notification/preferences"), body),
            response => success(response.data), failure);
    }
}

export const notificationServiceV3 = new NotificationServiceV3();
