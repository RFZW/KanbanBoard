import React, { useEffect, useState } from "react"
import axios from "../utils/axios"
import { useAuth } from "../hooks/useAuth"

function NewPlan({ onClose, setMessage }) {
  const [apps, setApps] = useState([]) // State to hold app names
  const [selectedApp, setSelectedApp] = useState("") // State for selected app
  const [savedMessage, setSavedMessage] = useState("")
  const { user } = useAuth() // Get user info from auth hook
  const username = user?.username // Extract username

  useEffect(() => {
    const fetchApps = async () => {
      if (username) {
        // Check if username is available
        try {
          const response = await axios.get(`http://localhost:5000/api/tasks/user-apps/${username}`, { withCredentials: true })
          if (response.data.success) {
            setApps(response.data.apps) // Update state with received apps
          } else {
            console.error("Error fetching apps:", response.data.message)
          }
        } catch (error) {
          console.error("Error fetching app names:", error)
        }
      }
    }

    fetchApps() // Call the function to fetch apps
  }, [username]) // Dependency on username to re-fetch if it changes

  const handleSubmit = async e => {
    e.preventDefault()

    // Access the input elements correctly
    const { Plan_name, Plan_startDate, Plan_endDate, Plan_app_Acronym } = e.target.elements

    const newAppData = {
      Plan_name: Plan_name.value,
      Plan_startDate: Plan_startDate.value,
      Plan_endDate: Plan_endDate.value,
      Plan_app_Acronym: selectedApp
    }

    if (!newAppData.Plan_name.trim()) {
      setSavedMessage("Plan name is required")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }

    if (!newAppData.Plan_name.length > 255) {
      setSavedMessage("Plan name exceeds 255 character")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }
    if (newAppData.Plan_app_Acronym == "") {
      setSavedMessage("App Name is required")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }

    if (new Date(newAppData.Plan_startDate) >= new Date(newAppData.Plan_endDate)) {
      setSavedMessage("Start Date must be before End Date.")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }

    if (!newAppData.Plan_startDate.trim()) {
      setSavedMessage("Start Date is required")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }

    if (!newAppData.Plan_endDate.trim()) {
      setSavedMessage("End Date is required")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }

    // Check for unique App_Acronym
    try {
      const uniquenessResponse = await axios.post("http://localhost:5000/api/tasks/planUnique", { planName: newAppData.Plan_name }, { withCredentials: true })
      if (!uniquenessResponse.data.success) {
        setSavedMessage(`"${newAppData.Plan_name}" already exists in "${newAppData.Plan_app_Acronym}".`)
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return // Stop the function execution
      }

      const PMresponse = await axios.get(`http://localhost:5000/api/tasks/check-PM/${newAppData.Plan_app_Acronym}/${username}`, { withCredentials: true })
      if (!PMresponse.data.allowed) {
        setSavedMessage("Access Denied")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return
      }

      const response = await axios.post("http://localhost:5000/api/tasks/createPlan", newAppData, { withCredentials: true })
      if (response.data.success) {
        setMessage("Plan created successfully!") // Set the saved message here
        onClose() // Close the modal after submission
      } else {
        if (response.data.errorType === "nonUniqueName") {
          setSavedMessage("Failed to create plan: The plan name must be unique.")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        } else if (response.data.errorType === "invalidDateRange") {
          setSavedMessage("Failed to create plan: Start date must be before end date.")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        } else {
          setSavedMessage("Failed to create plan: " + response.data.message)
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        }
      }
    } catch (error) {
      console.error("Error creating app:", error)
      setSavedMessage("An error occurred while creating the plan.")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
    }
  }

  return (
    <div className="new-task-modal fixed inset-0 flex items-center justify-center text-sm">
      <div className="absolute inset-0 bg-black opacity-50"></div>

      <div className="new-task-content bg-white p-6 rounded-lg shadow-lg w-141 relative z-10">
        <h2 className="text-xl font-semibold mb-4 text-left">Create Plan</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center space-x-2">
              <label className="whitespace-nowrap">Plan Name:</label>
              <input type="text" name="Plan_name" className="border border-solid border-black rounded-md p-2 h-7 w-full" />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <label className="whitespace-nowrap">App Name:</label>
              <select value={selectedApp} onChange={e => setSelectedApp(e.target.value)} className="border border-solid border-black rounded-md p-2 h-9 w-full">
                <option value="">Select an app</option>
                {apps.map(app => (
                  <option key={app} value={app}>
                    {app}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex space-x-4">
            <div className="flex items-center space-x-2">
              <label className="whitespace-nowrap">Start Date:</label>
              <input type="date" name="Plan_startDate" className="border border-solid border-black rounded-md p-2 h-7 " />
            </div>
            <div className="flex items-center space-x-2">
              <label className="whitespace-nowrap">End Date:</label>
              <input type="date" name="Plan_endDate" className="border border-solid border-black rounded-md p-2 h-7 " />
            </div>
          </div>
          {savedMessage && <div className="text-sm text-center text-red-500">{savedMessage}</div>}
          <div className="h-8 mx-32">
            <button type="submit" className="bg-gray-300 rounded-md py-2 px-4 hover:bg-blue-600 mx-4 transition">
              Create Plan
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

export default NewPlan
