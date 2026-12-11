import { Router } from 'express';

const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.status(200).json({
    application: 'Book My Fav',
    status: 'running',
  });
});

export default healthRouter;
