import { useState } from 'react';
import * as api from './api/applications.js';
import ApplicationForm from './components/ApplicationForm.jsx';
import ApplicationList from './components/ApplicationList.jsx';
import StatsBar from './components/StatsBar.jsx';
import { useApplications } from './hooks/useApplications.js';

export default function App() {
  const [editing, setEditing] = useState(null);
  const { items, stats, status, setStatus, search, setSearch, loading, error, setError, load } = useApplications();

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
