import { useRef, useState } from "react";

function VelocityTilt({ children, className = "" }) {
  const cardRef = useRef(null);
  const lastPosition = useRef({ x: 0, y: 0, time: 0 });
  const [tilt, setTilt] = useState({ x: 0, y: 0, speed: 0 });

  const handlePointerMove = (event) => {
    const card = cardRef.current;
    if (!card) return;

    const rect = card.getBoundingClientRect();

    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    const now = performance.now();
    const previous = lastPosition.current;

    const distance = Math.hypot(
      event.clientX - previous.x,
      event.clientY - previous.y,
    );

    const elapsed = Math.max(now - previous.time, 1);
    const speed = Math.min(distance / elapsed, 2);

    lastPosition.current = {
      x: event.clientX,
      y: event.clientY,
      time: now,
    };

    setTilt({
      x: (0.5 - y) * 12,
      y: (x - 0.5) * 12,
      speed,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0, speed: 0 });
  };

  return (
    <div
      ref={cardRef}
      className={`velocity-tilt ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        "--tilt-x": `${tilt.x}deg`,
        "--tilt-y": `${tilt.y}deg`,
        "--tilt-speed": tilt.speed,
      }}
    >
      {children}
    </div>
  );
}

export default VelocityTilt;
