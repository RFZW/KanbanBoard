import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import { pool } from "../server.js" // Import your pool connection
//import { sendEmail } from "../mail/sendEmail.js"

// Check for Active Status (MiddleWare) (Get Username from JWT to get Active status from account)
export const activeStat = async (req, res, next) => {
  const token = req.cookies.jwtToken;

  if (!token) {
    return res.status(401).json({ success: false, message: "No token found." });
  }

  try {
    // Decode token to get the username and additional info
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { username, ipAddress, browserType } = decoded;

    const currentIp = req.ip;
    const currentUA = req.headers["user-agent"];

    // Verify IP address and User-Agent
    if (ipAddress !== currentIp || browserType !== currentUA) {
      return res.status(403).json({ success: false, message: "Invalid token: IP or User-Agent mismatch." });
    }
    // Query to check if the user is active
    const [rows] = await pool.query("SELECT active FROM accounts WHERE username = ?", [username]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const isActive = rows[0].active === 1; // Convert to boolean

    // Attach the active status and username to the request object
    req.isActive = isActive;
    req.username = username; // Store the username for later use

    // Proceed to the next middleware or endpoint
    next();
  } catch (error) {
    console.error("DB error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

//Retrieving all the task for display (Calls all Task from task table)
export const getTasks = async (req, res) => {
  try {
    // Retrieve all tasks from the task table
    const [taskRows] = await pool.query("SELECT * FROM task")

    return res.json({
      success: true,
      tasks: taskRows
    })
  } catch (error) {
    console.error("Error retrieving tasks:", error)
    return res.status(500).json({ success: false, message: "Internal server error." })
  }
}

//Get the apps for UI (Get App_Acronyms for dropdown bar)
export const get_app = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT App_Acronym FROM `app`")
    res.json({ success: true, data: rows })
  } catch (error) {
    console.error("Error fetching App names:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
}

//Retrieve Plans based on App for CreateTask
export const get_plan = async (req, res) => {
  const appAC = req.params.Plan_app_Acronym
  const sql = `
    SELECT Plan_name
    FROM plan
    WHERE Plan_app_Acronym = ?`

  try {
    const [results] = await pool.query(sql, [appAC])

    if (results.length > 0) {
      res.json({ success: true, data: results }) // Wrap results in a success response
    } else {
      res.status(404).json({ success: false, error: "Plan not found" }) // Handle plan not found
    }
  } catch (err) {
    res.status(500).json({ success: false, error: "Database error", details: err.message }) // Handle database errors
  }
}

//Create App
export const createApp = async (req, res) => {
  const { App_Acronym, App_Description, App_startDate, App_endDate, App_permit_Open, App_permit_Doing, App_permit_toDoList } = req.body

  // Input validation
  if (!App_Acronym || !App_startDate || !App_endDate) {
    return res.status(400).json({ success: false, message: "Required fields are missing" })
  }

  // Set App_Rnumber to 1 (or implement logic to set it dynamically)
  const App_Rnumber = 1 // Update this logic as needed
  const PL = "ProjectLead"

  try {
    // Insert into the database
    const result = await pool.query(
      `INSERT INTO app (
        App_Acronym, App_Description, App_Rnumber, 
        App_startDate, App_endDate, 
        App_permit_create, App_permit_Open, 
        App_permit_Doing, App_permit_toDoList, 
        App_permit_Done
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [App_Acronym, App_Description, App_Rnumber, App_startDate, App_endDate, PL, App_permit_Open, App_permit_Doing, App_permit_toDoList, PL]
    )

    res.status(201).json({ success: true, message: "App created successfully", data: result })
  } catch (error) {
    console.error("Error creating app:", error)
    res.status(500).json({ success: false, message: "Internal server error" })
  }
}

//Create Plan
export const createPlan = async (req, res) => {
  const { Plan_name, Plan_startDate, Plan_endDate, Plan_app_Acronym } = req.body

  // Input validation
  if (!Plan_name || !Plan_app_Acronym) {
    return res.status(400).json({ success: false, message: "Required fields are missing" })
  }

  try {
    // Insert into the database
    const result = await pool.query(
      `INSERT INTO plan (
        Plan_name, Plan_startDate, Plan_endDate, Plan_app_Acronym
      ) VALUES (?, ?, ?, ?)`,
      [Plan_name, Plan_startDate, Plan_endDate, Plan_app_Acronym]
    )

    res.status(201).json({ success: true, message: "Plan created successfully", data: result })
  } catch (error) {
    console.error("Error creating plan:", error)
    res.status(500).json({ success: false, message: "Internal server error" })
  }
}

//Create Open Task
/*export const CreateTask = async (req, res) => {
  const { Task_name, Task_description, Task_app_Acronym, Task_plan } = req.body
  const token = req.cookies.jwtToken // Extract the token from cookies

  if (!token) {
    return res.status(401).json({ success: false, message: "No token found." })
  }

  let username

  try {
    // Verify the token and decode it to get the username
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    username = decoded.username // Get the username from the decoded token
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid token." })
  }

  const Task_creator = username // Use the username from the token
  const Task_owner = Task_creator // Set owner to the creator
  const Task_state = "Open"
  const Task_createDate = new Date()

  const connection = await pool.getConnection()

  try {
    await connection.beginTransaction() // Start transaction

    // Get the current App_Rnumber
    const [appResult] = await connection.query("SELECT App_Rnumber FROM app WHERE App_Acronym = ? FOR UPDATE", [Task_app_Acronym])

    if (appResult.length === 0) {
      return res.status(404).json({ success: false, message: "App not found" })
    }

    const App_Rnumber = appResult[0].App_Rnumber
    const TaskID = `${Task_app_Acronym}_${App_Rnumber}` // Generate TaskID

    // Insert the new task
    await connection.query(
      `INSERT INTO task (Task_id, Task_name, Task_description, Task_app_Acronym, Task_state, Task_creator, Task_owner, Task_createDate, Task_plan)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [TaskID, Task_name, Task_description, Task_app_Acronym, Task_state, Task_creator, Task_owner, Task_createDate, Task_plan]
    )

    // Update the App_Rnumber
    await connection.query("UPDATE app SET App_Rnumber = App_Rnumber + 1 WHERE App_Acronym = ?", [Task_app_Acronym])

    await connection.commit() // Commit the transaction
    return res.json({ success: true, message: "Task created successfully", TaskID })
  } catch (error) {
    await connection.rollback() // Rollback the transaction in case of error
    console.error("Error creating task:", error.message)
    return res.status(500).json({ success: false, error: "Database error", details: error.message })
  } finally {
    connection.release() // Release the connection back to the pool
  }
}*/

//Grab Apps that user is allow to interact with (i.e. Prep Project Manager when viewing Plans(need App))
export const getUserApps = async (req, res) => {
  const { username } = req.params // Get username from request parameters

  const sql = `
    SELECT a.App_Acronym 
    FROM user_group ug
    JOIN app a ON ug.group_name = a.App_permit_Open
    WHERE ug.username = ?
  `

  try {
    const [results] = await pool.query(sql, [username])

    if (results.length > 0) {
      res.json({
        success: true,
        apps: results.map(row => row.App_Acronym) // Extract App_Acronym from results
      })
    } else {
      res.json({
        success: false,
        message: "No applications found for the specified user groups."
      })
    }
  } catch (error) {
    console.error("Error fetching user apps:", error.message)
    return res.status(500).json({ error: "Database error", details: error.message })
  }
}

//Retrieve Task Information from TaskID
export const getTaskD = async (req, res) => {
  const { taskId } = req.params // Get the Task_id from the URL parameter

  try {
    // Query the task table for the specific Task_id
    const [rows] = await pool.query("SELECT * FROM task WHERE Task_id = ?", [taskId])

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Task not found." })
    }

    // Send the task details as a response
    return res.json({
      success: true,
      task: rows[0] // Return the first (and should be only) task found
    })
  } catch (error) {
    console.error("Error retrieving task:", error)
    return res.status(500).json({ success: false, message: "Internal server error." })
  }
}

//Grab Plan_name based on Task_id
export const getPlanTID = async (req, res) => {
  const { taskId } = req.params // Get the Task_id from the URL parameter

  try {
    // First, get the Task_app_Acronym from the task table
    const [taskRows] = await pool.query("SELECT Task_app_Acronym FROM task WHERE Task_id = ?", [taskId])

    if (taskRows.length === 0) {
      return res.status(404).json({ success: false, message: "Task not found." })
    }

    const taskAppAcronym = taskRows[0].Task_app_Acronym // Get the Task_app_Acronym

    // Now, get all Plan_names from the plan table that match the Task_app_Acronym
    const [planRows] = await pool.query("SELECT Plan_name FROM plan WHERE Plan_app_Acronym = ?", [taskAppAcronym])

    // Send the list of Plan_names as a response
    return res.json({
      success: true,
      plans: planRows
    })
  } catch (error) {
    console.error("Error retrieving plans:", error)
    return res.status(500).json({ success: false, message: "Internal server error." })
  }
}

//Create Task notes
export const createTaskNotes = async (req, res) => {
  const { notes, Task_id, Task_state } = req.body // Get notes, Task_id, and Task_state from request body

  // Check for a valid JWT token
  const token = req.cookies.jwtToken
  if (!token) {
    return res.status(401).json({ success: false, message: "No token found." })
  }

  try {
    // Decode the token to get the username
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const username = decoded.username // Get the username from the decoded token

    // Insert the new note into the database
    const currentDateTime = new Date() // Current date and time
    const [result] = await pool.query("INSERT INTO task_notes (datetime, Task_state, author, notes, Task_id) VALUES (?, ?, ?, ?, ?)", [currentDateTime, Task_state, username, notes, Task_id])

    return res.json({
      success: true,
      message: "Task note created successfully.",
      noteId: result.insertId // Return the ID of the newly created note
    })
  } catch (error) {
    console.error("Error creating task note:", error)
    return res.status(500).json({ success: false, message: "Internal server error." })
  }
}

//Retrieve Task Notes for TaskDetailScreen
export const getTaskNotes = async (req, res) => {
  const { taskId } = req.params // Get Task_id from URL parameters

  try {
    // Query to get all task notes for the specified Task_id
    const [notes] = await pool.query("SELECT * FROM task_notes WHERE Task_id = ?", [taskId])

    if (notes.length === 0) {
      return res.status(404).json({ success: false, message: "No notes found for this task." })
    }

    // Return the retrieved notes
    return res.json({
      success: true,
      notes: notes
    })
  } catch (error) {
    console.error("Error retrieving task notes:", error)
    return res.status(500).json({ success: false, message: "Internal server error." })
  }
}

//Update Task State after button Press(State and Owner)
export const updateTask = async (req, res) => {
  const { taskId } = req.params // Get Task_id from URL parameters
  const { Task_state, Task_owner } = req.body // Get updated fields from request body

  try {
    // Update the task in the database
    const [result] = await pool.query("UPDATE task SET Task_state = ?, Task_owner = ? WHERE Task_id = ?", [Task_state, Task_owner, taskId])

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Task not found." })
    }

    return res.json({ success: true, message: "Task updated successfully." })
  } catch (error) {
    console.error("Error updating task:", error)
    return res.status(500).json({ success: false, message: "Internal server error." })
  }
}

//Update Task State after Reject (State Only)
export const RejectTask = async (req, res) => {
  const { taskId } = req.params // Get Task_id from URL parameters
  const { Task_state } = req.body // Get updated fields from request body

  try {
    // Update the task in the database
    const [result] = await pool.query("UPDATE task SET Task_state = ? WHERE Task_id = ?", [Task_state, taskId])

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Task not found." })
    }

    return res.json({ success: true, message: "Task updated successfully." })
  } catch (error) {
    console.error("Error updating task:", error)
    return res.status(500).json({ success: false, message: "Internal server error." })
  }
}

//Update Task Plan (for Open Task(ProjMan))
export const updateTaskPlan = async (req, res) => {
  const { taskId } = req.params // Get Task_id from URL parameters
  const { Task_plan } = req.body // Get updated fields from request body

  try {
    // Update the task in the database
    const [result] = await pool.query("UPDATE task SET Task_plan = ? WHERE Task_id = ?", [Task_plan, taskId])

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Task not found." })
    }

    return res.json({ success: true, message: "Task updated successfully." })
  } catch (error) {
    console.error("Error updating task:", error)
    return res.status(500).json({ success: false, message: "Internal server error." })
  }
}

