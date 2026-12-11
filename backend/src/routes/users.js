import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../middlewares/auth.js';
import User from '../models/User.js';

const usersRouter = Router();

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

usersRouter.use(authenticate, authorizeAdmin);

usersRouter.get('/admin', async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const roleParam = typeof req.query.role === 'string' ? req.query.role.trim().toLowerCase() : '';

  const filter = {};
  if (roleParam === 'user' || roleParam === 'admin') {
    filter.role = roleParam;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('name email role createdAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export default usersRouter;
