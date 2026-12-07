import { hashKey, mutationOptions, queryOptions, type QueryClient } from "@tanstack/react-query";
import { AnnouncementMockError, type IAnnouncementService, type PublicationOperation } from "./mocks";
import type { PendingAttemptStore } from "./pending-attempts";

export const operationsQueryKey = ["operations"] as const;
export const publishMutationKey = ["publish"] as const;

export const POLL_INTERVAL_MS = 1_000;
const MAX_RETRY_DELAY_MS = 5_000;

export interface PublishVariables {
  announcementId: string;
  operationId: string;
}

interface Dependencies {
  service: IAnnouncementService;
  pendingAttempts: PendingAttemptStore;
  queryClient: QueryClient;
}

const isTemporaryStatusFailure = (error: unknown): boolean =>
  error instanceof AnnouncementMockError && error.code === "STATUS_UNAVAILABLE";

// Poll while something can still change. See docs/decisions/0007.
const needsPolling = (
  operations: readonly PublicationOperation[] | undefined,
  publishesInFlight: number,
): boolean =>
  operations === undefined ||
  publishesInFlight > 0 ||
  operations.some((operation) => operation.status === "processing");

// The only source of publication data (docs/decisions/0004).
export const operationsQueryOptions = ({ service, queryClient }: Dependencies) =>
  queryOptions({
    queryKey: operationsQueryKey,
    queryFn: () => service.listOperations(),
    refetchInterval: (query) =>
      needsPolling(query.state.data, queryClient.isMutating({ mutationKey: publishMutationKey }))
        ? POLL_INTERVAL_MS
        : false,
    retry: (_failureCount, error) => isTemporaryStatusFailure(error),
    retryDelay: (failureCount) => Math.min(POLL_INTERVAL_MS * 2 ** failureCount, MAX_RETRY_DELAY_MS),
  });

export const publishMutationOptions = ({ service, pendingAttempts, queryClient }: Dependencies) =>
  mutationOptions({
    mutationKey: publishMutationKey,
    mutationFn: ({ announcementId, operationId }: PublishVariables) => {
      // Remember the ID before sending: if the response is lost, it is the only way
      // to repeat this attempt without creating a second publication.
      pendingAttempts.add({ announcementId, operationId });
      const request = service.publish(announcementId, operationId);
      // Show progress while a slow response is pending. The published data itself is
      // never displayed from the response; the list is the only source.
      void queryClient.refetchQueries({ queryKey: operationsQueryKey });
      return request;
    },
    // Success or error, read the real state. Returning the promise keeps the mutation
    // "in flight" until that read is done, so the view does not flash "unconfirmed".
    onSettled: () => queryClient.invalidateQueries({ queryKey: operationsQueryKey }),
  });

// An operation the service lists is confirmed, so its attempt is no longer "pending".
// This runs only when a list is stored in the cache. Doing it inside the read itself is
// wrong: a read can be replaced by a newer one and its result discarded, and the
// announcement would then look unpublished until the next read lands.
export const forgetConfirmedAttempts = ({ pendingAttempts, queryClient }: Dependencies): (() => void) =>
  queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== "updated" || event.action.type !== "success") return;
    if (event.query.queryHash !== hashKey(operationsQueryKey)) return;
    const operations = queryClient.getQueryData<PublicationOperation[]>(operationsQueryKey);
    if (operations) pendingAttempts.removeListed(operations);
  });
