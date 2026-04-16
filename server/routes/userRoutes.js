import express from "express"
import { infoUP, updateAccount, updateAccountEmail, activeStat } from "../controllers/userController.js"

const router = express.Router()

router.get("/:username/details", activeStat, infoUP)
router.post("/update-account", activeStat, updateAccount)
router.post("/update-accountemail", activeStat, updateAccountEmail)

export default router
