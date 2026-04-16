import React, { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { UserGroupIcon, Cog8ToothIcon, ArrowRightStartOnRectangleIcon } from "@heroicons/react/24/outline"
import axios from "../utils/axios"

export const AppHeader = ({ userId }) => {
  const navigate = useNavigate()
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const res = await axios.post("http://localhost:5000/api/auth/verify-admin", {}, { withCredentials: true })
        if (res.data.success) {
          setIsAdmin(res.data.isAdmin)
        }
      } catch (error) {
        console.error("Failed to check admin:", error)
      }
    }

    checkAdmin()
  }, [])

  const handleLogout = async () => {
    try {
      const response = await axios.post("http://localhost:5000/api/auth/logout", {}, { withCredentials: true })

      if (response.data.success) {
        navigate("/login")
      } else {
        console.error("Logout failed")
      }
    } catch (error) {
      console.error("Error during logout:", error)
    }
  }

  return (
    <header
      className="
        bg-gray-200
        min-h-[10vh]
        flex
        justify-between
        items-center
        px-4
        py-2
      "
    >
      <h1 className="text-xl font-bold cursor-pointer" onClick={() => navigate("/home")}>
        Task Management System
      </h1>

      <div className="flex items-center gap-4">
        {isAdmin && <UserGroupIcon className="w-6 h-6 cursor-pointer text-gray-700 hover:text-gray-900" onClick={() => navigate("/userManage", { state: { id: userId } })} />}
        <Cog8ToothIcon className="w-6 h-6 cursor-pointer text-gray-700 hover:text-gray-900" onClick={() => navigate("/updateProfile", { state: { id: userId } })} />
        <ArrowRightStartOnRectangleIcon className="w-6 h-6 cursor-pointer text-gray-700 hover:text-red-600" onClick={handleLogout} />
      </div>
    </header>
  )
}
