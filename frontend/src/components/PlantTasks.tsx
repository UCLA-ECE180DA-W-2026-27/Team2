
import { useEffect, useState } from "react";

type Task = {
  id: string;
  category: string;
  title: string;
  description: string;
};

type PlantCareResponse = {
  species_id: number;
  common_name: string;
  scientific_name: string;
  source: string;
  tasks: Task[];
};

const icons: Record<string, string> = {
  watering: "💧",
  sunlight: "☀️",
  maintenance: "🌱",
  temperature: "🌡️",
};

export default function PlantTasks({
  speciesId,
}: {
  speciesId: number;
}) {
  const [data, setData] =
    useState<PlantCareResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadTasks() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const response = await fetch(
          `/api/plant/${speciesId}/tasks`,
          { signal: controller.signal }
        );

        if (response.status === 404) {
          throw new Error(
            "Care requirements are not available for this species yet."
          );
        }

        if (!response.ok) {
  const errorData = await response.json().catch(() => null);

  throw new Error(
    errorData?.detail ||
    "Unable to load plant recommendations."
  );
}

        const result = await response.json();
        setData(result);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTasks();

    return () => controller.abort();
  }, [speciesId]);

  return (
    <section className="tasks-section">
      <div className="section-heading">
        <h2>Upcoming Tasks</h2>
        <span className="task-count">
          {loading
            ? "Loading..."
            : error
            ? "Unavailable"
            : `${data?.tasks.length ?? 0} suggestions`}
        </span>
      </div>

      {loading && <p>Loading plant care recommendations...</p>}

      {error && <p role="alert">{error}</p>}

      {data && (
        <>
          <p>
            Care recommendations for {data.common_name}
          </p>

          {data.tasks.map((task) => (
            <div className="task-card" key={task.id}>
              <div className="task-icon">
                {icons[task.category] ?? "🌿"}
              </div>

              <div className="task-content">
                <h3>{task.title}</h3>
                <p>{task.description}</p>

                <span className="task-tag">
                  Species-specific recommendation
                </span>
              </div>
            </div>
          ))}

          {data.tasks.length === 0 && (
            <p>No care recommendations available.</p>
          )}
        </>
      )}
    </section>
  );
}
