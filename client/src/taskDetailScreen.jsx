import React, { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { AppHeader } from "./Component/appHeader"
import { useAuth } from "./hooks/useAuth"
import axios from "./utils/axios" // Ensure you import axios

function TaskDetailScreen() {
  const { user } = useAuth()
  const userId = user?.id
  const navigate = useNavigate()
  const { taskId } = useParams() // Get taskId from URL parameters
  const [task, setTask] = useState(null) // State to hold task data
  const [selectedPlan, setSelectedPlan] = useState("")
  const [plans, setPlans] = useState([]) // State to hold plans
  const [taskNotes, setTaskNotes] = useState([]) // State to hold task notes
  const [entry, setEntry] = useState("")
  const [permissions, setPermissions] = useState({})
  const [isOwner, setIsOwner] = useState(false)
  const [savedMessage, setSavedMessage] = useState("")
  const [savedPlanMessage, setSavedPlanMessage] = useState("")

  //Get Task details
  const fetchTaskDetails = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/tasks/taskDetails/${taskId}`, { withCredentials: true })
      if (response.data.success) {
        const fetchedTask = response.data.task // Get the fetched task data

        // Format the Creation Date
        const creationDate = new Date(fetchedTask.Task_createDate)
        const formattedCreationDate = `${creationDate.getFullYear()}-${String(creationDate.getMonth() + 1).padStart(2, "0")}-${String(creationDate.getDate()).padStart(2, "0")} ${String(creationDate.getHours()).padStart(2, "0")}:${String(creationDate.getMinutes()).padStart(2, "0")}`

        // Set the task and selected plan
        setTask({
          ...fetchedTask,
          Task_createDate: formattedCreationDate // Update creation date to formatted version
        })
        setSelectedPlan(fetchedTask.Task_plan) // Set the initial selected plan
      } else {
        console.error("Error fetching task:", response.data.message)
      }
    } catch (error) {
      console.error("Error fetching task:", error)
    }
  }

  //Get Plans for Dropdown Bar
  const fetchPlans = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/tasks/planfromTID/${taskId}`, { withCredentials: true })
      if (response.data.success) {
        setPlans(response.data.plans) // Set the fetched plans
      } else {
        console.error("Error fetching plans:", response.data.message)
      }
    } catch (error) {
      console.error("Error fetching plans:", error)
    }
  }

  //Get Notes for the Display
  const fetchTaskNotes = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/tasks/tasknotes/${taskId}`, { withCredentials: true })
      if (response.data.success) {
        const formattedNotes = response.data.notes.map(note => {
          const date = new Date(note.datetime)
          const formattedDateTime = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}, ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`

          return {
            ...note,
            datetime: formattedDateTime // Replace ISO format with formatted
          }
        })
        setTaskNotes(formattedNotes)
      } else {
        console.error("Error fetching task notes:", response.data.message)
      }
    } catch (error) {
      console.error("Error fetching task notes:", error)
    }
  }

  //Get Permission by Crossing TaskID and comparing with their userGroups
  const fetchPermission = async searchCrit => {
    try {
      const response = await axios.get(`http://localhost:5000/api/tasks/getAppfromTID/${taskId}/${searchCrit}`, { withCredentials: true })
      if (response.data.success) {
        setPermissions(prev => ({ ...prev, [searchCrit]: true })) // Set permission for the given searchCrit
      } else {
        setPermissions(prev => ({ ...prev, [searchCrit]: false })) // Set permission for the given searchCrit
      }
    } catch (error) {
      console.error("Error checking permissions:", error)
    }
  }

  //Check if user is Owner (Only Owner can Drop Task or Request Review)
  const checkOwner = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/tasks/checkOwner/${taskId}`, { withCredentials: true })
      if (response.data.success) {
        setIsOwner(true) // User is the owner
      } else {
        setIsOwner(false) // User is not the owner
      }
    } catch (error) {
      console.error("Error checking owner status:", error)
      setIsOwner(false) // Default to false on error
    }
  }

  useEffect(() => {
    fetchTaskDetails()
    fetchPlans() // Fetch plans based on Task_id
    fetchTaskNotes() // Fetch task notes based on Task_id
    fetchPermission("App_permit_Open")
    fetchPermission("App_permit_toDoList")
    fetchPermission("App_permit_Doing")
    fetchPermission("App_permit_Done")
    checkOwner()
  }, [taskId])

  //Create Task Notes with Details
  const handlePost = async noteMessage => {
    if (!noteMessage.trim()) {
      setSavedMessage("Task notes entry cannot be empty.")
      setTimeout(() => {
        setSavedMessage("")
      }, 3000)
      return
    }
    if (noteMessage.length > 1023) {
      setSavedMessage("Task notes exceed maximum length.")
      setTimeout(() => {
        setSavedMessage("")
      }, 3000)
      return
    }

    const Task_state = task.Task_state

    try {
      const response = await axios.post(
        `http://localhost:5000/api/tasks/createTaskNotes`,
        {
          notes: noteMessage,
          Task_id: taskId,
          Task_state: Task_state // Include Task_state in the request
        },
        { withCredentials: true }
      )

      if (response.data.success) {
        // Format datetime for output
        const originalDateTime = new Date()
        const utcDateTime = new Date(originalDateTime.getTime() + originalDateTime.getTimezoneOffset() * 60000) // Convert to UTC
        const sgtDateTime = new Date(utcDateTime.getTime() + 8 * 60 * 60 * 1000) // Convert to SGT (UTC+8)

        const formattedDateTime = `${sgtDateTime.getFullYear()}-${(sgtDateTime.getMonth() + 1).toString().padStart(2, "0")}-${sgtDateTime.getDate().toString().padStart(2, "0")}, ${sgtDateTime.getHours().toString().padStart(2, "0")}:${sgtDateTime.getMinutes().toString().padStart(2, "0")}`

        // Update task notes state with formatted output
        setTaskNotes(prevNotes => [
          ...prevNotes,
          {
            id: response.data.noteId,
            datetime: formattedDateTime, // Use formatted datetime
            author: user.username, // Assuming you have the username in your user object
            notes: noteMessage,
            Task_id: taskId,
            Task_state: Task_state // Store Task_state if needed
          }
        ])

        setEntry("") // Clear the textarea
      } else {
        console.error("Error creating task note:", response.data.message)
      }
    } catch (error) {
      console.error("Error posting task note:", error)
    }
  }

  //Update Owner and Task State for Moving between States
  const handleTaskUpdate = async (newState, searchCrit) => {
    if (!task) return false // Ensure the task is available

    const creatorUsername = user.username
    const oldTaskState = task.Task_state
    if (task.Task_plan == null) {
      setSavedPlanMessage("Task Plan is Required")
      setTimeout(() => {
        setSavedPlanMessage("")
      }, 3000)
      return false // Return false when the plan is not set
    }

    try {
      setSavedMessage("Loading...")
      // Check permissions before updating the task
      const response = await axios.get(`http://localhost:5000/api/tasks/getAppfromTID/${taskId}/${searchCrit}`, { withCredentials: true })

      if (!response.data.success) {
        console.error("Permission denied for:", searchCrit)
        setSavedMessage("Permission Denied")
        setTimeout(() => {
          setSavedMessage("")
        }, 3000)
        return false // Exit if permission check fails
      }

      let updateResponse
      // Proceed with the task update if permissions are granted
      if (newState === "Done" && searchCrit === "App_permit_Doing") {

        updateResponse = await axios.put(
          `http://localhost:5000/api/tasks/PromoteTask2Done/${task.Task_id}`,
          {
            Task_owner: creatorUsername // Use the current user's username for Task_owner
          },
          { withCredentials: true }
        )

      } else {
        // Proceed with the regular task update
        updateResponse = await axios.put(
          `http://localhost:5000/api/tasks/updateTask/${task.Task_id}`,
          {
            Task_state: newState,
            Task_owner: creatorUsername // Use the current user's username for Task_owner
          },
          { withCredentials: true }
        )
      }

      if (updateResponse.data.success) {
        fetchTaskDetails()
        const noteMessage = `Task moved from "${oldTaskState}" to "${newState}"`

        // Call handlePost with the note message
        setEntry(noteMessage)
        await handlePost(noteMessage)

        return true // Indicate success
      } else {
        setSavedMessage("Error updating task:", updateResponse.data.message)
        return false // Indicate failure
      }
    } catch (error) {
      setSavedMessage("Error updating task:", error)
      return false // Indicate failure
    }
  }

  //Update Task State only (Rejecting doesn't change owner)
  const handleTaskReject = async newState => {
    if (!task) return // Ensure the task is available

    const oldTaskState = task.Task_state

    try {
      const response = await axios.put(
        `http://localhost:5000/api/tasks/rejectTask/${task.Task_id}`,
        {
          Task_state: newState
        },
        { withCredentials: true }
      )

      if (response.data.success) {
        fetchTaskDetails()
        const noteMessage = `Task moved from "${oldTaskState}" to "${newState}"`

        // Call handlePost with the note message
        setEntry(noteMessage)
        await handlePost(noteMessage)

        return true
        // Clear the entry after handling the post
      } else {
        console.error("Error updating task:", response.data.message)
        return false 
      }
    } catch (error) {
      console.error("Error updating task:", error)
      return false 
    }
  }

  //Update the Task Plan when changing in Open State
  const handleTaskPlanUpdate = async newPlan => {
    if (!task) return // Ensure the task is available

    const creatorUsername = user.username

    try {
      const response = await axios.put(
        `http://localhost:5000/api/tasks/updateTaskPlan/${task.Task_id}`,
        {
          Task_plan: newPlan
        },
        { withCredentials: true }
      )

      if (response.data.success) {
        fetchTaskDetails()
        const noteMessage = `Plan changed to  "${newPlan}"`

        // Call handlePost with the note message
        setEntry(noteMessage)
        await handlePost(noteMessage)

        // Clear the entry after handling the post
      } else {
        console.error("Error updating task:", response.data.message)
      }
    } catch (error) {
      console.error("Error updating task:", error)
    }
  }

  if (!task) {
    return <div>Loading...</div> // Show loading state while fetching
  }

  return (
    <div>
      <AppHeader userId={userId} />
      <div className="flex h-133">
        <div className="bg-[#ababab] w-1/4 p-4 flex flex-col justify-between">
          <div className="px-[8px] ">
            <h2 className="text-xl ">
              {task.Task_id}: {task.Task_name}
            </h2>
            <h2 className="text-base ">
              {task.Task_app_Acronym} | {task.Task_plan}
              <div className="flex">
                <p className="text-[16px] font-bold uppercase bg-black rounded-[4px] px-2 text-white">{task.Task_state} </p>
              </div>
            </h2>
            <div className="items-center w-full py-2">
              <label htmlFor="planDropdown" className="mr-2 font-bold">
                Plan:
              </label>
              <select
                id="planDropdown"
                value={selectedPlan || ""} // Ensure value is an empty string if selectedPlan is null
                onChange={e => {
                  const newPlan = e.target.value
                  setSelectedPlan(newPlan)
                  handleTaskPlanUpdate(newPlan)
                }}
                disabled={task.Task_state === "ToDo" || task.Task_state === "Doing" || task.Task_state === "Closed"}
                className={`border rounded p-2 ${task.Task_state === "Open" || task.Task_state === "Done" ? "bg-white" : "bg-[#ababab]"} w-70`}
              >
                <option value="" disabled>
                  Select a Task Plan
                </option>{" "}
                {plans.map((p, index) => (
                  <option key={index} value={p.Plan_name}>
                    {p.Plan_name}
                  </option>
                ))}
              </select>
              {savedPlanMessage && <div className="text-sm text-left mt-2 text-red-500">{savedPlanMessage}</div>}
            </div>
            <div className="font-bold">Task Description: </div>
            <div>{task.Task_description}</div>
          </div>

          <div className="text-base">
            <p>Owner: {task.Task_owner}</p>
            <p>Creator: {task.Task_creator}</p>
            <p>Creation Date: {task.Task_createDate}</p>
            <p>___________________________________</p>

            {/* Conditional buttons based on task state */}
            {task.Task_state === "Open" && permissions["App_permit_Open"] && (
              <>
                <button
                  type="submit"
                  className="bg-white rounded-md py-2 px-4 hover:bg-blue-600 transition my-1 w-70"
                  onClick={async () => {
                    const updateSuccessful = await handleTaskUpdate("To Do", "App_permit_Open") // Wait for the task update to complete
                    if (updateSuccessful) {
                      navigate("/home")
                    }
                  }}
                >
                  Release Task
                </button>
                <button type="button" className="bg-transparent text-gray-400 border border-gray-400 rounded-md py-2 px-4 my-1 w-70 opacity-50" disabled></button>
              </>
            )}

            {task.Task_state === "To Do" && permissions["App_permit_toDoList"] && (
              <>
                <button
                  type="submit"
                  className="bg-white rounded-md py-2 px-4 hover:bg-blue-600 transition my-1 w-70"
                  onClick={async () => {
                    const updateSuccessful = await handleTaskUpdate("Doing", "App_permit_ToDoList") // Wait for the task update to complete
                    if (updateSuccessful) {
                      navigate("/home")
                    }
                  }}
                >
                  Start Task
                </button>
                <button type="button" className="bg-transparent text-gray-400 border border-gray-400 rounded-md py-2 px-4 my-1 w-70 opacity-50" disabled></button>
              </>
            )}

            {task.Task_state === "Doing" && permissions["App_permit_Doing"] && isOwner && (
              <>
                <button
                  type="submit"
                  className="bg-white rounded-md py-2 px-4 hover:bg-blue-600 transition my-1 w-70"
                  onClick={async () => {
                    const updateSuccessful = await handleTaskUpdate("To Do", "App_permit_Doing") // Wait for the task update to complete
                    if (updateSuccessful) {
                      navigate("/home")
                    }
                  }}
                >
                  Drop Task
                </button>
                <button
                  type="submit"
                  className="bg-white rounded-md py-2 px-4 hover:bg-blue-600 transition my-1 w-70"
                  onClick={async () => {
                    const updateSuccessful = await handleTaskUpdate("Done", "App_permit_Doing") // Wait for the task update to complete
                    if (updateSuccessful) {
                      navigate("/home")
                    }
                  }}
                >
                  Request Review
                </button>
              </>
            )}

            {task.Task_state === "Done" && permissions["App_permit_Done"] && (
              <>
                <button
                  type="submit"
                  className="bg-white rounded-md py-2 px-4 hover:bg-blue-600 transition my-1 w-70"
                  onClick={async () => {
                    const updateSuccessful = await handleTaskUpdate("Closed", "App_permit_Done") // Wait for the task update to complete
                    if (updateSuccessful) {
                      navigate("/home")
                    }
                  }}
                >
                  Approve
                </button>
                <button
                  type="submit"
                  className="bg-white rounded-md py-2 px-4 hover:bg-blue-600 transition my-1 w-70"
                  onClick={async () => {
                    const updateSuccessful = await handleTaskReject("Doing", "App_permit_Done") // Wait for the task update to complete
                    if (updateSuccessful) {
                      navigate("/home")
                    }
                  }}
                >
                  Reject
                </button>
              </>
            )}
          </div>
        </div>

        {/* Remaining Section */}
        <div className="bg-[#d7d7d7] w-3/4 p-4 relative">
          <h3 className="text-base font-semibold flex justify-between items-center">
            Task Notes
            <button
              onClick={() => navigate("/home")} // Navigate to /home
              className="hover:text-red-700 text-lg"
              aria-label="Close"
            >
              &times; {/* "x" character */}
            </button>
          </h3>
          <div className="bg-white p-4 rounded shadow h-3/5 w-full resize-none overflow-auto">
            {taskNotes.map(note => (
              <div key={note.id} className="mb-2">
                <p className="text-sm break-words">
                  {" "}
                  {/* Added break-words class */}
                  <strong>{note.author}: </strong>
                  {note.notes}
                </p>
                <p className="text-xs break-words">
                  {" "}
                  {/* Added break-words class */}
                  <strong>status: </strong>
                  {note.Task_state} <strong>dateTime: </strong>
                  {note.datetime}
                </p>
              </div>
            ))}
          </div>
          <label className="text-base font-semibold block mt-2" htmlFor="entry">
            Entry
          </label>
          <textarea
            id="entry"
            name="entry"
            className="bg-white p-4 rounded shadow w-full h-24 resize-none overflow-auto text-xs"
            style={{ whiteSpace: "pre-wrap", overflowY: "auto", verticalAlign: "top" }}
            placeholder="Type your entry here..."
            value={entry} // Controlled input
            onChange={e => setEntry(e.target.value)}
          />
          <div className="flex justify-end mt-4">
            {savedMessage && <div className="text-sm text-right mr-4 mt-2 text-red-500">{savedMessage}</div>}
            <button
              className="bg-white rounded-md py-2 px-4 hover:bg-blue-600 transition w-24"
              hidden={task.Task_state === "Closed"}
              onClick={async () => {
                // Call handlePost directly with the current entry value
                await handlePost(entry)
              }} // Call handlePost on click
            >
              Post
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TaskDetailScreen
