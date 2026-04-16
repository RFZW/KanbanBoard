import React, { useEffect } from "react"
import { Navigate, useNavigate } from "react-router-dom"
import { useAuth } from "../hooks/useAuth"

export const AdminRoute = ({ children }) => {
  const { user, loading, isAdmin } = useAuth()

  if (loading) return <div>Loading...</div>
  if (!user) return <Navigate to="/" replace />
  if (!isAdmin) return <Navigate to="/home" replace />

  return children
}
