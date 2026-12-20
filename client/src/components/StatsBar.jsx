import { STATUSES } from '../api/applications.js';

export default function StatsBar({ stats, active, onSelect }) {
  if (!stats) return null;
  return (
    <div className="stats" role="group" aria-label="Filter by status">
      <button className={`stat ${active === '' ? 'on' : ''}`} onClick={() => onSelect('')}>
        <strong>{stats.total}</strong>
        <span>All</span>
      </button>
      {STATUSES.map((s) => (
        <button
          key={s}
          className={`stat s-${s.toLowerCase()} ${active === s ? 'on' : ''}`}
          onClick={() => onSelect(active === s ? '' : s)}
        >
          <strong>{stats.byStatus[s] ?? 0}</strong>
          <span>{s}</span>
        </button>
      ))}
    </div>
  );
}
