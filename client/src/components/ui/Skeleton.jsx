function Skeleton({ width = "100%", height = "16px", radius = "8px" }) {
  return (
    <div
      className="skeleton"
      style={{
        width,
        height,
        borderRadius: radius,
      }}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <Skeleton width="45px" height="45px" radius="12px" />

      <div className="skeleton-content">
        <Skeleton width="65%" height="18px" />
        <Skeleton width="90%" height="12px" />
        <Skeleton width="40%" height="12px" />
      </div>
    </div>
  );
}

export default Skeleton;
