import { useMutation, useMutationState, useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { derivePublicationView, type PublicationView } from "./publication-view";
import { publishMutationKey, type PublishVariables } from "./publication-queries";
import { operationsQuery, pendingAttempts, publishMutation, service } from "./services";

export const useAnnouncements = () =>
  useQuery({ queryKey: ["announcements"], queryFn: () => service.getAnnouncements() });

const isPublishVariables = (value: unknown): value is PublishVariables =>
  typeof value === "object" &&
  value !== null &&
  "operationId" in value &&
  typeof value.operationId === "string";

// One view per announcement, built from the service's list (the only source of
// publication data), our pending attempts, and the requests in flight.
export const usePublications = () => {
  const operations = useQuery(operationsQuery);
  const attempts = useSyncExternalStore(pendingAttempts.subscribe, pendingAttempts.getSnapshot);
  // `useMutation` follows one request; this sees every publish request in flight.
  const sendingIds = useMutationState({
    filters: { mutationKey: publishMutationKey, status: "pending" },
    select: (mutation) =>
      isPublishVariables(mutation.state.variables) ? mutation.state.variables.operationId : undefined,
  });
  const sendingOperationIds = new Set(sendingIds.filter((id) => id !== undefined));
  const checkFailed = operations.failureCount > 0 || operations.isError;

  return {
    viewOf: (announcementId: string): PublicationView =>
      derivePublicationView({
        announcementId,
        operations: operations.data,
        checkFailed,
        pendingAttempts: attempts,
        sendingOperationIds,
      }),
    // The manual status check: the same list read the automatic polling does.
    checkNow: () => void operations.refetch(),
  };
};

export const usePublish = () => {
  const { mutate } = useMutation(publishMutation);
  return {
    // A deliberate new attempt: a new operation ID.
    publishNew: (announcementId: string) =>
      mutate({ announcementId, operationId: crypto.randomUUID() }),
    // Repeating an unconfirmed attempt: the same operation ID, never a new one.
    repeat: (announcementId: string, operationId: string) =>
      mutate({ announcementId, operationId }),
  };
};
