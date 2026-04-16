import axios from "./utils/axios"

// Function to fetch user info
export const fetchUserInfo = async userId => {
  try {
    const response = await axios.get(`/users/${userId}`, {
      withCredentials: true // Include cookies if needed
    })

    return response.data // Return the fetched data
  } catch (error) {
    console.error("Error fetching user info:", error)
  }
}

// Function to fetch user groups
export const fetchGroups = async userId => {
  try {
    const response = await axios.get(`/user-groups/${userId}`, {
      withCredentials: true // Include cookies if needed
    })

    return response.data // Return the fetched data
  } catch (error) {
    console.error("Error fetching user groups:", error)
  }
}
