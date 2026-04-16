import { useState, useEffect } from "react"
import { useAuth } from "./hooks/useAuth" // ✅ adjust path
import { useNavigate } from "react-router-dom"

export const Login = () => {
  const { login } = useAuth() // ✅ get login from AuthProvider
  const [loginError, setLoginError] = useState(false)
  const { loading } = useAuth()
  const navigate = useNavigate()

  const handleLogin = async event => {
    event.preventDefault()
    const username = document.getElementById("username").value
    const password = document.getElementById("password").value

    try {
      const user = await login({ username, password }) // ✅ calls AuthProvider login
      setLoginError(false) // Reset error on successful login
      if (user) {
        navigate("/home")
      }
    } catch (err) {
      setLoginError(true)
      console.error("Login error:", err)
    }
  }

  const handleKeyDown = event => {
    if (event.key === "Enter") {
      handleLogin(event)
    }
  }

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  return (
    <div className="flex flex-col items-center  min-h-screen ">
      <header className="w-full bg-gray-300 p-4">
        <p className="text-xl font-bold ">Task Management System</p>
      </header>
      <main className="bg-white p-6 rounded-md mt-4 w-full max-w-md">
        <p className="text-xl font-bold text-center">Welcome to the TMS!</p>
        <p className="text-center mb-4">To get started, please login.</p>
        {loginError && <p className="text-red-500 mb-4 text-center text-sm">The username or password is incorrect.</p>}
        <label className="text-sm text-black block mb-1" htmlFor="username">
          Username
        </label>
        <input
          type="text"
          id="username"
          name="username"
          className="h-10 w-full px-3 border border-gray-400 rounded-md mb-4"
          placeholder="Input Username"
        />
        <label className="text-sm text-black block mb-1" htmlFor="password">
          Password
        </label>
        <input
          type="password"
          id="password"
          name="password"
          className="h-10 w-full px-3 border border-gray-400 rounded-md mb-4"
          placeholder="Input Password"
        />
        <div className="flex justify-between items-center">
          
          <div className="text-sm text-black text-left mr-4">
            Don't have an account? <br />
            Contact us at <span className="text-blue-500">admin@tms.com</span>
          </div>

          <button
            className={`w-28 h-10 bg-gray-300 border-none flex items-center justify-center cursor-pointer rounded-md ${loading ? "opacity-50" : ""}`}
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
          
        </div>
      </main>
    </div>
  )
}

export default Login