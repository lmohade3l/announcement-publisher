import type { PublicationView } from "../publication-view";

const labels: Record<PublicationView["kind"], string> = {
  loading: "Loading…",
  "not-started": "Not published",
  sending: "Sending…",
  processing: "Processing",
  published: "Published",
  rejected: "Rejected",
  unconfirmed: "Unconfirmed",
};

export function StatusBadge({ view }: { view: PublicationView }) {
  return <span className={`badge badge-${view.kind}`}>{labels[view.kind]}</span>;
}
