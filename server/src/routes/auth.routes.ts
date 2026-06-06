import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { validateBody, validateQuery } from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import { promptInjectionGuard } from "../middleware/security.js";
import {
  registerSchema,
  loginSchema,
  refreshSchema,
} from "../validators/schemas.js";
import * as authController from "../controllers/auth.controller.js";

const router = Router();

router.post(
  "/register",
  authLimiter,
  validateBody(registerSchema),
  promptInjectionGuard,
  authController.register
);

router.post(
  "/login",
  authLimiter,
  validateBody(loginSchema),
  authController.login
);

router.post(
  "/refresh",
  validateBody(refreshSchema),
  authController.refresh
);

router.post("/logout", authenticate, authController.logout);

router.get("/profile", authenticate, authController.getProfile);
router.patch("/profile", authenticate, authController.updateProfile);

export default router;
