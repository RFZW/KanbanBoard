import express from "express";
import { login, logout, verifyToken, verifyAdmin, checkPassword, checkUnique, checkGroup, active, activeStat, verifyGroup } from "../controllers/authController.js";

const router = express.Router();

router.post("/login", login);
router.post("/logout", logout);
router.post ("/verify-token", activeStat, verifyToken);
router.post("/verify-admin", activeStat, verifyAdmin);
router.post("/check-password", activeStat, checkPassword);
router.post("/check-uniqueness", activeStat, verifyGroup("admin"), checkUnique);
router.get('/check-group/:username/:group_name', activeStat, checkGroup);
router.get("/:username/active", activeStat, active)


export default router;