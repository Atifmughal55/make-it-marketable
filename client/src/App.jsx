import SearchExpand from "./components/ui/SearchExpand";
import MagneticButton from "./components/ui/MagneticButton";

function App() {
  const handleSearch = (query) => {
    console.log("Search:", query);
  };

  return (
    <div style={{ padding: "40px" }}>
      <h1>Make It Marketable</h1>

      <h3 style={{ marginTop: "40px" }}>Search Expand</h3>

      <SearchExpand placeholder="Search apps..." onSearch={handleSearch} />

      <h3 style={{ marginTop: "40px" }}>Magnetic Button</h3>

      <MagneticButton onClick={() => alert("Button clicked!")}>
        Explore Apps
      </MagneticButton>
    </div>
  );
}

export default App;
