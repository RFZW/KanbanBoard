import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import { pool } from "../server.js"

//Populate info in Update Profile (Get accounts and user_group info with Username)
export const infoUP = async (req, res) => {
  const username = req.params.username // Get the username from the URL parameters

  // Validate username format if necessary
  if (!username || username.length < 1) {
    return res.status(400).json({ error: "Invalid username" })
  }

  const sql = `
    SELECT a.username, a.email, a.active, GROUP_CONCAT(ug.group_name) AS group_names
    FROM accounts a
    LEFT JOIN user_group ug ON a.username = ug.username
    WHERE a.username = ?
    GROUP BY a.username`

  try {
    const [results] = await pool.query(sql, [username])

    if (results.length > 0) {
      // Exclude password from the response
      const { password, ...userData } = results[0]
      res.json(userData) // Return the user data with aggregated group names
    } else {
      res.status(404).json({ error: "User not found" }) // Handle user not found
    }
  } catch (err) {
    console.error("Database error:", err.message) // Log the error for debugging
    res.status(500).json({ error: "Database error", details: err.message }) // Handle database errors
  }
}

//Used in UpdateProfile (Update Password and Email with Username)
export const updateAccount = async (req, res) => {
  const { username, newPassword, newEmail } = req.body

  if (!username || !newPassword || !newEmail) {
    return res.status(400).json({ success: false, message: "username, newPassword, and newEmail are required" })
  }

  try {
    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10)

    // Update user in DB
    const [result] = await pool.query("UPDATE accounts SET password = ?, email = ? WHERE username = ?", [hashedPassword, newEmail, username])

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "User not found" })
    }

    res.json({ success: true, message: "Account updated successfully" })
  } catch (err) {
    console.error("Error updating account:", err.message)
    res.status(500).json({ success: false, message: "Server error", error: err.message })
  }
}

//Used in UpdateProfile - Only Email (Update Email with Username)
export const updateAccountEmail = async (req, res) => {
  const { username, newEmail } = req.body

  if (!username || !newEmail) {
    return res.status(400).json({ success: false, message: "username and newEmail are required" })
  }

  try {
    // Update user in DB
    const [result] = await pool.query("UPDATE accounts SET email = ? WHERE username = ?", [newEmail, username])

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "User not found" })
    }

    res.json({ success: true, message: "Account updated successfully" })
  } catch (err) {
    console.error("Error updating account:", err.message)
    res.status(500).json({ success: false, message: "Server error", error: err.message })
  }
}

// Check for Active Status (MiddleWare) (Get username from JWT to check Active Status)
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