
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import "./App.css";
import AuthForm from "./components/AuthForm";
import PlantImageUpload from "./components/PlantImageUpload";
import PlantTasks from "./components/PlantTasks";
import { supabase } from "./lib/supabase";

const TESTUUID: string = "159a2757-3be8-4e7c-90dc-93c8a949d589";

type SensorReading = {
  soil_moisture: number | null;
  temperature: number | null;
  humidity: number | null;
  timestamp: string;
};

const plant = {
  name: "Burro's Tail",
  species: "Sedum morganianum",
  perenualId: null as number | null,
  stage: "Growth stage not yet determined",
};

function PlantIllustration() {
  return (
    <svg
      className="plant-illustration"
      viewBox="0 0 240 240"
      role="img"
      aria-label="Illustration of a healthy green plant in a pot"
    >
      <circle cx="120" cy="112" r="98" fill="#edf4e8" />

      {/* Stems */}
      <g stroke="#467c52" strokeWidth="5" fill="none"
         strokeLinecap="round">
        <path d="M120 183 V65" />
        <path d="M120 139 Q86 100 63 94" />
        <path d="M120 152 Q160 111 178 96" />
        <path d="M120 109 Q145 79 145 58" />
      </g>

      {/* Leaves */}
      <g fill="#78a96c">
        <ellipse cx="100" cy="65" rx="20" ry="35"
          transform="rotate(-35 100 65)" />
        <ellipse cx="148" cy="60" rx="19" ry="32"
          transform="rotate(30 148 60)" />
        <ellipse cx="66" cy="94" rx="28" ry="16"
          transform="rotate(25 66 94)" />
        <ellipse cx="177" cy="96" rx="29" ry="17"
          transform="rotate(-25 177 96)" />
        <ellipse cx="91" cy="130" rx="25" ry="16"
          transform="rotate(30 91 130)" />
        <ellipse cx="153" cy="135" rx="25" ry="16"
          transform="rotate(-30 153 135)" />
      </g>

      <g fill="#a4c897">
        <ellipse cx="97" cy="68" rx="8" ry="20"
          transform="rotate(-35 97 68)" />
        <ellipse cx="146" cy="63" rx="8" ry="19"
          transform="rotate(30 146 63)" />
      </g>

      {/* Pot */}
      <path
        d="M78 172 H162 L151 218 H89 Z"
        fill="#d99b78"
      />
      <rect x="74" y="166" width="92" height="16"
        rx="6" fill="#bd7856" />
      <path d="M90 218 H150" stroke="#b97959"
        strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [sensorData, setSensorData] =
    useState<SensorReading | null>(null);
  const [sensorLoading, setSensorLoading] = useState(true);
  const [sensorError, setSensorError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        setAuthLoading(false);
      }
    );

    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;

    let cancelled = false;

    async function fetchSensorData() {
      const { data, error } = await supabase
        .from("sensor_readings")
        .select("soil_moisture, temperature, humidity, timestamp")
        .eq("plant_id", TESTUUID)
        .order("timestamp", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        console.error("Error fetching sensor data:", error);
        setSensorError(error.message);
      } else {
        setSensorData(data);
        setSensorError("");
      }

      setSensorLoading(false);
    }

    // Fetch immediately, then refresh every 30 seconds.
    void fetchSensorData();

    const interval = window.setInterval(() => {
      void fetchSensorData();
    }, 30000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [session]);

  const moisture = sensorData?.soil_moisture ?? null;
  const temperature = sensorData?.temperature ?? null;
  const humidity = sensorData?.humidity ?? null;

  const needsWaterSoon =
    moisture !== null && moisture < 25;

  const healthBars = [
    {
      label: "Soil Moisture",
      value: moisture !== null
        ? `${moisture.toFixed(1)}%`
        : "--",
      percent: moisture ?? 0,
      color: "#75a9dd",
    },
    {
      label: "Temperature",
      value: temperature !== null
        ? `${temperature.toFixed(1)}°C`
        : "--",
      // Visual scale only: 0-50°C maps to 0-100%.
      percent: temperature !== null
        ? Math.max(0, Math.min(100, temperature * 2))
        : 0,
      color: "#e5ad71",
    },
    {
      label: "Humidity",
      value: humidity !== null
        ? `${humidity.toFixed(1)}%`
        : "--",
      percent: humidity ?? 0,
      color: "#81b9a4",
    },
  ];

  const menuItems = [
    "Home",
    "Plant Health History",
    "Plant Insights",
    "Profile",
    "Sign Out",
  ];

  function handleMenuClick(item: string) {
    setMenuOpen(false);

    if (item === "Home") {
      setNotice("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (item === "Sign Out") {
      void supabase.auth.signOut();
    } else if (item === "Profile") {
      setNotice(
        session?.user.email
          ? `Signed in as ${session.user.email}`
          : "Profile page coming soon!"
      );
    } else {
      setNotice(`${item} page coming soon!`);
    }
  }

  if (authLoading) {
    return (
      <div className="app-shell">
        <p>Loading...</p>
      </div>
    );
  }

  if (!session) {
    return <AuthForm />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <div className="brand-name">ROOTCAUSE</div>
          <h1>My Garden</h1>

          {session.user.email && (
            <p className="signed-in-as">
              {session.user.email}
            </p>
          )}
        </div>

        <div className="menu-container">
          <button
            className="menu-button"
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            aria-controls="main-menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span className="menu-lines">
              <span />
              <span />
              <span />
            </span>
          </button>

          {menuOpen && (
            <nav className="dropdown-menu" id="main-menu">
              {menuItems.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleMenuClick(item)}
                >
                  {item}
                </button>
              ))}
            </nav>
          )}
        </div>
      </header>

      {notice && (
        <div className="notice" role="status">
          {notice}
          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
            type="button"
          >
            ×
          </button>
        </div>
      )}

      <section className="health-section">
        <div className="section-heading">
          <h2>Plant Health</h2>

          <span className="status-badge">
            {sensorLoading
              ? "Loading..."
              : sensorError
              ? "Connection error"
              : sensorData
              ? "Sensor data"
              : "No readings"}
          </span>
        </div>

        {sensorError && (
          <p role="alert" style={{ color: "#b42318" }}>
            Unable to load readings: {sensorError}
          </p>
        )}

        {sensorData && (
          <p className="sensor-updated">
            Last reading:{" "}
            {new Date(sensorData.timestamp).toLocaleString()}
          </p>
        )}

        <div className="health-bars">
          {healthBars.map((bar) => (
            <div className="health-item" key={bar.label}>
              <div className="health-label">
                <span>{bar.label}</span>
                <span>{bar.value}</span>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${bar.percent}%`,
                    backgroundColor: bar.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="plant-section">
        <div className="plant-image-container">
          <PlantIllustration />
        </div>

        <h2>{plant.name}</h2>
        <p className="species">{plant.species}</p>
        <span className="stage-badge">{plant.stage}</span>
      </section>

      <PlantImageUpload
        plantId={TESTUUID}
        userId={session.user.id}
      />

      <section className="tasks-section">
        <div className="section-heading">
          <h2>Sensor Alerts</h2>

          <span className="task-count">
            {moisture === null
              ? "No data"
              : needsWaterSoon
              ? "1 reminder"
              : "All clear"}
          </span>
        </div>

        {moisture === null ? (
          <div className="task-card">
            <div className="task-icon">🌱</div>
            <div className="task-content">
              <h3>Waiting for sensor data</h3>
              <p>
                Watering reminders will appear when soil
                moisture readings are available.
              </p>
            </div>
          </div>
        ) : needsWaterSoon ? (
          <div className="task-card">
            <div className="task-icon">💧</div>
            <div className="task-content">
              <h3>Check soil moisture</h3>
              <p>
                Current soil moisture: {moisture.toFixed(1)}%.
                Check your plant before watering.
              </p>

              <span className="task-tag">
                Test threshold: 25%
              </span>
            </div>
          </div>
        ) : (
          <div className="task-card">
            <div className="task-icon">🌱</div>
            <div className="task-content">
              <h3>No moisture alerts</h3>
              <p>
                Current soil moisture: {moisture.toFixed(1)}%.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Species-based plant care recommendations */}
      {plant.perenualId !== null ? (
        <PlantTasks speciesId={plant.perenualId} />
      ) : (
        <section className="tasks-section">
          <div className="section-heading">
            <h2>Upcoming Tasks</h2>
            <span className="task-count">Pending</span>
          </div>

          <div className="task-card">
            <div className="task-icon">🌿</div>
            <div className="task-content">
              <h3>Species-based recommendations</h3>
              <p>
                Care recommendations are pending species
                configuration.
              </p>
            </div>
          </div>
        </section>
      )}

      <footer className="app-footer">
        RootCause • Plant care made simple
      </footer>
    </div>
  );
}
