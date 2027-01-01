import { useState } from "react";

function SearchExpand({ placeholder = "Search anything...", onSearch }) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch?.(query);
  };

  return (
    <form
      className={`search-expand ${expanded ? "expanded" : ""}`}
      onSubmit={handleSubmit}
    >
      <button
        type="button"
        className="search-icon"
        onClick={() => setExpanded(!expanded)}
        aria-label="Toggle search"
      >
        <span>⌕</span>
      </button>

      <input
        type="search"
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setExpanded(true)}
        aria-label="Search"
      />

      {expanded && (
        <button
          type="button"
          className="search-close"
          onClick={() => {
            setQuery("");
            setExpanded(false);
          }}
          aria-label="Close search"
        >
          ×
        </button>
      )}
    </form>
  );
}

export default SearchExpand;
