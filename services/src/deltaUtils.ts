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

// the most pages in a row that may say `hasMore` and hold nothing new before loadAll gives up
const MAX_IDLE_PAGES = 100;

class DeltaUtils {

    /**
     * Asks for pages until `hasMore` is false and answers them as one: the latest of each changed record, the deleted
     * ids and the cursor to keep. On a `resync` it starts again with no cursor, and answers the whole list with
     * `resync` true: replace the stored list with `updated` rather than merging into it. It calls `failure` instead of
     * asking forever when the server asks for a second resync, answers `hasMore` with the cursor just sent, or keeps
     * answering `hasMore` with nothing new.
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
        const seen = new Set<string>();
        let idle = 0;

        const loadPage = (next: string | null): void => {
            loader(next, limit, page => {
                if (page.resync) {
                    if (next === null) {
                        failure("the server asked to resync a request with no cursor");
                        return;
                    }

                    if (resync) {
                        failure("the server asked to resync twice");
                        return;
                    }

                    updated.clear();
                    deleted.clear();
                    seen.clear();
                    idle = 0;
                    resync = true;
                    loadPage(null);
                    return;
                }

                const before = seen.size;

                page.updated.forEach(record => {
                    seen.add(JSON.stringify(record));
                    updated.set(record.id, record);
                    deleted.delete(record.id);
                });
                page.deleted.forEach(id => {
                    seen.add(`deleted:${id}`);
                    updated.delete(id);
                    deleted.add(id);
                });

                if (page.hasMore) {
                    if (page.cursor === next) {
                        failure("the server has more but did not move the cursor");
                        return;
                    }

                    // a cursor can differ each time and lead nowhere; a page can also hold nothing and lead somewhere
                    idle = seen.size === before ? idle + 1 : 0;

                    if (idle >= MAX_IDLE_PAGES) {
                        failure("the server has more but keeps answering nothing new");
                        return;
                    }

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
