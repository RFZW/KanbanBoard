import jwt from "jsonwebtoken"
import dotenv from "dotenv"

dotenv.config()
export const validateSession = (req, res, next) => {
  const token = req.cookies.jwtToken

  if (!token) {
    return res.status(401).json({ success: false, message: "No token found." })
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ success: false, message: "Token verification failed.", error: err.message })
    }

    // Check IP address and browser type
    const currentIpAddress = req.ip
    const currentBrowserType = req.headers["user-agent"]

    if (decoded.ipAddress !== currentIpAddress || decoded.browserType !== currentBrowserType) {
      return logoutUser(req, res)
    }

    req.user = decoded // Attach user data to the request
    next() // Proceed to the next middleware or route handler
  })
}

const logoutUser = (req, res) => {
  res.clearCookie("jwtToken") // Clear the JWT cookie
  res.status(403).json({ success: false, message: "Session invalid. Logging out." })
}