//Retrieve App Permit to get Permission to see Buttons
export const checkAppPermit = async (req, res) => {
  const { taskId, searchCrit } = req.params

  try {
    // First, get the Task_app_Acronym using the Task_id
    const [taskResult] = await pool.query("SELECT Task_app_Acronym FROM task WHERE Task_id = ?", [taskId])

    if (taskResult.length === 0) {
      return res.status(404).json({ success: false, message: "Task not found." })
    }

    const taskAppAcronym = taskResult[0].Task_app_Acronym

    // Now, get the app permissions using the Task_app_Acronym
    const [appResult] = await pool.query("SELECT ?? FROM app WHERE App_Acronym = ?", [searchCrit, taskAppAcronym])

    if (appResult.length === 0) {
      return res.status(404).json({ success: false, message: "App not found." })
    }

    // Get the username from the JWT token
    const token = req.cookies.jwtToken
    if (!token) {
      return res.status(401).json({ success: false, message: "No token found." })
    }

    try {
      // Decode token to get the username
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      const username = decoded.username // Get the username from the decoded token

      // Get user from accounts to check if they are active
      const [userRows] = await pool.query("SELECT active FROM accounts WHERE username = ?", [username])

      if (userRows.length === 0) {
        return res.status(404).json({ success: false, message: "User not found." })
      }

      const { active } = userRows[0]

      if (!active) {
        return res.status(403).json({ success: false, message: "User is not active." })
      }

      // Get the group names for the user
      const [groupRows] = await pool.query("SELECT group_name FROM user_group WHERE username = ?", [username])

      const groupNames = groupRows.map(row => row.group_name)

      // Compare group names with appResult
      const appPermissions = appResult[0][searchCrit] // Assuming appResult contains the permission data
      const hasPermission = groupNames.some(group => appPermissions.includes(group))

      if (hasPermission) {
        return res.json({ success: true, message: "User has permission.", data: appResult[0] })
      } else {
        return res.status(403).json({ success: false, message: "User does not have permission." })
      }
    } catch (err) {
      return res.status(401).json({ success: false, message: "Invalid token." })
    }
  } catch (error) {
    console.error("Error fetching app permissions:", error)
    return res.status(500).json({ success: false, message: "Internal server error." })
  }
}

