import { useEffect, useRef, useState } from "react";

function OriginMenu({ items = [], onSelect }) {
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("top right");
  const wrapperRef = useRef(null);

  useEffect(() => {
    const closeMenu = (event) => {
      if (!wrapperRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", closeMenu);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", closeMenu);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleToggle = (event) => {
    if (!open) {
      const rect = event.currentTarget.getBoundingClientRect();

      const vertical = rect.top > window.innerHeight / 2 ? "bottom" : "top";

      const horizontal = rect.left > window.innerWidth / 2 ? "right" : "left";

      setOrigin(`${vertical} ${horizontal}`);
    }

    setOpen(!open);
  };

  const selectItem = (item) => {
    onSelect?.(item.value);
    setOpen(false);
  };

  return (
    <div className="origin-menu" ref={wrapperRef}>
      <button
        className="origin-menu__trigger"
        type="button"
        aria-expanded={open}
        onClick={handleToggle}
      >
        Actions <span>⌄</span>
      </button>

      {open && (
        <div
          className="origin-menu__dropdown"
          style={{ transformOrigin: origin }}
          role="menu"
        >
          {items.map((item) => (
            <button
              key={item.value}
              type="button"
              role="menuitem"
              className="origin-menu__item"
              onClick={() => selectItem(item)}
            >
              {item.icon && <span>{item.icon}</span>}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default OriginMenu;
