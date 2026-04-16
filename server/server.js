import mysql from "mysql2/promise"
import express from "express"
//import nodemailer from "nodemailer"
import cors from "cors"
import cookieParser from "cookie-parser"
import { validateSession } from "./middleware/sessionValidation.js"
import authRoutes from "./routes/authRoutes.js"
import userRoutes from "./routes/userRoutes.js"
import groupRoutes from "./routes/groupRoutes.js"
import taskRoutes from "./routes/taskRoutes.js"
//import mailRoutes from "./routes/mailRoutes.js";
import dotenv from "dotenv"

dotenv.config()
const app = express()
const PORT = 5000

app.use(express.json())
app.use(cookieParser())
app.use(cors({ origin: "http://localhost:5173", credentials: true }))

// Create a connection pool
export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
})

// Middleware for protected routes
app.use("/api/protected", validateSession)

// Use routes
app.use("/api/auth", authRoutes)
app.use("/api/users", userRoutes)
app.use("/api/groups", groupRoutes)
app.use("/api/tasks", taskRoutes)
//app.use("/api/mail", mailRoutes)

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