//Retrieve Owner to get Permission to see Buttons (Doing Task)
export const checkOwner = async (req, res) => {
  const { taskId } = req.params

  const token = req.cookies.jwtToken
  if (!token) {
    return res.status(401).json({ success: false, message: "No token found." })
  }

  try {
    // First, get the Task_app_Acronym using the Task_id
    const [taskOwner] = await pool.query("SELECT Task_owner FROM task WHERE Task_id = ?", [taskId])

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const username = decoded.username // Get the username from the decoded token

    if (taskOwner[0].Task_owner === username) {
      return res.json({ success: true, message: "User is the owner of the task." })
    } else {
      return res.json({ success: false, message: "User is not the owner of the task." })
    }
  } catch (error) {
    console.error("Error fetching task owner:", error)
    return res.status(500).json({ success: false, message: "Internal server error." })
  }
}

//Retrieve Email address for Request Review Button
export const getEmail = async (req, res) => {
  const taskId = req.params.taskId

  const query = `
    SELECT acc.email 
    FROM task t
    JOIN app a ON t.Task_app_Acronym = a.App_Acronym
    JOIN \`group\` g ON a.App_permit_create = g.group_name
    JOIN user_group ug ON g.group_name = ug.group_name
    JOIN accounts acc ON ug.username = acc.username
    WHERE t.Task_id = ? AND acc.active = 1;
  `

  try {
    const [results] = await pool.query(query, [taskId]) // Use await with the query
    const emails = results.map(row => row.email)
    res.json({ success: true, emails })
  } catch (error) {
    console.error("Database query error:", error)
    return res.status(500).json({ success: false, message: "Database query error" })
  }
}

