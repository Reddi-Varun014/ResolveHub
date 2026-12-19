import { matchedData } from 'express-validator';
import Ticket from '../models/ticket.js';

const UPDATE_FIELDS = ['title', 'description', 'priority', 'status'];
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildTicketFilter(userId, query) {
  const filter = { createdBy: userId };

  if (query.status) {
    filter.status = query.status;
  }

  if (query.priority) {
    filter.priority = query.priority;
  }

  if (query.search) {
    const literalSearch = escapeRegExp(query.search);
    filter.$or = [
      { title: { $regex: literalSearch, $options: 'i' } },
      { description: { $regex: literalSearch, $options: 'i' } },
    ];
  }

  return filter;
}

function notFoundError() {
  const error = new Error('Ticket not found.');
  error.statusCode = 404;
  return error;
}

export async function createTicket(req, res, next) {
  const { title, description, priority, status } = req.body;

  try {
    const ticket = await Ticket.create({
      title,
      description,
      ...(priority !== undefined && { priority }),
      ...(status !== undefined && { status }),
      createdBy: req.user._id,
    });

    return res.status(201).json({ ticket });
  } catch (error) {
    return next(error);
  }
}

export async function listTickets(req, res, next) {
  try {
    const query = matchedData(req, { locations: ['query'] });
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;
    const skip = (page - 1) * limit;
    const direction = query.sort === 'oldest' ? 1 : -1;
    const filter = buildTicketFilter(req.user._id, query);

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .sort({ createdAt: direction, _id: direction })
        .skip(skip)
        .limit(limit),
      Ticket.countDocuments(filter),
    ]);

    return res.status(200).json({
      tickets,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getTicket(req, res, next) {
  try {
    const ticket = await Ticket.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
    });

    if (!ticket) {
      return next(notFoundError());
    }

    return res.status(200).json({ ticket });
  } catch (error) {
    return next(error);
  }
}

export async function updateTicket(req, res, next) {
  const update = Object.fromEntries(
    UPDATE_FIELDS
      .filter((field) => req.body[field] !== undefined)
      .map((field) => [field, req.body[field]]),
  );

  try {
    const ticket = await Ticket.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      { $set: update },
      { new: true, runValidators: true },
    );

    if (!ticket) {
      return next(notFoundError());
    }

    return res.status(200).json({ ticket });
  } catch (error) {
    return next(error);
  }
}

export async function deleteTicket(req, res, next) {
  try {
    const ticket = await Ticket.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user._id,
    });

    if (!ticket) {
      return next(notFoundError());
    }

    return res.status(200).json({ message: 'Ticket deleted successfully.' });
  } catch (error) {
    return next(error);
  }
}
