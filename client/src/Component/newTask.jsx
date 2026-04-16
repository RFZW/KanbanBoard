import React, { useEffect, useState } from "react"
import axios from "../utils/axios"
import { useAuth } from "../hooks/useAuth"

function NewTask({ onClose, setMessage }) {
  const { user } = useAuth()
  const username = user?.username
  const [apps, setApps] = useState([])
  const [plans, setPlans] = useState([])
  const [savedMessage, setSavedMessage] = useState("")
  const [selectedApp, setSelectedApp] = useState("")
  const [selectedPlan, setSelectedPlan] = useState("")
  const [taskName, setTaskName] = useState("")
  const [taskDescription, setTaskDescription] = useState("")

  useEffect(() => {
    const fetchApps = async () => {
      try {
        const response = await axios.get("http://localhost:5000/api/tasks/getApp", { withCredentials: true })
        if (response.data.success) {
          setApps(response.data.data)
        }
      } catch (error) {
        console.error("Error fetching app acronyms:", error)
      }
    }

    fetchApps()
  }, [])

  useEffect(() => {
    const fetchPlans = async () => {
      if (selectedApp) {
        try {
          const response = await axios.get(`http://localhost:5000/api/tasks/getPlan/${selectedApp}`, { withCredentials: true })
          if (response.data.success) {
            setPlans(response.data.data)
          }
        } catch (error) {
          console.error("Error fetching plan names:", error)
        }
      } else {
        setPlans([]) // Clear plans if no app is selected
      }
    }

    fetchPlans()
  }, [selectedApp])

  const handleSubmit = async e => {
    e.preventDefault()

    const taskData = {
      Task_name: taskName,
      Task_description: taskDescription,
      Task_app_Acronym: selectedApp,
      Task_plan: selectedPlan ? selectedPlan : null
    }

    if (!taskData.Task_name.trim()) {
      setSavedMessage("Task_name is required")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }

    if (!taskData.Task_name.length > 50) {
      setSavedMessage("Task_name too long")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }

    if (!taskData.Task_description.trim()) {
      setSavedMessage("Task_description is required")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }

    if (!taskData.Task_description.length > 255) {
      setSavedMessage("Task_description too long")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }

    if (!taskData.Task_app_Acronym.trim()) {
      setSavedMessage("Task_app is required")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }
    
    try {
      const uniquenessResponse = await axios.post("http://localhost:5000/api/tasks/taskUnique", { taskName: taskData.Task_name }, { withCredentials: true })
      if (!uniquenessResponse.data.success) {
        setSavedMessage(`"${taskData.Task_name}" already exists in "${taskData.Task_app_Acronym}".`)
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return // Stop the function execution
      }

      const PLresponse = await axios.get(`http://localhost:5000/api/auth/check-group/${username}/ProjectLead`, { withCredentials: true })
      if (!PLresponse.data.isInGroup) {
        setSavedMessage("Access Denied")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return
      }

      const response = await axios.post("http://localhost:5000/api/tasks/createTask", taskData, { withCredentials: true })
      if (response.data.success) {
        setMessage("Task created successfully!")
        onClose()
      } else {
        setSavedMessage("Error: " + response.data.message)
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      }
    } catch (error) {
      console.error("Error creating task:", error)
      setSavedMessage("Error creating task. Please try again.")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
    }
  }

  return (
    <div className="new-task-modal fixed inset-0 flex items-center justify-center text-sm">
      <div className="absolute inset-0 bg-black opacity-50"></div>

      <div className="new-task-content bg-white p-6 rounded-lg shadow-lg w-141 relative z-10">
        <h2 className="text-xl font-semibold mb-4 text-left">Create Task</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center space-x-2">
              <label className="whitespace-nowrap">Task Name:</label>
              <input type="text" value={taskName} onChange={e => setTaskName(e.target.value)} className="border border-solid border-black rounded-md p-2 h-7 w-full" />
            </div>
            <label className="block text-left">
              Task Description:
              <textarea value={taskDescription} onChange={e => setTaskDescription(e.target.value)} className="mt-1 block w-full border rounded-md p-2 h-30 resize-none" />
            </label>
          </div>
          <div className="flex flex-col space-y-4">
            <div className="flex items-center space-x-2 w-full">
              <label className="whitespace-nowrap w-1/3 block text-left">App Name:</label>
              <select
                value={selectedApp}
                onChange={e => {
                  setSelectedApp(e.target.value)
                  setSelectedPlan("") // Reset plan when app changes
                }}
                className="border border-solid border-black rounded-md p-2 h-8 w-210 text-xs"
              >
                <option value="" disabled>
                  Select an App
                </option>
                {apps.map(app => (
                  <option key={app.App_Acronym} value={app.App_Acronym}>
                    {app.App_Acronym}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center space-x-2 w-full">
              <label className="whitespace-nowrap w-1/3 block text-left">Plan Name:</label>
              <select
                value={selectedPlan}
                onChange={e => setSelectedPlan(e.target.value)}
                disabled={!selectedApp} // Disable until an app is selected
                className="border border-solid border-black rounded-md p-2 h-8 w-210 text-xs"
              >
                <option value="" disabled>
                  Select a Plan
                </option>
                {plans.map(plan => (
                  <option key={plan.Plan_name} value={plan.Plan_name}>
                    {plan.Plan_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {savedMessage && <div className="text-sm text-center text-red-500">{savedMessage}</div>}
          <div className="h-8 mx-32">
            <button type="submit" className="bg-gray-300 rounded-md py-2 px-4 hover:bg-blue-600 mx-4 transition">
              Create Task
            </button>
            <button type="button" onClick={onClose} className="bg-gray-300 rounded-md py-2 px-4 hover:bg-gray-400 mx-4 transition">
              Close
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default NewTask
