import type { IAnnouncement } from "../mocks";
import type { PublicationView } from "../publication-view";
import { StatusBadge } from "./StatusBadge";

interface Props {
  announcements: readonly IAnnouncement[];
  selectedId: string | undefined;
  viewOf: (announcementId: string) => PublicationView;
  onSelect: (announcementId: string) => void;
}

// Every announcement shows its own status, so results stay visible whatever is selected.
export function AnnouncementList({ announcements, selectedId, viewOf, onSelect }: Props) {
  return (
    <ul className="list">
      {announcements.map((announcement) => (
        <li key={announcement.id}>
          <button
            type="button"
            className="list-item"
            aria-current={announcement.id === selectedId}
            onClick={() => onSelect(announcement.id)}
          >
            <span className="list-title">{announcement.title}</span>
            <StatusBadge view={viewOf(announcement.id)} />
          </button>
        </li>
      ))}
    </ul>
  );
}
