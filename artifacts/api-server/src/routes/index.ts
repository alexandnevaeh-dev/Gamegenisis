import { Router, type IRouter } from "express";
import healthRouter from "./health";
import projectsRouter from "./projects";
import bibleRouter from "./bible";
import stagesRouter from "./stages";
import jobsRouter from "./jobs";
import assetsRouter from "./assets";
import exportsRouter from "./exports";
import modelsRouter from "./models";

const router: IRouter = Router();

router.use(healthRouter);
router.use(projectsRouter);
router.use(bibleRouter);
router.use(stagesRouter);
router.use(jobsRouter);
router.use(assetsRouter);
router.use(exportsRouter);
router.use(modelsRouter);

export default router;
