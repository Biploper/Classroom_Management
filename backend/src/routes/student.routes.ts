import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import { getDashboard, getSubjects, listAssignments, setCompletion } from "../controllers/student.controller.js";

const router = Router();
router.use(requireAuth, requireRole("student"));

router.get("/dashboard", getDashboard);
router.get("/subjects", getSubjects);
router.get("/assignments", listAssignments);
router.patch("/assignments/:id/complete", setCompletion);

export default router;