import { Router } from 'express';
import userRoutes from './user.routes';

const router: Router = Router();

// 注册用户路由
router.use('/users', userRoutes);

export default router;
