export default function LoadingSpinner({ size = 24, center = false }) {
  const el = (
    <div
      className="spinner"
      style={{ width: size, height: size }}
      role="status"
      aria-label="Loading"
    />
  );

  if (center) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '40px 0' }}>
        {el}
      </div>
    );
  }
  return el;
}
