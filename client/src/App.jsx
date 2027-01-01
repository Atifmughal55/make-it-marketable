import { useState, useEffect } from "react";
import Skeleton, { SkeletonCard } from "./components/ui/Skeleton";
import Tabs from "./components/ui/Tabs";
import Toggle from "./components/ui/Toggle";
import OriginMenu from "./components/ui/OriginMenu";
import ProgressButton from "./components/ui/ProgressButton";
import VelocityTilt from "./components/ui/VelocityTilt";
import HoldToConfirm from "./components/ui/HoldToConfirm";
import LiquidHeart from "./components/ui/LiquidHeart";

function App() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [notifications, setNotifications] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <main className="playground">
      <header className="playground-header">
        <div>
          <span className="playground-eyebrow">UI COMPONENT LAB</span>
          <h1>Make It Marketable</h1>
          <p>Explore our interactive design system.</p>
        </div>
        <span className="playground-version">v1.0</span>
      </header>

      <section className="effects-grid">
        <article className="effect-card">
          <span className="effect-number">01</span>
          <h2>Skeleton Handoff</h2>
          <p className="effect-description">
            Loading placeholders transition into content.
          </p>
          {loading ? (
            <>
              <SkeletonCard />
              <div style={{ marginTop: 12 }}>
                <SkeletonCard />
              </div>
            </>
          ) : (
            <div className="loaded-content">
              <h3>Popular Apps</h3>
              <p>App data loaded successfully!</p>
            </div>
          )}
        </article>

        <article className="effect-card">
          <span className="effect-number">02</span>
          <h2>Tab Pill Glide</h2>
          <p className="effect-description">
            Animated navigation between categories.
          </p>
          <Tabs
            items={[
              { label: "All Apps", value: "all" },
              { label: "Trending", value: "trending" },
              { label: "Popular", value: "popular" },
            ]}
            onChange={setActiveTab}
          />
          <p className="effect-status">Selected: {activeTab}</p>
        </article>

        <article className="effect-card">
          <span className="effect-number">03</span>
          <h2>Toggle Squash</h2>
          <p className="effect-description">
            A playful animated settings switch.
          </p>
          <Toggle
            checked={notifications}
            onChange={setNotifications}
            label="Enable notifications"
          />
          <p className="effect-status">
            Notifications: {notifications ? "ON" : "OFF"}
          </p>
        </article>

        <article className="effect-card">
          <span className="effect-number">04</span>
          <h2>Origin-Aware Menu</h2>
          <p className="effect-description">
            A contextual menu with an origin-based animation.
          </p>
          <OriginMenu
            items={[
              { label: "View Details", value: "details", icon: "↗" },
              { label: "Edit App", value: "edit", icon: "✎" },
              { label: "Delete App", value: "delete", icon: "⌫" },
            ]}
            onSelect={(value) => console.log("Selected:", value)}
          />
        </article>

        <article className="effect-card">
          <span className="effect-number">05</span>
          <h2>Button to Progress</h2>
          <p className="effect-description">
            Button transforms into a progress state.
          </p>
          <ProgressButton
            duration={2500}
            onComplete={() => console.log("Analysis completed!")}
          >
            Start Analysis
          </ProgressButton>
        </article>

        <article className="effect-card">
          <span className="effect-number">06</span>
          <h2>Velocity Tilt</h2>
          <p className="effect-description">
            A card that responds to mouse movement.
          </p>
          <VelocityTilt>
            <div className="tilt-demo-card">
              <h3>Popular App</h3>
              <p>Move your mouse over this card.</p>
              <strong>4.8 ★ Rating</strong>
            </div>
          </VelocityTilt>
        </article>

        <article className="effect-card">
          <span className="effect-number">07</span>
          <h2>Hold to Confirm</h2>
          <p className="effect-description">
            Hold the button to confirm an action.
          </p>
          <HoldToConfirm
            duration={1500}
            onConfirm={() => alert("Action Confirmed!")}
          >
            Delete Account
          </HoldToConfirm>
        </article>

        <article className="effect-card">
          <span className="effect-number">08</span>
          <h2>Liquid Heart</h2>
          <p className="effect-description">
            An animated interactive like button.
          </p>
          <LiquidHeart />
        </article>
      </section>

      <footer className="playground-footer">
        Make It Marketable · Interactive Component Playground
      </footer>
    </main>
  );
}

export default App;
