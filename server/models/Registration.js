import mongoose from 'mongoose';
import crypto from 'crypto';

// Random and unguessable (FR: ticket codes can't be guessed)
export const generateTicketCode = () => crypto.randomBytes(16).toString('hex');

const registrationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled', 'attended'],
      default: 'confirmed',
    },
    ticketCode: { type: String, unique: true, default: generateTicketCode },
    checkedInAt: { type: Date },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

// One registration per student per event. This is the database-level duplicate block,
// so it holds even when two requests arrive at the same moment.
registrationSchema.index({ user: 1, event: 1 }, { unique: true });

// Short readable ID shown on the ticket, e.g. SH-A1B2C3D4
registrationSchema.virtual('ticketId').get(function () {
  return `SH-${this.ticketCode.slice(0, 8).toUpperCase()}`;
});
registrationSchema.set('toJSON', { virtuals: true });

export default mongoose.model('Registration', registrationSchema);