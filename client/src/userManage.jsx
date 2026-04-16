import React, { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import axios from "./utils/axios"
import { AppHeader } from "./Component/appHeader"
import { useAuth } from "./hooks/useAuth"
import { validateNewPassword } from "./utils/passwordValidation"
import { validateEmail } from "./utils/emailValidation"

function UserManage() {
  const navigate = useNavigate()
  const [savedMessage, setSavedMessage] = useState("")
  const { user } = useAuth()
  const userId = user?.id

  const [tableData, setTableData] = useState([])
  const [initialData, setInitialData] = useState([])
  const [newEntry, setNewEntry] = useState({ username: "", password: "", email: "", groups: [], active: false })
  const [groups, setGroups] = useState([])
  const [dropdownVisible, setDropdownVisible] = useState(false)
  const [dropdownRow, setDropdownRow] = useState(null)
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 })

  // New state for Add Group pop-up
  const [isAddGroupVisible, setIsAddGroupVisible] = useState(false)
  const [newGroupName, setNewGroupName] = useState("")

  const dropdownRef = useRef()

  const fetchUsers = async () => {
    try {
      const response = await axios.get("http://localhost:5000/api/groups/usersall", { withCredentials: true })
      const formattedData = response.data.map(u => ({
        username: u.username,
        password: "", // not returned by API, keep empty unless you add it
        email: u.email,
        groups: u.groups,
        active: u.active === 1 || u.active === true, // ensure boolean
        isDisabled: u.username === "admin" // Disable fields if username is "admin"
      }))
      setTableData(formattedData)
      setInitialData(JSON.parse(JSON.stringify(formattedData))) // Create a deep copy
    } catch (err) {
      console.error("Error fetching users:", err)
    }
  }

  useEffect(() => {
    fetchUsers() // Initial fetch of users
  }, [])

  // Fetch groups list
  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const response = await axios.get("http://localhost:5000/api/groups/groups", { withCredentials: true })
        if (response.data.success) {
          setGroups(response.data.data.map(group => group.group_name))
        }
      } catch (error) {
        console.error("Error fetching groups:", error)
      }
    }
    fetchGroups()
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = event => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownVisible(false)
        setDropdownRow(null)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [dropdownRef])

  const handleAddGroupClick = () => {
    setIsAddGroupVisible(prev => !prev)
  }

  const handleAddNewGroup = async () => {
    if (!newGroupName) {
      setSavedMessage("Group name cannot be empty")
      return
    }

    try {
      const response = await axios.post(
        "http://localhost:5000/api/groups/addgroups",
        {
          group_name: newGroupName
        },
        { withCredentials: true }
      )

      if (response.status === 200) {
        setGroups(prev => [...prev, response.data.group_name]) // Update local state
        setNewGroupName("") // Clear input field
        setIsAddGroupVisible(false) // Close pop-up
        setSavedMessage("Group added successfully")
      } else {
        setSavedMessage(response.data.error || "Failed to add group")
      }
    } catch (error) {
      console.error("Error adding group:", error)
      setSavedMessage("Internal server error")
    }
  }

  const handleInputChange = (index, field, value) => {
    const newData = [...tableData]
    newData[index][field] = value
    setTableData(newData)
  }

  const handleCheckboxChange = index => {
    const newData = [...tableData]
    newData[index].active = !newData[index].active
    setTableData(newData)
  }

  const handleNewEntryChange = (field, value) => {
    setNewEntry(prev => ({ ...prev, [field]: value }))
  }

  const handleAddEntry = async e => {
    if (e.key === "Enter") {
      // 1. Check empty fields
      if (!newEntry.username || !newEntry.password || !newEntry.email || !newEntry.active) {
        if (!newEntry.username) {
          setSavedMessage("Please enter a username")
        } else if (newEntry.username.length > 50) {
          setSavedMessage("Username should be less than 50 characters")
        } else if (!newEntry.password) {
          setSavedMessage("Please enter a password")
        } else if (!newEntry.email) {
          setSavedMessage("Invalid email")
        } else if (!newEntry.active) {
          setSavedMessage("Set to Active")
        }
        return
      }

      // 2. Validate password
      const passwordErrors = validateNewPassword(newEntry.password)
      if (passwordErrors.length > 0) {
        setSavedMessage(passwordErrors)
        return
      }

      // 3. Validate email
      const emailErrors = validateEmail(newEntry.email)
      if (emailErrors.length > 0) {
        setSavedMessage("Invalid email")
        return
      }

      try {
        // 4. Call backend uniqueness check
        const response = await axios.post(
          "http://localhost:5000/api/auth/check-uniqueness",
          {
            username: newEntry.username,
            email: newEntry.email
          },
          { withCredentials: true }
        )

        if (!response.data.usernameUnique) {
          setSavedMessage("Username not unique")
          return
        }
        if (!response.data.emailUnique) {
          setSavedMessage("Email not unique")
          return
        }

        // ✅ Passed all checks → Send to /api/accounts
        const createResponse = await axios.post("http://localhost:5000/api/groups/accounts", newEntry, { withCredentials: true })

        if (createResponse.status !== 201) {
          console.error("❌ Failed to create account:", createResponse.data.error || createResponse.data)
          return
        }
        setSavedMessage("Account Created")
        setTimeout(() => setSavedMessage(""), 3000)

        // Refresh table by adding new entry locally
        await fetchUsers()
        setNewEntry({ username: "", password: "", email: "", groups: [], active: false })
      } catch (error) {
        console.error("❌ Error during account creation:", error)
      }
    }
  }

  const handleSaveChanges = async () => {
    const changes = []
    const validationErrors = []

    // Collect changed information
    for (const user of tableData) {
      const originalUser = initialData.find(u => u.username === user.username)

      // Check if originalUser exists
      if (!originalUser) {
        console.warn(`User not found in initial data: ${user.username}`)
        continue // Skip if the user is not found
      }
      // Compare with original data
      const hasChanges = originalUser.email !== user.email || originalUser.active !== user.active || originalUser.groups.join(",") !== user.groups.join(",") || (user.password && originalUser.password !== user.password)

      if (hasChanges) {
        const password = user.password || ""

        // Validate password only if it's provided
        if (password) {
          const passwordErrors = validateNewPassword(password)
          if (passwordErrors.length > 0) {
            setSavedMessage(passwordErrors)
            validationErrors.push(`Password validation failed for ${user.username}: ${passwordErrors.join(", ")}`)
            continue
          }
        }

        // Validate email
        const emailErrors = validateEmail(user.email) // Corrected to use user.email
        if (emailErrors.length > 0) {
          setSavedMessage("Invalid Email")
          validationErrors.push(`Email validation failed for ${user.username}: ${emailErrors.join(", ")}`)
          continue
        }

        // Push the changes if validation passes
        changes.push({
          username: user.username,
          password, // Include password if it's present
          email: user.email,
          active: user.active ? 1 : 0, // Convert boolean to 1/0 for active
          groups: user.groups.length > 0 ? user.groups : [] // Include groups or empty array if none
        })
      }
    }

    // Handle validation errors
    if (validationErrors.length > 0) {
      return
    }

    // If there are changes, send them to the API
    if (changes.length > 0) {

      try {
        const response = await axios.patch(
          "http://localhost:5000/api/groups/update-users",
          changes,
          { withCredentials: true },
          {
            headers: {
              "Content-Type": "application/json"
            }
          }
        )

        if (response.status !== 200) {
          console.error("❌ Failed to save changes:", response.data.error || response.data)
          return
        }
        setSavedMessage("Changes saved")
        await fetchUsers()

        setTimeout(() => setSavedMessage(""), 3000)
      } catch (error) {
        console.error("❌ Error during saving changes:", error)
      }
    } else {
    }
  }

  const toggleDropdown = (e, rowIndex) => {
    if (dropdownVisible && dropdownRow === rowIndex) {
      setDropdownVisible(false)
      setDropdownRow(null)
    } else {
      setDropdownVisible(true)
      setDropdownRow(rowIndex)
      const rect = e.currentTarget.getBoundingClientRect()
      setDropdownPosition({ top: rect.bottom, left: rect.left })
    }
  }

  // For new entry
  const handleGroupToggleNewEntry = group => {
    setNewEntry(prev => {
      const updatedGroups = prev.groups.includes(group) ? prev.groups.filter(g => g !== group) : [...prev.groups, group]
      return { ...prev, groups: updatedGroups }
    })
  }

  // For existing users
  const handleGroupToggleExisting = (rowIndex, group) => {
    const newData = [...tableData]
    const currentGroups = newData[rowIndex].groups
    newData[rowIndex].groups = currentGroups.includes(group) ? currentGroups.filter(g => g !== group) : [...currentGroups, group]
    setTableData(newData)
  }

  return (
    <div>
      <AppHeader userId={userId} />
      <div className="bg-white min-h-screen flex flex-col items-center justify-start">
        <div className="w-full max-w-6xl p-4">
          <div className="flex items-center mb-4">
            <h2 className="text-xl font-bold">User Management</h2>
            <div className="ml-auto flex items-center">
              {savedMessage && <div className="text-sm text-right mr-4 text-black-500">{savedMessage}</div>}
              <button className="bg-gray-200 text-sm px-4 py-2 rounded mr-2" onClick={handleAddGroupClick}>
                Add Group
              </button>
              <button className="bg-gray-200 text-sm px-4 py-2 rounded" onClick={handleSaveChanges}>
                Save Changes
              </button>
            </div>
          </div>

          {isAddGroupVisible && (
            <div className="absolute bg-white border border-gray-300 shadow-md rounded p-4" style={{ top: "125px", right: "10px" }}>
              <div className="flex items-center">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={e => setNewGroupName(e.target.value)}
                  placeholder="New Group Name"
                  className="border p-2 rounded w-full mr-2" // Add margin-right for spacing
                />
                <button className="bg-gray-200 text-sm px-4 py-2 rounded" onClick={handleAddNewGroup}>
                  Add
                </button>
              </div>
            </div>
          )}

          <div className="overflow-y-auto max-h-96">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-gray-200">
                  <th className="border px-2 py-1 text-left">Username</th>
                  <th className="border px-2 py-1 text-left">Password</th>
                  <th className="border px-2 py-1 text-left">Email</th>
                  <th className="border px-2 py-1 text-left">User Group List</th>
                  <th className="border px-2 py-1 text-left">Active</th>
                </tr>
              </thead>
              <tbody>
                {/* New Entry Row */}
                <tr>
                  <td className="border">
                    <input type="text" value={newEntry.username} onChange={e => handleNewEntryChange("username", e.target.value)} onKeyDown={handleAddEntry} placeholder="New Username" className="border p-2 w-12/13 h-10 m-2 rounded" />
                  </td>
                  <td className="border">
                    <input type="password" value={newEntry.password} onChange={e => handleNewEntryChange("password", e.target.value)} onKeyDown={handleAddEntry} placeholder="New Password" className="border p-2 w-12/13 h-10 m-2 rounded" />
                  </td>
                  <td className="border">
                    <input type="text" value={newEntry.email} onChange={e => handleNewEntryChange("email", e.target.value)} onKeyDown={handleAddEntry} placeholder="New Email" className="border p-2 w-12/13 h-10 m-2 rounded" />
                  </td>
                  <td className="border overflow-hidden text-ellipsis whitespace-nowrap">
                    <button onClick={e => toggleDropdown(e, "new")} className="bg-white text-left w-12/13 flex items-center justify-between p-2 border m-2 rounded">
                      {newEntry.groups.length > 0 ? newEntry.groups.join(", ") : "Select Groups"} <span className="arrow">&#9662;</span>
                    </button>
                  </td>
                  <td className="border flex justify-center items-center h-15 ">
                    <input type="checkbox" checked={newEntry.active} onChange={() => handleNewEntryChange("active", !newEntry.active)} className="w-5 h-5" />
                  </td>
                </tr>

                {/* Existing Users */}
                {tableData.map((row, index) => (
                  <tr key={index}>
                    <td className="border">
                      <input type="text" value={row.username} readOnly className="border p-2 w-12/13 h-10 m-2 rounded bg-gray-200" />
                    </td>
                    <td className="border">
                      <input type="password" value={row.password} onChange={e => handleInputChange(index, "password", e.target.value)} placeholder="*********" className={`border p-2 w-12/13 h-10 m-2 rounded`} />
                    </td>
                    <td className="border">
                      <input type="text" value={row.email} onChange={e => handleInputChange(index, "email", e.target.value)} className={`border p-2 w-12/13 h-10 m-2 rounded`} />
                    </td>
                    <td className="border overflow-hidden text-ellipsis whitespace-nowrap">
                      <button
                        onClick={e => { if (!row.isDisabled) { toggleDropdown(e, index)}}}
                        className={` text-left w-12/13 flex items-center justify-between p-2 border m-2 rounded ${row.isDisabled ? "bg-gray-200" : ""}`}
                        disabled={row.isDisabled} >
                        {row.groups.length > 0 ? row.groups.join(", ") : "Select Groups"} <span className="arrow">&#9662;</span>
                      </button>
                    </td>
                    <td className="border flex justify-center items-center h-15">
                      <input type="checkbox" checked={row.active} onChange={() => handleCheckboxChange(index)} className="w-5 h-5" disabled={row.isDisabled} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {dropdownVisible && (
          <div className="absolute z-10" ref={dropdownRef} style={{ top: dropdownPosition.top, left: dropdownPosition.left }}>
            <div className="bg-white border border-gray-200 shadow-md">
              {groups.map((group, index) => {
                const isChecked = dropdownRow === "new" ? newEntry.groups.includes(group) : tableData[dropdownRow].groups.includes(group)
                return (
                  <label key={index} className="dropdown-item flex items-center p-2">
                    <input type="checkbox" checked={isChecked} onChange={() => (dropdownRow === "new" ? handleGroupToggleNewEntry(group) : handleGroupToggleExisting(dropdownRow, group))} className="mr-2" />
                    {group}
                  </label>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default UserManage
