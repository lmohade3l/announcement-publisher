import type { IAnnouncement } from "../mocks";
import type { PublicationView } from "../publication-view";
import { StatusBadge } from "./StatusBadge";

interface Props {
  announcement: IAnnouncement;
  view: PublicationView;
  onPublishNew: () => void;
  onRepeat: (operationId: string) => void;
  onCheck: () => void;
}

const formatTime = (iso: string): string => new Date(iso).toLocaleString();

function Message({ view }: { view: PublicationView }) {
  switch (view.kind) {
    case "loading":
      return <>Loading status…</>;
    case "not-started":
      return <>Not published yet.</>;
    case "sending":
      return <>Sending the publish request…</>;
    case "processing":
      return <>Processing. This updates automatically.</>;
    case "published":
      return (
        <>
          Published on {formatTime(view.operation.publishedAt)}. Publication ID:{" "}
          {view.operation.publicationId}
        </>
      );
    case "rejected":
      return <>Rejected: {view.operation.reason}</>;
    case "unconfirmed":
      return (
        <>
          We could not confirm that the request arrived. Check the status, or repeat the same
          attempt: repeating it cannot create a second publication.
        </>
      );
  }
}

export function AnnouncementDetail({ announcement, view, onPublishNew, onRepeat, onCheck }: Props) {
  // A failed status check only matters while the outcome is still unknown.
  const outcomeKnown = view.kind === "published" || view.kind === "rejected";

  return (
    <section className="detail" aria-labelledby="detail-title">
      <h2 id="detail-title">{announcement.title}</h2>
      <p className="detail-body">{announcement.body}</p>

      <div className="detail-status">
        <StatusBadge view={view} />
        <p role="status">
          <Message view={view} />
        </p>
      </div>

      {view.checkFailed && !outcomeKnown && (
        <p className="detail-notice">
          Could not check the status. Retrying automatically.{" "}
          <button type="button" onClick={onCheck}>
            Check now
          </button>
        </p>
      )}

      <div className="detail-actions">
        {view.kind === "not-started" && (
          <button type="button" onClick={onPublishNew}>
            Publish
          </button>
        )}
        {view.kind === "rejected" && (
          <button type="button" onClick={onPublishNew}>
            Publish again
          </button>
        )}
        {(view.kind === "processing" || view.kind === "unconfirmed") && (
          <button type="button" onClick={onCheck}>
            Check status
          </button>
        )}
        {view.kind === "unconfirmed" && (
          <button type="button" onClick={() => onRepeat(view.operationId)}>
            Repeat same attempt
          </button>
        )}
      </div>
    </section>
  );
}
