import { useRef, useState } from "react";

function HoldToConfirm({
  children = "Hold to Confirm",
  onConfirm,
  duration = 1500,
}) {
  const [progress, setProgress] = useState(0);
  const timerRef = useRef(null);
  const startRef = useRef(null);
  const frameRef = useRef(null);

  const startHold = () => {
    if (timerRef.current) return;

    startRef.current = performance.now();

    const update = () => {
      const elapsed = performance.now() - startRef.current;
      const value = Math.min(elapsed / duration, 1);

      setProgress(value);

      if (value >= 1) {
        cancelHold();
        setProgress(0);
        onConfirm?.();
        return;
      }

      frameRef.current = requestAnimationFrame(update);
    };

    frameRef.current = requestAnimationFrame(update);
    timerRef.current = true;
  };

  const cancelHold = () => {
    cancelAnimationFrame(frameRef.current);
    timerRef.current = null;
    startRef.current = null;
  };

  const stopHold = () => {
    cancelHold();
    setProgress(0);
  };

  return (
    <button
      className="hold-confirm"
      style={{ "--hold-progress": progress }}
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="hold-confirm__progress" />
      <span className="hold-confirm__text">
        {progress > 0 ? "Keep holding..." : children}
      </span>
    </button>
  );
}

export default HoldToConfirm;
