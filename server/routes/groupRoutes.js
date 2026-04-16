import express from "express";
import { usersall, groups, accounts, addGroups, updateUser, verifyGroup, activeStat } from "../controllers/groupController.js";

const router = express.Router();

router.get("/usersall", activeStat ,verifyGroup("admin"), usersall);
router.get("/groups", activeStat, verifyGroup("admin"), groups);
router.post("/accounts", activeStat, verifyGroup("admin"), accounts);
router.post("/addgroups", activeStat, verifyGroup("admin"), addGroups);
router.patch("/update-users", activeStat, verifyGroup("admin"), updateUser);

export default router;