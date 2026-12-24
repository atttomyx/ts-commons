import type {FailureCallback, SuccessCallback} from "./serviceV3";
import type {Delta} from "./typesV3";

/**
 * A service's `delta` method.
 */
export type DeltaLoader<T> = (
    cursor: string | null,
    limit: number,
    success: SuccessCallback<Delta<T>>,
    failure: FailureCallback
) => void;

class DeltaUtils {

    /**
     * Asks for pages until `hasMore` is false and answers them as one: the latest of each changed record, the deleted
     * ids and the cursor to keep. On a `resync` it starts again with no cursor, and answers the whole list with
     * `resync` true: replace the stored list with `updated` rather than merging into it.
     */
    public loadAll = <T extends {id: string}>(
        loader: DeltaLoader<T>,
        cursor: string | null,
        limit: number,
        success: SuccessCallback<Delta<T>>,
        failure: FailureCallback
    ): void => {
        const updated = new Map<string, T>();
        const deleted = new Set<string>();
        let resync = false;

        const loadPage = (next: string | null): void => {
            loader(next, limit, page => {
                if (page.resync) {
                    if (next === null) {
                        failure("the server asked to resync a request with no cursor");
                        return;
                    }

                    updated.clear();
                    deleted.clear();
                    resync = true;
                    loadPage(null);
                    return;
                }

                page.updated.forEach(record => {
                    updated.set(record.id, record);
                    deleted.delete(record.id);
                });
                page.deleted.forEach(id => {
                    updated.delete(id);
                    deleted.add(id);
                });

                if (page.hasMore) {
                    loadPage(page.cursor);
                    return;
                }

                success({
                    updated: Array.from(updated.values()),
                    deleted: Array.from(deleted),
                    cursor: page.cursor,
                    hasMore: false,
                    resync: resync,
                });
            }, failure);
        }

        loadPage(cursor);
    }
}

export const deltaUtils = new DeltaUtils();
