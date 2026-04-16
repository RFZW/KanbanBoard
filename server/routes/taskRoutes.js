import express from "express"
import { getTasks, activeStat, get_app, get_plan, createApp, getUserApps, createPlan, getTaskD, 
  getPlanTID, createTaskNotes, getTaskNotes, updateTask, checkAppPermit, checkOwner, updateTaskPlan,
  RejectTask, appUnique, planUnique, taskUnique, checkPMfromApp, GetTaskbyState} from "../controllers/taskController.js"


const router = express.Router()

router.get("/getTasks", activeStat, getTasks)
router.get("/getApp", activeStat, get_app)//Only App Acronym
router.get("/getPlan/:Plan_app_Acronym", activeStat, get_plan)
router.post("/createApp", activeStat, createApp)
router.post("/createPlan", activeStat, createPlan)
//router.post("/createTask", activeStat, CreateTask)
router.get("/user-apps/:username", activeStat, getUserApps)
router.get("/taskDetails/:taskId", activeStat, getTaskD)
router.get("/planfromTID/:taskId", activeStat, getPlanTID)
router.post("/createTaskNotes", activeStat, createTaskNotes)
router.get("/tasknotes/:taskId", activeStat, getTaskNotes)
router.put("/updateTask/:taskId", activeStat, updateTask)
router.put("/updateTaskPlan/:taskId", activeStat, updateTaskPlan)
router.put("/rejectTask/:taskId", activeStat, RejectTask)
router.get("/getAppfromTID/:taskId/:searchCrit", activeStat, checkAppPermit)
router.get("/checkOwner/:taskId", activeStat, checkOwner)
router.get("/getTaskbyState/:Task_state", activeStat, GetTaskbyState)
router.post("/appUnique", activeStat, appUnique)
router.post("/planUnique", activeStat, planUnique)
router.post("/taskUnique", activeStat, taskUnique)
router.get("/check-PM/:App_Acronym/:username", activeStat, checkPMfromApp)
//router.put("/PromoteTask2Done/:taskId", activeStat, PromoteTask2Done)


export default router
