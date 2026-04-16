import { createContext, useContext, useMemo, useEffect, useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import axios from "../utils/axios"

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null) // user object or null
  const [loading, setLoading] = useState(true) // global auth loading
  const [isAdmin, setIsAdmin] = useState(false) // new: admin flag
  const [loadingAdmin, setLoadingAdmin] = useState(false) // new: admin check loading
  const navigate = useNavigate()
  const location = useLocation()

  // On mount or location change → verify token
  useEffect(() => {
    const verifyUserAndAdmin = async () => {
      setLoading(true)
      try {
      // Verify token
      const res = await axios.post("http://localhost:5000/api/auth/verify-token", {}, { withCredentials: true })
      if (res.data.success) {
        setUser(res.data.data)

        // ALSO check admin once here
        const adminRes = await axios.post("http://localhost:5000/api/auth/verify-admin", {}, { withCredentials: true })
        if (adminRes.data.success && adminRes.data.isAdmin) {
          setIsAdmin(true)
        } else {
          setIsAdmin(false)
        }
      } else {
        setUser(null)
        setIsAdmin(false)
      }
    } catch (err) {
      setUser(null)
      setIsAdmin(false)
    } finally {
      setLoading(false)
    }
  }

  verifyUserAndAdmin()
}, [location])

  // Admin validation (called only when needed)
  const checkAdmin = async () => {
    setLoadingAdmin(true)
    try {
      const response = await axios.post("http://localhost:5000/api/auth/verify-admin", {}, { withCredentials: true })
      if (response.data.success && response.data.isAdmin) {
        setIsAdmin(true)
        return true
      } else {
        setIsAdmin(false)
        return false
      }
    } catch (error) {
      console.error("Error validating admin:", error)
      setIsAdmin(false)
      return false
    } finally {
      setLoadingAdmin(false)
    }
  }

  // Login
  const login = async credentials => {
    try {
      const res = await axios.post("http://localhost:5000/api/auth/login", credentials, {
        withCredentials: true
      })
      if (res.data.success) {
        setUser(res.data.username)
        return true
      } else {
        throw new Error("Login failed")
      }
    } catch (err) {
      throw err
    }
  }

  // Logout
  const logout = async () => {
    try {
      await axios.post("http://localhost:5000/api/logout", {}, { withCredentials: true })
    } catch (err) {
      console.error("Logout error:", err.message)
    } finally {
      setUser(null)
      setIsAdmin(false)
      navigate("/", { replace: true })
    }
  }

  const value = useMemo(
    () => ({
      user,
      setUser,
      loading,
      setLoading,
      isAdmin,
      checkAdmin, // expose admin check
      loadingAdmin,
      login,
      logout
    }),
    [user, loading, isAdmin, loadingAdmin]
  )

  return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>
}

export const useAuth = () => {
  return useContext(AuthContext)
}
