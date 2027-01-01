import { useTheme } from "../context/ThemeContext";

function ThemeSwitcher() {
  const { mode, setMode } = useTheme();

  return (
    <div className="theme-switcher">
      <button
        className={mode === "light" ? "active" : ""}
        onClick={() => setMode("light")}
      >
        ☀ Light
      </button>

      <button
        className={mode === "dark" ? "active" : ""}
        onClick={() => setMode("dark")}
      >
        ☾ Dark
      </button>

      <button
        className={mode === "system" ? "active" : ""}
        onClick={() => setMode("system")}
      >
        ◉ System
      </button>
    </div>
  );
}

export default ThemeSwitcher;
