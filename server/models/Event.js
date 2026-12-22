import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ['Academic', 'Tech', 'Sports', 'Cultural', 'Arts', 'Workshops'],
    },
    society: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    venue: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1 },
    registeredCount: { type: Number, default: 0, min: 0 },
    registrationDeadline: { type: Date },
    posterUrl: { type: String, trim: true },
    status: { type: String, enum: ['active', 'cancelled'], default: 'active' },
    reminderSent: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// Used by the keyword search in #14
eventSchema.index({ title: 'text', society: 'text', venue: 'text' });

eventSchema.virtual('seatsLeft').get(function () {
  return this.capacity - this.registeredCount;
});
eventSchema.set('toJSON', { virtuals: true });

export default mongoose.model('Event', eventSchema);