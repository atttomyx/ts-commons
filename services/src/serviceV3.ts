import {type AxiosError, type AxiosInstance, type AxiosResponse} from "axios";
import {authService} from "./authService";

export type SuccessCallback<T> = (data: T) => void;
export type FailureCallback = (error: AxiosError | Error | string) => void;

/**
 * What the v3 services share: their two axios instances (with and without the auth header) and the URL of the app's v3
 * controllers. Initialize `authService` first, whose interceptors they use.
 */
export abstract class ServiceV3 {

    private readonly name: string;
    private version: number;
    private withAuth: AxiosInstance | null;
    private withoutAuth: AxiosInstance | null;

    protected constructor(name: string) {
        this.name = name;
        this.version = 3;
        this.withAuth = null;
        this.withoutAuth = null;
    }

    protected configure = (version: number, baseUrl: string, timeout?: number, retries?: number): void => {
        this.version = version;
        this.withAuth = authService.createConfiguredAxiosInstance(baseUrl, timeout, retries, true);
        this.withoutAuth = authService.createConfiguredAxiosInstance(baseUrl, timeout, retries, false);
    }

    protected url = (path: string): string => `/api/v${this.version}/${path}`;

    // the parameters with a value, as a query string
    protected query = (params: Record<string, string | number | null | undefined>): string => {
        const pairs = Object.keys(params)
            .filter(key => params[key] !== null && params[key] !== undefined && params[key] !== "")
            .map(key => `${key}=${encodeURIComponent(params[key]!)}`);

        return pairs.length ? `?${pairs.join("&")}` : "";
    }

    protected call = <R>(
        request: (http: AxiosInstance) => Promise<AxiosResponse<R>>,
        done: (response: AxiosResponse<R>) => void,
        failure: FailureCallback,
        anonymous: boolean = false
    ): void => {
        const http = anonymous ? this.withoutAuth : this.withAuth;

        if (!http) {
            failure(`${this.name} not initialized`);
            return;
        }

        request(http).then(done).catch(failure);
    }
}
