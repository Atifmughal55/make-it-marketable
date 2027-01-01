import { useState, useEffect } from "react";
import Skeleton, { SkeletonCard } from "./components/ui/Skeleton";
import Tabs from "./components/ui/Tabs";

function App() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");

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
    </div>
  );
}

export default App;
