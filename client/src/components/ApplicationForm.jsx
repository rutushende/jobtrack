import { useEffect, useState } from 'react';
import { STATUSES } from '../api/applications.js';

const EMPTY = { company: '', role: '', status: 'Applied', location: '', jobUrl: '', appliedDate: '', notes: '' };

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Used for both "add" and "edit": pass `initial` to edit an existing application.
export default function ApplicationForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(initial ? { ...EMPTY, ...initial, appliedDate: toDateInput(initial.appliedDate) } : EMPTY);
    setErrors([]);
  }, [initial]);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const problems = [];
    if (!form.company.trim()) problems.push('Company is required');
    if (!form.role.trim()) problems.push('Role is required');
    if (form.jobUrl && !/^https?:\/\/\S+$/i.test(form.jobUrl.trim())) {
      problems.push('Job URL must start with http:// or https://');
    }
    if (problems.length) return setErrors(problems);

    setSaving(true);
    setErrors([]);
    try {
      const payload = { ...form };
      if (!payload.appliedDate) delete payload.appliedDate;
      await onSubmit(payload);
      if (!initial) setForm(EMPTY);
    } catch (err) {
      setErrors(err.details?.length ? err.details : [err.message]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <h2>{initial ? 'Edit application' : 'Add application'}</h2>

      {errors.length > 0 && (
        <ul className="errors" role="alert">
          {errors.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      <label>
        Company *
        <input name="company" value={form.company} onChange={set} maxLength={100} />
      </label>
      <label>
        Role *
        <input name="role" value={form.role} onChange={set} maxLength={100} />
      </label>
      <div className="row">
        <label>
          Status
          <select name="status" value={form.status} onChange={set}>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Applied on
          <input type="date" name="appliedDate" value={form.appliedDate} onChange={set} />
        </label>
      </div>
      <label>
        Location
        <input name="location" value={form.location} onChange={set} maxLength={100} />
      </label>
      <label>
        Job URL
        <input name="jobUrl" value={form.jobUrl} onChange={set} placeholder="https://" />
      </label>
      <label>
        Notes
        <textarea name="notes" rows={3} value={form.notes} onChange={set} maxLength={1000} />
      </label>

      <div className="actions">
        <button className="primary" disabled={saving}>
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Add application'}
        </button>
        {initial && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
