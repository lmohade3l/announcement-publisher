import { useState } from "react";
import "./App.css";
import { AnnouncementDetail } from "./components/AnnouncementDetail";
import { AnnouncementList } from "./components/AnnouncementList";
import { SimulatorPanel } from "./components/SimulatorPanel";
import { useAnnouncements, usePublications, usePublish } from "./hooks";

export function App() {
  const announcements = useAnnouncements();
  const { viewOf, checkNow } = usePublications();
  const { publishNew, repeat } = usePublish();
  // Selection only decides what is shown; every action carries its own announcement ID.
  const [selectedId, setSelectedId] = useState<string>();

  const list = announcements.data ?? [];
  const selected = list.find((announcement) => announcement.id === selectedId) ?? list[0];

  return (
    <main className="app">
      <h1>Announcement Publisher</h1>

      {announcements.isError && (
        <p role="alert">
          Could not load the announcements.{" "}
          <button type="button" onClick={() => void announcements.refetch()}>
            Try again
          </button>
        </p>
      )}
      {announcements.isPending && <p>Loading announcements…</p>}

      {selected && (
        <div className="layout">
          <AnnouncementList
            announcements={list}
            selectedId={selected.id}
            viewOf={viewOf}
            onSelect={setSelectedId}
          />
          <AnnouncementDetail
            announcement={selected}
            view={viewOf(selected.id)}
            onPublishNew={() => publishNew(selected.id)}
            onRepeat={(operationId) => repeat(selected.id, operationId)}
            onCheck={checkNow}
          />
        </div>
      )}

      <SimulatorPanel />
    </main>
  );
}