//Specs
export const GetTaskbyState = async (req, res) => {
  const state = req.params.Task_state; // Ensure this matches your route parameter

  const query = `
    SELECT * 
    FROM task
    WHERE Task_state = ?
  `;

  try {
    const [results] = await pool.query(query, [state]); // Use await with the query
    res.json({ success: true, tasks: results }); // Return all task details
  } catch (error) {
    console.error("Database query error:", error);
    return res.status(500).json({ success: false, message: "Database query error" });
  }
};

//Check for Unique App Acronym
export const appUnique = async (req, res) => {
  const { appAcronym } = req.body

  try {
    const [rows] = await pool.query("SELECT COUNT(*) AS count FROM app WHERE App_Acronym = ?", [appAcronym])

    if (rows[0].count > 0) {
      return res.json({ success: false, message: "App_Acronym already exists." })
    }

    return res.status(200).json({ success: true, message: "App_Acronym is available." })
  } catch (error) {
    console.error("Database error:", error)
    return res.status(500).json({ success: false, message: "An error occurred while checking the App_Acronym." })
  }
}

//Check for Unique Plan_name
export const planUnique = async (req, res) => {
  const { planName } = req.body

  try {
    const [rows] = await pool.query("SELECT COUNT(*) AS count FROM plan WHERE Plan_name = ?", [planName])

    if (rows[0].count > 0) {
      return res.json({ success: false, message: "Plan_name already exists." })
    }

    return res.status(200).json({ success: true, message: "Plan_name is available." })
  } catch (error) {
    console.error("Database error:", error)
    return res.status(500).json({ success: false, message: "An error occurred while checking the Plan_name." })
  }
}

