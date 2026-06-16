import { useNavigate } from 'react-router-dom';

const GENRE_COLORS = {
  'hip hop': 'purple', 'music': 'purple', 'music production': 'purple', 'rap': 'purple',
  'digital art': 'pink', 'illustration': 'pink', 'painting': 'pink', 'visual art': 'pink',
  'dance': 'badge-orange', 'choreography': 'badge-orange',
  'photography': 'teal', 'portrait photography': 'teal',
  'film': 'blue', 'cinematography': 'blue',
  'poetry': 'badge-indigo', 'writing': 'badge-indigo', 'lyrics': 'badge-indigo',
  'fashion': 'badge-red',
};

function getColorClass(tag) {
  const lower = tag.toLowerCase();
  for (const [key, cls] of Object.entries(GENRE_COLORS)) {
    if (lower.includes(key)) return cls;
  }
  return 'purple';
}

export default function TagBadge({ tag, onClick }) {
  const navigate = useNavigate();

  const handleClick = (e) => {
    e.stopPropagation();
    if (onClick) onClick(tag);
    else navigate(`/explore?tag=${encodeURIComponent(tag)}`);
  };

  return (
    <span className="tag-chip" onClick={handleClick}>
      #{tag}
    </span>
  );
}
