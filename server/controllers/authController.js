import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import { pool } from "../server.js" // Import your pool connection

//Check Details and Cookie Creation
export const login = async (req, res) => {
  const { username, password } = req.body
  const sql = "SELECT * FROM accounts WHERE username = ? AND active = 1"

  try {
    const [results] = await pool.query(sql, [username])
    if (results.length > 0) {
      const user = results[0]
      const match = await bcrypt.compare(password, user.password)

      if (match) {
        const token = jwt.sign(
          {
            username: user.username,
            ipAddress: req.ip,
            browserType: req.headers["user-agent"]
          },
          process.env.JWT_SECRET
        )

        res.cookie("jwtToken", token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "Strict"
        })

        res.json({ success: true, username: user.username })
      } else {
        res.json({ success: false, message: "Invalid password" })
      }
    } else {
      res.json({ success: false, message: "User not found" })
    }
  } catch (err) {
    res.status(500).json({ success: false, error: "Database error", details: err.message })
  }
}

//Clear Cookie
export const logout = (req, res) => {
  res.clearCookie("jwtToken") // Clear the cookie
  res.json({ success: true, message: "Logged out successfully" })
}

//Auth for Protected Route
export const verifyToken = async (req, res) => {
  try {
    const token = req.cookies.jwtToken

    if (!token) {
      return res.status(401).json({ success: false, message: "No token found." })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    const currentIp = req.ip
    const currentUA = req.headers["user-agent"]

    // Query the database for the user and active status
    const [rows] = await pool.query("SELECT username, active FROM accounts WHERE username = ?", [decoded.username])

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "User not found." })
    }

    const user = rows[0]

    // Send info back to frontend
    res.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        active: user.active,
        tokenIp: decoded.ipAddress,
        tokenBrowser: decoded.browserType
      },
      current: {
        ip: currentIp,
        browser: currentUA
      }
    })
  } catch (err) {
    console.error("Verify token error:", err.message)
    return res.status(403).json({ success: false, message: "Invalid or expired token." })
  }
}

//Verify Admin Status for AppHeader and Protected Routes
export const verifyAdmin = async (req, res) => {
  try {
    const token = req.cookies.jwtToken

    if (!token) {
      return res.status(401).json({ success: false, message: "No token found." })
    }

    // Decode token
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const username = decoded.username

    // Check if user belongs to "admin" group
    const [groupRows] = await pool.query("SELECT * FROM user_group WHERE username = ? AND group_name = 'admin'", [username])

    const isAdmin = groupRows.length > 0
    res.json({ success: true, isAdmin })
  } catch (err) {
    console.error("Verify admin error:", err.message)
    return res.status(403).json({ success: false, message: "Invalid or expired token." })
  }
}

//Current Password Check in Update Profile
export const checkPassword = async (req, res) => {
  const { username, password } = req.body

  if (!username || !password) {
    return res.status(400).json({ success: false, message: "Username and password are required" })
  }

  try {
    // Get user by id
    const [results] = await pool.query("SELECT password FROM accounts WHERE username = ?", [username])

    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "User not found" })
    }

    const hashedPassword = results[0].password

    // Compare input password with hashed password
    const match = await bcrypt.compare(password, hashedPassword)

    if (match) {
      return res.json({ success: true, message: "Password is correct" })
    } else {
      return res.json({ success: false, message: "Password is incorrect" })
    }
  } catch (err) {
    console.error("Error checking password:", err.message)
    res.status(500).json({ success: false, message: "Server error", error: err.message })
  }
}

//Check Username and Email Uniqueness in User Management
export const checkUnique = async (req, res) => {
  const { username, email } = req.body

  const query = `
    SELECT 
      (SELECT COUNT(*) FROM accounts WHERE username = ?) AS usernameExists,
      (SELECT COUNT(*) FROM accounts WHERE email = ?) AS emailExists
  `

  try {
    const [results] = await pool.query(query, [username, email]) // Use pool.query

    const usernameExists = results[0].usernameExists > 0
    const emailExists = results[0].emailExists > 0

    res.json({
      usernameUnique: !usernameExists,
      emailUnique: !emailExists
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}

//Specs and used to CheckGroup
export const checkGroup = async (req, res, next) => {
  const { username, group_name } = req.params // Get both username and group_name from params

  const sql = `
    SELECT COUNT(*) AS isInGroup
    FROM user_group ug
    JOIN accounts a ON a.username = ug.username
    WHERE ug.group_name = ? AND a.username = ?
  `

  try {
    const [results] = await pool.query(sql, [group_name, username]) // Pass both parameters

    // Check if the user is in the group
    const isInGroup = results[0].isInGroup > 0

    res.json({
      group_name,
      username,
      isInGroup
    })
  } catch (error) {
    console.error("Error checking user group:", error.message)
    return res.status(500).json({ error: "Database error", details: error.message })
  }
}

//Check whether the user is active
export const active = async (req, res, next) => {
  // Retrieve username from params
  const { username } = req.params

  // Check if username is provided
  if (!username) {
    return res.status(400).json({ success: false, message: "Username is required." })
  }

  try {
    const [rows] = await pool.query("SELECT active FROM accounts WHERE username = ?", [username])

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "User not found." })
    }

    const isActive = rows[0].active === 1 // Convert to boolean

    if (req.method === "GET") {
      // If called as an endpoint
      return res.json({
        success: true,
        username: username,
        active: isActive
      })
    } else {
      // If used as middleware
      req.isActive = isActive // Attach the active status to the request object
      next() // Proceed to the next middleware or endpoint
    }
  } catch (error) {
    console.error("DB error:", error)
    return res.status(500).json({ success: false, message: "Server error" })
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
      const [groupRows] = await pool.query("SELECT COUNT(*) AS isInGroup FROM user_group WHERE username = ? AND group_name = ?", [username, group_name])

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