// Generates a deterministic gradient avatar when no profile picture is available
const GRADIENTS = [
  ['#7C3AED', '#EC4899'],
  ['#3B82F6', '#06B6D4'],
  ['#10B981', '#3B82F6'],
  ['#F59E0B', '#EF4444'],
  ['#6366F1', '#8B5CF6'],
  ['#EC4899', '#F97316'],
  ['#14B8A6', '#6366F1'],
];

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export default function AvatarPlaceholder({ name = '?', size = 44, className = '' }) {
  const idx = hashString(name) % GRADIENTS.length;
  const [from, to] = GRADIENTS[idx];
  const initial = (name?.[0] ?? '?').toUpperCase();
  const fontSize = Math.max(size * 0.38, 11);

  return (
    <div
      className={`avatar ${className}`}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${from}, ${to})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize,
        fontWeight: 700,
        color: 'white',
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      {initial}
    </div>
  );
}
