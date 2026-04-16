import React, { useEffect } from "react"
import { Navigate, useNavigate } from "react-router-dom"
import { useAuth } from "../hooks/useAuth"
import axios from "../utils/axios"

export const ProtectedRoute = ({ children }) => {
  const { user, loading, setUser } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const validateSession = async () => {
      try {
        // Step 1: Verify token
        const response = await axios.post("http://localhost:5000/api/auth/verify-token", {}, { withCredentials: true })

        if (!response.data.success) {
          await handleLogout() // Clear cookies before redirecting
          return
        }

        const userData = response.data.data
        setUser(userData) // update context if needed

        // Step 2: Check if user is active
        const activeCheck = await axios.get(`http://localhost:5000/api/auth/${userData.username}/active`, { withCredentials: true })

        if (!activeCheck.data.success || !activeCheck.data.active) {
          await handleLogout() // Clear cookies before redirecting
          return
        }
      } catch (error) {
        console.error("ProtectedRoute validation failed:", error.message)
        await handleLogout() // Clear cookies before redirecting
      }
    }

    const handleLogout = async () => {
      try {
        await axios.post("http://localhost:5000/api/auth/logout", {}, { withCredentials: true })
        navigate("/login", { replace: true })
      } catch (logoutError) {
        console.error("Logout failed:", logoutError.message)
      }
    }

    validateSession()
  }, [navigate, setUser])

  if (loading) {
    return <div>Loading...</div> // Spinner/loader
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children
}