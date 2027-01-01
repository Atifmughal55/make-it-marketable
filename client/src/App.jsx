import { useState, useEffect } from "react";
import Skeleton, { SkeletonCard } from "./components/ui/Skeleton";
import Tabs from "./components/ui/Tabs";
import Toggle from "./components/ui/Toggle";
import OriginMenu from "./components/ui/OriginMenu";
import ProgressButton from "./components/ui/ProgressButton";

function App() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [notifications, setNotifications] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div style={{ padding: "40px" }}>
      <h1>Make It Marketable</h1>

      <h3 style={{ margin: "30px 0 15px" }}>Skeleton Handoff</h3>

      {loading ? (
        <>
          <SkeletonCard />
          <div style={{ marginTop: "12px" }}>
            <SkeletonCard />
          </div>
        </>
      ) : (
        <div>
          <h3>Popular Apps</h3>
          <p>App data loaded successfully!</p>
        </div>
      )}

      <h3 style={{ margin: "40px 0 15px" }}>Tab Pill Glide</h3>

      <Tabs
        items={[
          { label: "All Apps", value: "all" },
          { label: "Trending", value: "trending" },
          { label: "Popular", value: "popular" },
        ]}
        onChange={setActiveTab}
      />

      <p style={{ marginTop: "15px" }}>Selected tab: {activeTab}</p>

      <h3 style={{ margin: "40px 0 15px" }}>Toggle Squash</h3>

      <Toggle
        checked={notifications}
        onChange={setNotifications}
        label="Enable notifications"
      />

      <p>Notifications: {notifications ? "ON" : "OFF"}</p>

      <h3 style={{ margin: "40px 0 15px" }}>Origin-Aware Menu</h3>

      <OriginMenu
        items={[
          { label: "View Details", value: "details", icon: "↗" },
          { label: "Edit App", value: "edit", icon: "✎" },
          { label: "Delete App", value: "delete", icon: "⌫" },
        ]}
        onSelect={(value) => console.log("Selected:", value)}
      />

      <h3 style={{ margin: "40px 0 15px" }}>Button to Progress</h3>

      <ProgressButton
        duration={2500}
        onComplete={() => console.log("Analysis completed!")}
      >
        Start Analysis
      </ProgressButton>
    </div>
  );
}

export default App;
