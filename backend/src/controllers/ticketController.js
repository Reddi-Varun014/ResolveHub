import Ticket from '../models/ticket.js';

const UPDATE_FIELDS = ['title', 'description', 'priority', 'status'];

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
    const tickets = await Ticket.find({ createdBy: req.user._id }).sort({
      createdAt: -1,
      _id: -1,
    });

    return res.status(200).json({ tickets });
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
