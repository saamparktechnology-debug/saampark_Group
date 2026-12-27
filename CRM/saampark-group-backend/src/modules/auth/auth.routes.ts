import { Router } from "express";
import { validateBody } from "../../shared/middleware/validate";
import { requireGroupAuth, requireInternalSsoSecret } from "../../shared/middleware/auth";
import { authRateLimiter } from "../../shared/middleware/rateLimiter";
import * as ctrl from "./auth.controller";
import { loginSchema, selectContextSchema, ssoExchangeSchema, changePasswordSchema, companyLoginInternalSchema, reauthSchema, groupHandoffInternalSchema, handoffExchangeSchema, forgotPasswordSchema, resetPasswordOtpSchema, internalResetPasswordSchema } from "./auth.validator";

const router = Router();

router.post("/login", authRateLimiter, validateBody(loginSchema), ctrl.login);
router.post("/forgot-password", authRateLimiter, validateBody(forgotPasswordSchema), ctrl.forgotPassword);
router.post("/reset-password-otp", authRateLimiter, validateBody(resetPasswordOtpSchema), ctrl.resetPasswordOtp);
router.post("/logout", ctrl.logout);
router.get("/me", requireGroupAuth, ctrl.me);
router.post("/select-context", requireGroupAuth, validateBody(selectContextSchema), ctrl.selectContext);
router.post("/change-password", requireGroupAuth, validateBody(changePasswordSchema), ctrl.changePassword);
router.post("/reauth", requireGroupAuth, validateBody(reauthSchema), ctrl.reauthSuperAdmin);
router.post("/handoff-exchange", validateBody(handoffExchangeSchema), ctrl.handoffExchange);

// Server-to-server SSO exchange called strictly by saampark-erp-backend
router.post("/sso/exchange", requireInternalSsoSecret, validateBody(ssoExchangeSchema), ctrl.ssoExchange);
router.post("/internal/company-login", requireInternalSsoSecret, validateBody(companyLoginInternalSchema), ctrl.companyLoginInternal);
router.post("/internal/group-handoff", requireInternalSsoSecret, validateBody(groupHandoffInternalSchema), ctrl.issueGroupHandoffInternal);
router.post("/internal/reset-password", requireInternalSsoSecret, validateBody(internalResetPasswordSchema), ctrl.internalResetPassword);

export default router;
