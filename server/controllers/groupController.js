import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import { pool } from "../server.js"

//Fetch Group_name from the database for User Manage
export const usersall = async (req, res) => {
  const sql = `
    SELECT
      a.username,
      a.email,
      a.active,
      GROUP_CONCAT(DISTINCT ug.group_name) AS groups_list
    FROM accounts a
    LEFT JOIN user_group ug ON a.username = ug.username
    GROUP BY a.username, a.email, a.active
  `

  try {
    const [results] = await pool.query(sql)

    // turn the comma-separated string into an array for each row
    const rows = results.map(r => ({
      username: r.username,
      email: r.email,
      active: r.active, // or: r.active === 1 to cast to boolean
      groups: r.groups_list ? r.groups_list.split(",") : []
    }))

    res.json(rows)
  } catch (err) {
    console.error("Error fetching users:", err)
    res.status(500).json({ error: "Internal server error" })
  }
}

//Fetch Group_name from the database
export const groups = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT group_name FROM `group`")
    res.json({ success: true, data: rows })
  } catch (error) {
    console.error("Error fetching group names:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
}

//Create new Accounts Entries from the details
export const accounts = async (req, res) => {
  const { username, password, email, active, groups } = req.body

  try {
    // Check if the username or email already exists
    const [existingUser] = await pool.query("SELECT * FROM accounts WHERE username = ? OR email = ?", [username, email])

    if (existingUser.length > 0) {
      return res.status(400).json({ error: "Username or email already exists" })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Insert into accounts table
    const [result] = await pool.query("INSERT INTO accounts (username, password, email, active) VALUES (?, ?, ?, ?)", [username, hashedPassword, email, active])

    // Insert into user_groups table for each selected group
    const groupInsertPromises = groups.map(async group => {
      await pool.query("INSERT INTO user_group (username, group_name) VALUES (?, ?)", [username, group])
    })

    // Wait for all group inserts to complete
    await Promise.all(groupInsertPromises)

    res.status(201).json({ message: "Account created successfully" })
  } catch (err) {
    console.error("Error inserting account:", err)
    res.status(500).json({ error: "Failed to create account", details: err })
  }
}

//Add more Groups in User Management
export const addGroups = async (req, res) => {
  const { group_name } = req.body

  if (!group_name || group_name.trim() === "") {
    return res.status(400).json({ error: "group_name is required" })
  }

  try {
    const sql = "INSERT INTO `group` (group_name) VALUES (?)"
    await pool.query(sql, [group_name])

    res.status(200).json({ message: "Group created successfully", group_name })
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      res.status(409).json({ error: "Group already exists" })
    } else {
      console.error("Error inserting group:", err)
      res.status(500).json({ error: "Internal server error" })
    }
  }
}

//Update all user in User Management
export const updateUser = async (req, res) => {
  const users = req.body

  try {
    for (const user of users) {
      const { username, password, email, active, groups } = user

      // Update account info (email + active status)
      await pool.query(`UPDATE accounts SET email = ?, active = ? WHERE username = ?`, [email, active, username])

      // Update password if provided
      if (password && password.trim() !== "") {
        const hashedPassword = await bcrypt.hash(password, 10) // ✅ hash
        await pool.query(`UPDATE accounts SET password = ? WHERE username = ?`, [hashedPassword, username])
      }

      // Update groups with helper
      await updateUserGroups(username, groups)
    }

    res.json({ success: true })
  } catch (error) {
    console.error("Error updating users:", error)
    res.status(500).json({ error: error.message })
  }
}

//Used in updateUser
export const updateUserGroups = async (username, groups) => {
  // First, delete existing groups
  await pool.execute(`DELETE FROM user_group WHERE username = ?`, [username])

  // Then insert the new groups
  if (groups && groups.length > 0) {
    const insertPromises = groups.map(group => pool.execute(`INSERT INTO user_group (username, group_name) VALUES (?, ?)`, [username, group]))
    await Promise.all(insertPromises)
  }
}

//Verify Group and Active Status (MiddleWare)
export const verifyGroup = group_name => {
  return async (req, res, next) => {
    const token = req.cookies.jwtToken

    if (!token) {
      return res.status(401).json({ success: false, message: "No token found." })
    }

    try {
      // Decode token to get username
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      const username = decoded.username

      if (!username) {
        return res.status(407).json({ success: false, message: "Invalid token: missing username." })
      }

      // ✅ Check if user belongs to the specified group
      const [groupRows] = await pool.query(
        "SELECT COUNT(*) AS isInGroup FROM user_group WHERE username = ? AND group_name = ?",
        [username, group_name]
      )

      const isInGroup = groupRows[0].isInGroup > 0

      if (!isInGroup) {
        return res.status(408).json({
          success: false,
          message: `Access denied: User '${username}' is not in group '${group_name}'.`
        })
      }

      // ✅ Attach user info to the request object for later use
      req.username = username
      req.isInGroup = true

      // Continue to next middleware or route
      next()
    } catch (err) {
      console.error("Verify group error:", err.message)
      return res.status(407).json({ success: false, message: "Invalid or expired token." })
    }
  }
}

// Check for Active Status (MiddleWare)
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