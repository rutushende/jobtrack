const mongoose = require('mongoose');
const Application = require('../models/Application');
const { STATUSES } = require('../models/Application');
const { HttpError } = require('../middleware/errorHandler');

// Only these fields may be written by clients (prevents mass-assignment of _id, timestamps, etc.)
const WRITABLE = ['company', 'role', 'status', 'location', 'jobUrl', 'appliedDate', 'notes'];

function pick(body) {
  const out = {};
  for (const key of WRITABLE) {
    if (body[key] !== undefined) out[key] = body[key];
  }
  return out;
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function ensureValidId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid application id');
}

exports.list = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};

    if (status) {
      if (!STATUSES.includes(status)) throw new HttpError(400, `Invalid status filter: ${status}`);
      filter.status = status;
    }
    if (search) {
      const term = String(search);
      if (term.length > 100) throw new HttpError(400, 'Search must be at most 100 characters');
      const rx = new RegExp(escapeRegex(term.trim()), 'i');
      filter.$or = [{ company: rx }, { role: rx }];
    }

    const items = await Application.find(filter).sort({ appliedDate: -1, createdAt: -1 });
    res.json(items);
  } catch (err) {
    next(err);
  }
};

exports.stats = async (req, res, next) => {
  try {
    const rows = await Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
    const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    rows.forEach((r) => {
      byStatus[r._id] = r.count;
    });
    const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
    res.json({ total, byStatus });
  } catch (err) {
    next(err);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    ensureValidId(req.params.id);
    const doc = await Application.findById(req.params.id);
    if (!doc) throw new HttpError(404, 'Application not found');
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const doc = await Application.create(pick(req.body));
    res.status(201).json(doc);
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    ensureValidId(req.params.id);
    const doc = await Application.findByIdAndUpdate(req.params.id, pick(req.body), {
      new: true,
      runValidators: true,
    });
    if (!doc) throw new HttpError(404, 'Application not found');
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    ensureValidId(req.params.id);
    const doc = await Application.findByIdAndDelete(req.params.id);
    if (!doc) throw new HttpError(404, 'Application not found');
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};
