import mongoose from 'mongoose';

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

const ticketSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'Medium',
      required: true,
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'Open',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
  },
  { timestamps: true },
);

ticketSchema.index({ createdBy: 1, createdAt: -1, _id: -1 });

const Ticket =
  mongoose.models.Ticket || mongoose.model('Ticket', ticketSchema);

export default Ticket;
