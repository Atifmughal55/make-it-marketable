import { useLayoutEffect, useRef, useState } from "react";

function Tabs({ items = [], onChange }) {
  const [activeValue, setActiveValue] = useState(items[0]?.value);

  const containerRef = useRef(null);
  const indicatorRef = useRef(null);

  const handleChange = (value) => {
    setActiveValue(value);
    onChange?.(value);
  };

  useLayoutEffect(() => {
    const container = containerRef.current;
    const indicator = indicatorRef.current;

    if (!container || !indicator) return;

    const updateIndicator = (animate = true) => {
      const button = Array.from(
        container.querySelectorAll("[data-tab-value]"),
      ).find((element) => element.dataset.tabValue === activeValue);

      if (!button) return;

      if (!animate) {
        indicator.style.transition = "none";
      }

      indicator.style.width = `${button.offsetWidth}px`;
      indicator.style.transform = `translate3d(${button.offsetLeft}px, 0, 0)`;

      if (!animate) {
        indicator.getBoundingClientRect();
        indicator.style.transition = "";
      }
    };

    updateIndicator();

    const observer = new ResizeObserver(() => {
      updateIndicator(false);
    });

    observer.observe(container);

    return () => observer.disconnect();
  }, [activeValue, items]);

  return (
    <div className="tab-pill-glide" ref={containerRef}>
      <span ref={indicatorRef} className="tab-pill-glide__indicator" />

      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          data-tab-value={item.value}
          className={`tab-pill-glide__button ${
            activeValue === item.value ? "active" : ""
          }`}
          onClick={() => handleChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export default Tabs;
