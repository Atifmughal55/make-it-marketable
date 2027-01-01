function Toggle({ checked, onChange, label = "Enable notifications" }) {
  return (
    <label className="squash-toggle">
      <span>{label}</span>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`squash-toggle__switch ${checked ? "is-on" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span className="squash-toggle__thumb" />
      </button>
    </label>
  );
}

export default Toggle;
