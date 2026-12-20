import { useCallback, useEffect, useState } from 'react';
import * as api from './api/applications.js';
import ApplicationForm from './components/ApplicationForm.jsx';
import ApplicationList from './components/ApplicationList.jsx';
import StatsBar from './components/StatsBar.jsx';

export default function App() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Debounce the search box so we don't hit the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    try {
      const [list, s] = await Promise.all([
        api.listApplications({ status, search: debouncedSearch }),
        api.getStats(),
      ]);
      setItems(list);
      setStats(s);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [status, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (data) => {
    await api.createApplication(data);
    await load();
  };

  const handleUpdate = async (data) => {
    await api.updateApplication(editing._id, data);
    setEditing(null);
    await load();
  };

  const handleStatusChange = async (app, next) => {
    try {
      await api.updateApplication(app._id, { status: next });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (app) => {
    if (!window.confirm(`Delete "${app.role}" at ${app.company}?`)) return;
    try {
      await api.deleteApplication(app._id);
      if (editing?._id === app._id) setEditing(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="app">
      <header>
        <h1>JobTrack</h1>
        <p>Keep every application, interview and offer in one place.</p>
      </header>

      {error && (
        <div className="banner" role="alert">
          {error}
          <button onClick={() => setError('')} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      <StatsBar stats={stats} active={status} onSelect={setStatus} />

      <div className="layout">
        <aside>
          <ApplicationForm
            initial={editing}
            onSubmit={editing ? handleUpdate : handleCreate}
            onCancel={() => setEditing(null)}
          />
        </aside>

        <main>
          <input
            className="search"
            type="search"
            placeholder="Search company or role…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search applications"
          />
          {loading ? (
            <p className="empty">Loading…</p>
          ) : (
            <ApplicationList
              items={items}
              onStatusChange={handleStatusChange}
              onEdit={setEditing}
              onDelete={handleDelete}
            />
          )}
        </main>
      </div>
    </div>
  );
}
