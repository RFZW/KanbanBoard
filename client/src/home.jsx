import React, { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import axios from "./utils/axios" // Ensure Axios is imported
import NewTask from "./Component/newTask"
import NewPlan from "./Component/newPlan"
import NewApp from "./Component/newApp"
import { AppHeader } from "./Component/appHeader"
import { useAuth } from "./hooks/useAuth"

function Home() {
  const [tasks, setTasks] = useState({
    Open: [],
    "To Do": [],
    Doing: [],
    Done: [],
    Closed: [],
  })
  const [showNewTaskModal, setShowNewTaskModal] = useState(false)
  const [showNewAppModal, setShowNewAppModal] = useState(false)
  const [showNewPlanModal, setShowNewPlanModal] = useState(false)
  const { user } = useAuth()
  const [savedMessage, setSavedMessage] = useState("")
  const [isProjectLead, setIsProjectLead] = useState(false)
  const [isProjMan, setIsProjMan] = useState(false)
  const username = user?.username
  const navigate = useNavigate()

  const fetchTasksByState = async (state) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/tasks/getTaskbyState/${state}`, { withCredentials: true })
      if (response.data.success) {
        setTasks((prevTasks) => ({
          ...prevTasks,
          [state]: response.data.tasks || [], // Ensure we have a default empty array
        }))
      } else {
        console.error("Error fetching tasks:", response.data.message)
      }
    } catch (error) {
      console.error("Error fetching tasks:", error)
    }
  }

  useEffect(() => {
    const checkUserGroup = async () => {
      if (username) {
        try {
          const response = await axios.get(`http://localhost:5000/api/auth/check-group/${username}/ProjectLead`, { withCredentials: true })
          if (response.data.isInGroup) {
            setIsProjectLead(true) // User is in ProjectLead group
          }
        } catch (error) {
          console.error("Error checking user group:", error)
        }
      }
    }

    const fetchUserApps = async () => {
      if (username) {
        try {
          const response = await axios.get(`http://localhost:5000/api/tasks/user-apps/${username}`, { withCredentials: true })
          if (response.data.success) {
            setIsProjMan(true) // User is a Project Manager
          }
        } catch (error) {
          console.error("Error fetching user apps:", error)
        }
      }
    }

    checkUserGroup()
    fetchUserApps()
    
    // Only fetch tasks if username is defined
    if (username) {
      ["Open", "To Do", "Doing", "Done", "Closed"].forEach(state => fetchTasksByState(state));
    }
  }, [username])

  const handleCloseModal = () => {
    setShowNewTaskModal(false)
    setShowNewAppModal(false)
    setShowNewPlanModal(false)
    // Re-fetch tasks after closing the modal
    if (username) {
      ["Open", "To Do", "Doing", "Done", "Closed"].forEach(state => fetchTasksByState(state));
    }
  }

  const handleTaskClick = taskId => {
    navigate(`/task/${taskId}`) // Navigate to the task detail page
  }

  return (
    <div>
      <AppHeader username={username} />
      <div className="flex items-center">
        <button
          className={`bg-gray-300 text-black px-4 py-2 rounded item-left ml-2 mt-2 ${!isProjectLead ? "opacity-50 cursor-not-allowed" : ""}`}
          onClick={() => setShowNewAppModal(true)}
          hidden={!isProjectLead} // Disable the button if not a project lead
        >
          + Create New App
        </button>

        <button className={`bg-gray-300 text-black px-4 py-2 rounded item-left ml-2 mt-2 ${!isProjMan ? "opacity-50 cursor-not-allowed" : ""}`} onClick={() => setShowNewPlanModal(true)} hidden={!isProjMan}>
          + Create New Plan
        </button>

        {savedMessage && <div className="text-sm ml-4">{savedMessage}</div>}
      </div>
      <div className="flex justify-between mb-4 mt-4">
        {["Open", "To Do", "Doing", "Done", "Closed"].map(status => (
          <div key={status} className="flex-1 flex flex-col items-center bg-gray-300 rounded-lg p-2 h-10 min-w-58 mx-2">
            <h2 className="font-bold">{status}</h2>
          </div>
        ))}
      </div>
      <div className="flex justify-between">
        {["Open", "To Do", "Doing", "Done", "Closed"].map(status => (
          <div key={status} className="flex flex-col items-center mx-2">
            <div className="bg-gray-300 rounded-lg p-2 min-w-58 h-89">
              <div className="overflow-y-auto max-h-80 text-xs">
                {tasks[status] && tasks[status].map(task => ( // Check if tasks[status] exists
                  <div key={task.Task_id} className="bg-white rounded-lg p-2 w-full my-1 shadow cursor-pointer" onClick={() => handleTaskClick(task.Task_id)}>
                    <div className="text-left">
                      <p>Task ID: {task.Task_id}</p>
                      <p>App Name: {task.Task_app_Acronym}</p>
                      <p>Plan Name: {task.Task_plan}</p>
                      <br />
                      <p>Owned by: {task.Task_owner}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      <button className={`bg-gray-300 text-black px-4 py-2 rounded min-w-58 item-left ml-2 mt-2 ${!isProjectLead ? "opacity-50 cursor-not-allowed" : ""}`} onClick={() => setShowNewTaskModal(true)} hidden={!isProjectLead}>
        + New Task
      </button>

      {showNewTaskModal && <NewTask onClose={handleCloseModal} setMessage={setSavedMessage} />}
      {showNewPlanModal && <NewPlan onClose={handleCloseModal} setMessage={setSavedMessage} />}
      {showNewAppModal && <NewApp onClose={handleCloseModal} setMessage={setSavedMessage} />}
    </div>
  )
}

export default Home