// Composition root: the one service, store and query client the running app uses.
import { QueryClient } from "@tanstack/react-query";
import { createAnnouncementMock } from "./mocks";
import { createPendingAttemptStore } from "./pending-attempts";
import { forgetConfirmedAttempts, operationsQueryOptions, publishMutationOptions } from "./publication-queries";

export const service = createAnnouncementMock();
export const pendingAttempts = createPendingAttemptStore(sessionStorage);
export const queryClient = new QueryClient();

const dependencies = { service, pendingAttempts, queryClient };
export const operationsQuery = operationsQueryOptions(dependencies);
export const publishMutation = publishMutationOptions(dependencies);

// Runs for the whole life of the page, so it is never unsubscribed.
forgetConfirmedAttempts(dependencies);
