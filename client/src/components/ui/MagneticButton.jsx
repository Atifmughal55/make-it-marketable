import { useRef } from "react";

function MagneticButton({
  children,
  onClick,
  type = "button",
  disabled = false,
}) {
  const buttonRef = useRef(null);

  const handleMove = (e) => {
    if (e.pointerType !== "mouse" || disabled) return;

    const button = buttonRef.current;
    const rect = button.getBoundingClientRect();

    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    button.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
  };

  const handleLeave = () => {
    if (buttonRef.current) {
      buttonRef.current.style.transform = "translate(0, 0)";
    }
  };

  return (
    <button
      ref={buttonRef}
      type={type}
      className="magnetic-button"
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      disabled={disabled}
    >
      <span>{children}</span>
    </button>
  );
}

export default MagneticButton;
