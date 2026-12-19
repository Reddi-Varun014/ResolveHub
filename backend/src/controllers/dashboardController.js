import mongoose from 'mongoose';
import Ticket from '../models/ticket.js';

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

function emptyStats() {
  return {
    total: 0,
    byStatus: Object.fromEntries(STATUSES.map((status) => [status, 0])),
    byPriority: Object.fromEntries(PRIORITIES.map((priority) => [priority, 0])),
  };
}

function countExpression(field, value) {
  return {
    $sum: {
      $cond: [{ $eq: [`$${field}`, value] }, 1, 0],
    },
  };
}

export async function getDashboardStats(req, res, next) {
  try {
    const ownerId = new mongoose.Types.ObjectId(String(req.user._id));
    const [counts] = await Ticket.aggregate([
      { $match: { createdBy: ownerId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          ...Object.fromEntries(
            STATUSES.map((status, index) => [
              `status${index}`,
              countExpression('status', status),
            ]),
          ),
          ...Object.fromEntries(
            PRIORITIES.map((priority, index) => [
              `priority${index}`,
              countExpression('priority', priority),
            ]),
          ),
        },
      },
    ]);

    if (!counts) {
      return res.status(200).json({ stats: emptyStats() });
    }

    const stats = {
      total: counts.total,
      byStatus: Object.fromEntries(
        STATUSES.map((status, index) => [status, counts[`status${index}`]]),
      ),
      byPriority: Object.fromEntries(
        PRIORITIES.map((priority, index) => [
          priority,
          counts[`priority${index}`],
        ]),
      ),
    };

    return res.status(200).json({ stats });
  } catch (error) {
    return next(error);
  }
}
