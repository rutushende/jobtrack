const mongoose = require('mongoose');

const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [100, 'Company must be at most 100 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [100, 'Role must be at most 100 characters'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be one of: ' + STATUSES.join(', ') },
      default: 'Applied',
    },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    jobUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => !v || /^https?:\/\/\S+$/i.test(v),
        message: 'Job URL must start with http:// or https://',
      },
    },
    appliedDate: { type: Date, default: Date.now },
    notes: { type: String, trim: true, maxlength: [1000, 'Notes must be at most 1000 characters'], default: '' },
  },
  { timestamps: true }
);

applicationSchema.index({ status: 1, appliedDate: -1 });

module.exports = mongoose.model('Application', applicationSchema);
module.exports.STATUSES = STATUSES;
