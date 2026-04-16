import React from "react"
import { useNavigate } from "react-router-dom"
import { AppHeader } from "./Component/appHeader"
import { useAuth } from "./hooks/useAuth"
import axios from "./utils/axios"
import { validateNewPassword } from "./utils/passwordValidation"
import { validateEmail } from "./utils/emailValidation"

function UpdateProfile() {
  const navigate = useNavigate()
  const [username, setUsername] = React.useState("")
  const [mail, setMail] = React.useState("")
  const [groups, setGroups] = React.useState("")
  const [curPassword, setCurPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [invalidEmail, setInvalidEmail] = React.useState("")
  const [newPasswordError, setNewPasswordError] = React.useState("")
  const [successMessage, setSuccessMessage] = React.useState("")
  const { user } = useAuth()
  const currentUsername = user?.username // Use username instead of userId

  React.useEffect(() => {
    if (currentUsername) {
      const loadUserData = async () => {
        try {
          const userInfoResponse = await axios.get(`http://localhost:5000/api/users/${currentUsername}/details`, { withCredentials: true })
          const userInfo = userInfoResponse.data
          setUsername(userInfo.username)
          setMail(userInfo.email)
          setGroups(userInfo.group_names || "")
        } catch (error) {
          console.error("Error getting user data:", error)
        }
      }
      loadUserData()
    }
  }, [currentUsername])

  const checkPassword = async (username, password) => { // Change id to username
    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/check-password",
        { username, password }, // Change id to username
        { withCredentials: true } // Ensure credentials are included
      )

      return response.data.success // Access the success property from the response
    } catch (err) {
      console.error("Check password failed:", err)
      return false
    }
  }

  const updateAccount = async (username, newPassword, newEmail) => { // Change userId to username
    try {
      let endpoint
      let payload

      if (newPassword === "") {
        endpoint = "http://localhost:5000/api/users/update-accountemail"
        payload = { username, newEmail } // Change id to username
      } else {
        endpoint = "http://localhost:5000/api/users/update-account"
        payload = { username, newPassword, newEmail } // Change id to username
      }

      const response = await axios.post(endpoint, payload, {
        headers: { "Content-Type": "application/json" },
        withCredentials: true // Include credentials for the request
      })

      return response.data // Return the response data
    } catch (error) {
      console.error("Error updating profile:", error)
      throw new Error("An error occurred while updating the profile.")
    }
  }

  const handleUpdateProfile = async () => {
    setSuccessMessage("")
    let hasError = false

    const evalidationErrors = validateEmail(mail)
    if (evalidationErrors.length > 0) {
      setInvalidEmail(evalidationErrors)
      setSuccessMessage("Invalid Email")
      hasError = true
    } else {
      setInvalidEmail("")
    }

    const isPasswordValid = await checkPassword(currentUsername, curPassword) // Change userId to currentUsername
    if (!isPasswordValid) {
      hasError = true
      setSuccessMessage("Current password is incorrect")
    }

    if (newPassword !== "") {
      const npvalidationErrors = validateNewPassword(newPassword)
      if (npvalidationErrors.length > 0) {
        setNewPasswordError(npvalidationErrors)
        setSuccessMessage(npvalidationErrors)
        hasError = true
      } else {
        setNewPasswordError("")
      }
    }

    if (!hasError) {
      try {
        const data = await updateAccount(currentUsername, newPassword, mail) // Change userId to currentUsername
        setSuccessMessage(data.message)
      } catch (error) {
        setSuccessMessage(error.message || "Failed to update account")
      }
    }
  }

  return (
    <div className="text-center min-h-screen bg-white">
      <AppHeader username={currentUsername} /> {/* Pass username instead of userId */}

      <div className="flex flex-col items-center justify-start text-black p-4">
        <div className="mt-6 grid grid-cols-3 gap-3 w-full max-w-xl ">
          <label className="font-bold text-lg col-span-3 text-left">My Account</label>

          {/* Username */}
          <label htmlFor="username" className="text-sm text-left col-span-1">
            Username:
          </label>
          <input type="text" id="username" name="username" className="h-10 w-full px-3 bg-gray-300 border border-gray-300 rounded text-base col-span-2" value={username} onChange={e => setUsername(e.target.value)} disabled />

          {/* Email */}
          <label htmlFor="email" className="text-sm text-left col-span-1">
            Email Address:
          </label>
          <input type="email" id="email" name="email" className="h-10 w-full px-3 border border-gray-200 rounded text-base col-span-2" value={mail} onChange={e => setMail(e.target.value)} />

          {/* Current Password */}
          <label htmlFor="curPassword" className="text-sm text-left col-span-1">
            Current Password:
          </label>
          <input type="password" id="curPassword" name="curPassword" className="h-10 w-full px-3 border border-gray-200 rounded text-base col-span-2" value={curPassword} onChange={e => setCurPassword(e.target.value)} placeholder="Please input password to proceed with changes" />

          {/* New Password */}
          <label htmlFor="newPassword" className="text-sm text-left col-span-1">
            New Password:
          </label>
          <input type="password" id="newPassword" name="newPassword" className="h-10 w-full px-3 border border-gray-200 rounded text-base col-span-2" value={newPassword} onChange={e => setNewPassword(e.target.value)} />

          {/* Groups */}
          <label htmlFor="groups" className="text-sm text-left">
            Group(s):
          </label>
          <input type="text" id="groups" name="groups" className="h-10 w-full px-3 bg-gray-300 border border-gray-300 rounded text-base col-span-2" value={groups} disabled />

          {/* Update Button */}
          <div className="col-span-3 flex justify-end mt-4">
            <button className="w-32 h-10 bg-gray-400 hover:bg-gray-500 text-black font-medium rounded flex items-center justify-center cursor-pointer" onClick={handleUpdateProfile}>
              Update Profile
            </button>
          </div>

          {/* Success/Error Messages */}
          {successMessage && <div className="col-span-3 text-black-500 mt-3 text-right">{successMessage}</div>}
        </div>
      </div>
    </div>
  )
}

export default UpdateProfile