import { Router } from "express";
import controllers from "../controllers/assignments.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth, requireRole("teacher"));

router.get("/", controllers.getAllAssignments);
router.get("/stats", controllers.getAssignmentStats); // must be before "/:id"
router.get("/:id", controllers.getAssignmentById);
router.post("/", controllers.createAssignment);
router.patch("/:id", controllers.updateAssignment);
router.delete("/:id", controllers.deleteAssignment);

export default router;