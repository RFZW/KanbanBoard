import React, { useEffect, useState } from "react"
import axios from "../utils/axios"
import { useAuth } from "../hooks/useAuth"

function NewApp({ onClose, setMessage }) {
  const [apps, setGroups] = useState([])
  const [savedMessage, setSavedMessage] = useState("")
  const { user } = useAuth()
  const username = user?.username
  const [groupNames, setGroupNames] = useState({
    ProjectManager: "",
    Developer: ""
  })

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const response = await axios.get("http://localhost:5000/api/groups/groups", { withCredentials: true })
        if (response.data.success) {
          setGroups(response.data.data)
        }
      } catch (error) {
        console.error("Error fetching groups:", error)
      }
    }
    fetchGroups()
  }, [])

  const handleGroupChange = (status, value) => {
    setGroupNames(prev => ({ ...prev, [status]: value }))
  }

  const handleSubmit = async e => {
    e.preventDefault()

    // Access the input elements correctly
    const { App_Acronym, App_Description, App_startDate, App_endDate } = e.target.elements

    const newAppData = {
      App_Acronym: App_Acronym.value,
      App_Description: App_Description.value,
      App_startDate: App_startDate.value,
      App_endDate: App_endDate.value,
      App_permit_Open: groupNames["Project Manager"], // Correctly accessing the selected value
      App_permit_Doing: groupNames["Developer"], // Assuming you want the same for both
      App_permit_toDoList: groupNames["Developer"] // Assuming this is intended
    }

    if (!newAppData.App_Acronym.trim()) {
        setSavedMessage("App Acronym is required");
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return; // Stop the function execution
    }

    if (!newAppData.App_Acronym.length > 50) {
        setSavedMessage("App Acronym exceeds 50 character");
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return; // Stop the function execution
    }

    if (!newAppData.App_Description.trim()) {
        setSavedMessage("App Description is required");
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return; // Stop the function execution
    }

    if (!newAppData.App_Description.length > 255) {
        setSavedMessage("App Description exceeds character limit");
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return; // Stop the function execution
    }

    if (!newAppData.App_startDate.trim()) {
        setSavedMessage("Start Date is required");
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return; // Stop the function execution
    }

    if (!newAppData.App_endDate.trim()) {
        setSavedMessage("End Date is required");
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return; // Stop the function execution
    }

    if (new Date(newAppData.App_startDate) >= new Date(newAppData.App_endDate)) {
      setSavedMessage("Start Date must be before End Date.")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      return // Stop the function execution
    }

    if (newAppData.App_permit_Open === undefined) {
        setSavedMessage("Project Manager is required");
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return; // Stop the function execution
    }

    if (!newAppData.App_permit_toDoList.trim() || !newAppData.App_permit_Doing.trim()) {
      setSavedMessage("Developers is required");
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
        return; // Stop the function execution
    }

    // Check for unique App_Acronym
    try {
      const uniquenessResponse = await axios.post("http://localhost:5000/api/tasks/appUnique", { appAcronym: newAppData.App_Acronym }, { withCredentials: true })
      if (!uniquenessResponse.data.success) {
        setSavedMessage(`"${newAppData.App_Acronym}" already exists in the database.`)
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
          
      const response = await axios.post("http://localhost:5000/api/tasks/createApp", newAppData, { withCredentials: true })
      if (response.data.success) {
        setMessage("Application created successfully!") // Set the saved message here
        onClose() // Close the modal after submission
      } else {
        setSavedMessage("Failed to create app: " + response.data.message)
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
      }

    } catch (error) {
      console.error("Error creating app:", error)
      setSavedMessage("An error occurred while creating the app.")
      setTimeout(() => {
      setSavedMessage("");
    }, 3000);
    }
  }

  return (
    <div className="new-task-modal fixed inset-0 flex items-center justify-center text-sm overflow-auto">
      {/* Background Overlay */}
      <div className="absolute inset-0 bg-black opacity-50"></div>

      <div className="new-task-content bg-white p-6 rounded-lg shadow-lg w-141 relative z-10 h-120 overflow-auto">
        <h2 className="text-xl font-semibold mb-4">Create Application</h2>
        <form onSubmit={handleSubmit} className="space-y-4 ">
          <div>
            <div className="flex items-center space-x-2">
              <label className="whitespace-nowrap">App Name:</label>
              <input type="text" name="App_Acronym" className="border border-solid border-black rounded-md p-2 h-7 w-full" />
            </div>
          </div>
          <div className="flex space-x-4">
            <div className="flex items-center space-x-2">
              <label className="whitespace-nowrap">Start Date:</label>
              <input type="date" name="App_startDate" className="border border-solid border-black rounded-md p-2 h-7 " />
            </div>
            <div className="flex items-center space-x-2">
              <label className="whitespace-nowrap">End Date:</label>
              <input type="date" name="App_endDate" className="border border-solid border-black rounded-md p-2 h-7 " />
            </div>
          </div>
          <div>
            <label className="block text-left">
              App Description:
              <textarea name="App_Description" className="mt-1 block w-full border rounded-md p-2 h-25 resize-none" />
            </label>
          </div>
          <label className="block text-left">User Group Permission by Task Status:</label>
          <div className="flex flex-col space-y-1">
            {["Project Manager", "Developer"].map(status => (
              <div key={status} className="flex items-center space-x-10 w-full">
                <label className="whitespace-nowrap w-1/7 block text-left capitalize">{status}:</label>
                <select value={groupNames[status]} onChange={e => handleGroupChange(status, e.target.value)} className="border border-solid border-black rounded-md p-2 h-9 w-6/7">
                  <option value="">Select a group</option>
                  {apps.map(app => (
                    <option key={app.group_name} value={app.group_name}>
                      {app.group_name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {savedMessage && <div className="text-sm  text-center text-red-500">{savedMessage}</div>}
          <div className="h-8 mx-32">
            <button type="submit" className="bg-gray-300 rounded-md py-2 px-4 hover:bg-blue-600 mx-4 transition">
              Create App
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
export default NewApp
