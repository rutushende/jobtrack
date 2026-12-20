import { STATUSES } from '../api/applications.js';

const fmt = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export default function ApplicationList({ items, onStatusChange, onEdit, onDelete }) {
  if (items.length === 0) {
    return <p className="empty">No applications match. Add one to get started.</p>;
  }

  return (
    <ul className="list">
      {items.map((a) => (
        <li key={a._id} className="card item">
          <div className="main">
            <h3>
              {a.jobUrl ? (
                <a href={a.jobUrl} target="_blank" rel="noreferrer noopener">
                  {a.role}
                </a>
              ) : (
                a.role
              )}
            </h3>
            <p className="meta">
              {a.company}
              {a.location && ` · ${a.location}`} · {fmt(a.appliedDate)}
            </p>
            {a.notes && <p className="notes">{a.notes}</p>}
          </div>
          <div className="side">
            <select
              className={`badge s-${a.status.toLowerCase()}`}
              value={a.status}
              aria-label={`Status for ${a.role} at ${a.company}`}
              onChange={(e) => onStatusChange(a, e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <div className="actions">
              <button onClick={() => onEdit(a)}>Edit</button>
              <button className="danger" onClick={() => onDelete(a)}>
                Delete
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
