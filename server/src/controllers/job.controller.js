import mongoose from 'mongoose';
import JobRole from '../models/JobRole.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getJobs(req, res, next) {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.validatedQuery || req.query;

    const filter = { isActive: true };

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { title: pattern },
        { company: pattern },
        { requiredSkills: pattern },
      ];
    }

    const sortDirection = sortOrder === 'asc' ? 1 : -1;
    const sort = { [sortBy]: sortDirection };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      JobRole.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      JobRole.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return res.status(200).json({
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function createJob(req, res, next) {
  try {
    const job = await JobRole.create({
      ...req.body,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      data: job,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateJob(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job role ID',
      });
    }

    const updated = await JobRole.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    }).lean();

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Job role not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deactivateJob(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job role ID',
      });
    }

    const deactivated = await JobRole.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    ).lean();

    if (!deactivated) {
      return res.status(404).json({
        success: false,
        message: 'Job role not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Job role deactivated',
      data: deactivated,
    });
  } catch (error) {
    return next(error);
  }
}
