import { useState } from "react";

function ProgressButton({
  children = "Start Analysis",
  duration = 2500,
  onComplete,
}) {
  const [status, setStatus] = useState("idle");

  const handleClick = () => {
    if (status === "loading") return;

    setStatus("loading");

    setTimeout(() => {
      setStatus("success");
      onComplete?.();

      setTimeout(() => {
        setStatus("idle");
      }, 1800);
    }, duration);
  };

  return (
    <button
      className={`progress-button ${status}`}
      onClick={handleClick}
      disabled={status === "loading"}
      type="button"
    >
      {status === "idle" && <span>{children}</span>}

      {status === "loading" && (
        <>
          <span className="progress-button__spinner" />
          <span>Processing...</span>
        </>
      )}

      {status === "success" && (
        <>
          <span className="progress-button__check">✓</span>
          <span>Completed</span>
        </>
      )}
    </button>
  );
}

export default ProgressButton;
