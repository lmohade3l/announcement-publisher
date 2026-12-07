import { useState } from "react";
import { ANNOUNCEMENT_SCENARIOS, type AnnouncementScenario } from "../mocks";
import { operationsQueryKey } from "../publication-queries";
import { pendingAttempts, queryClient, service } from "../services";

// Development aid, not part of the product (docs/decisions/0008).
export function SimulatorPanel() {
  // The service cannot notify us when its scenario changes, so we keep a copy.
  const [scenario, setScenario] = useState<AnnouncementScenario>(() => service.getScenario());

  const choose = (next: AnnouncementScenario) => {
    service.setScenario(next);
    setScenario(next);
  };

  const reset = () => {
    service.reset();
    // Attempts remembered from before the reset no longer exist in the service.
    pendingAttempts.clear();
    setScenario(service.getScenario());
    void queryClient.invalidateQueries({ queryKey: operationsQueryKey });
  };

  return (
    <aside className="simulator" aria-label="Simulator">
      <h2>Simulator</h2>
      <label>
        Scenario for new publications
        <select
          value={scenario}
          onChange={(event) => {
            const next = ANNOUNCEMENT_SCENARIOS.find((name) => name === event.target.value);
            if (next) choose(next);
          }}
        >
          {ANNOUNCEMENT_SCENARIOS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <button type="button" onClick={reset}>
        Reset service
      </button>
    </aside>
  );
}