//Check for Unique Task_name
export const taskUnique = async (req, res) => {
  const { taskName } = req.body

  try {
    const [rows] = await pool.query("SELECT COUNT(*) AS count FROM task WHERE Task_name = ?", [taskName])

    if (rows[0].count > 0) {
      return res.json({ success: false, message: "Task_name already exists." })
    }

    return res.status(200).json({ success: true, message: "Task_name is available." })
  } catch (error) {
    console.error("Database error:", error)
    return res.status(500).json({ success: false, message: "An error occurred while checking the Task_name." })
  }
}

//Check whether User is ProjMan based on App_Acronym for Permission
export const checkPMfromApp = async (req, res) => {
  const { App_Acronym, username } = req.params

  try {
    // Step 1: Get App_permit_Open for the App_Acronym
    const [appResults] = await pool.query("SELECT App_permit_Open FROM app WHERE App_Acronym = ?", [App_Acronym])

    if (appResults.length === 0) {
      return res.status(404).json({ success: false, message: "App not found" })
    }

    const appPermitOpen = appResults[0].App_permit_Open

    // Step 2: Get the group_name for the username
    const [userResults] = await pool.query("SELECT group_name FROM user_group WHERE username = ?", [username])

    if (userResults.length === 0) {
      return res.status(404).json({ success: false, message: "User not found" })
    }

    const userGroups = userResults.map(row => row.group_name)

    // Step 3: Check if user group is allowed in App_permit_Open
    const isAllowed = userGroups.includes(appPermitOpen)

    res.json({
      success: true,
      allowed: isAllowed
    })
  } catch (error) {
    console.error("Error checking permissions:", error)
    return res.status(500).json({ success: false, message: "Internal server error" })
  }
}

/*export const PromoteTask2Done = async (req, res) => {
  try {
    const { taskId } = req.params
    const { Task_owner } = req.body

    // Step 1: Update task state
    const [updateResult] = await pool.query(
      "UPDATE task SET Task_state = ?, Task_owner = ? WHERE Task_id = ?",
      ["Done", Task_owner, taskId]
    )

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Task not found." })
    }

    // Step 2: Get reviewer emails
    const query = `
      SELECT acc.email 
      FROM task t
      JOIN app a ON t.Task_app_Acronym = a.App_Acronym
      JOIN \`group\` g ON a.App_permit_create = g.group_name
      JOIN user_group ug ON g.group_name = ug.group_name
      JOIN accounts acc ON ug.username = acc.username
      WHERE t.Task_id = ? AND acc.active = 1;
    `
    const [emailResults] = await pool.query(query, [taskId])
    const reviewerEmails = emailResults.map(row => row.email)

    // Step 3: Send notification emails
    const subject = `Task "${taskId}" Ready for Review`
    const messageTemplate = `
Hello {email},

${Task_owner} has requested a review for Task ID "${taskId}".

Please log in to the system to review it.

Thank you,
TaskFlow System
    `

    for (const reviewerEmail of reviewerEmails) {
      const message = messageTemplate.replace("{email}", reviewerEmail)
      const result = await sendEmail(reviewerEmail, subject, message)
      if (!result.success) {
        console.error(`Failed to send to ${reviewerEmail}:`, result.error)
      }
    }

    // Step 4: Respond once, after everything is done
    return res.json({ success: true, message: "Task promoted and review emails sent." })
  } catch (error) {
    console.error("Error in promoteAndNotify:", error)
    res.status(500).json({ success: false, message: "Internal server error." })
  }
}*/