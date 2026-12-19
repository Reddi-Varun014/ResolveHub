import { Router } from 'express';

const router = Router();

router.get('/', (req, res) => {
  res.status(200).json({
    application: 'ResolveHub API',
    status: 'ok',
  });
});

export default router;
