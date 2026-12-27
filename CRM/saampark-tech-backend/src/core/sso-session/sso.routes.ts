import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../../shared/middleware/auth";
import { validateBody } from "../../shared/middleware/validate";
import * as ssoController from "./sso.controller";

const router = Router();

router.get("/branding", ssoController.getCompanyBranding);

router.post("/callback", validateBody(z.object({ code: z.string().min(16), domain: z.string().optional() })), ssoController.callback);

router.post("/login", validateBody(z.object({
  email: z.string().min(4),
  password: z.string().min(4),
  domain: z.string().optional(),
})), ssoController.loginDirect);

router.get("/me", requireAuth, ssoController.listMe);

router.post("/group-sso", requireAuth, ssoController.issueGroupHandoff);

router.post("/client-login", validateBody(z.object({ email: z.string().min(4), password: z.string().min(4) })), ssoController.loginClient);

router.post("/forgot-password", validateBody(z.object({
  email: z.string().email().optional(),
  channel: z.enum(["EMAIL", "WHATSAPP"]).default("EMAIL"),
  phone: z.string().optional(),
})), ssoController.forgotPassword);

router.post("/reset-password-otp", validateBody(z.object({
  email: z.string().email().optional(),
  phone: z.string().optional(),
  otp: z.string().min(4).max(10),
  newPassword: z.string().min(6),
})), ssoController.resetPasswordOtp);

router.post("/logout", ssoController.logout);

export default router;
