import { Router } from 'express';
import healthRoutes from './health.routes';
import demoRoutes from '../projects/demo/routes';
import { demoConfig } from '../projects/demo/config';

const router: Router = Router();

// 健康检查路由
router.use('/health', healthRoutes);

// Demo 项目路由
router.use(demoConfig.routes.prefix, demoRoutes);

export default router;
