import axios from "axios"
import { useNavigate } from "react-router-dom"

// Create axios instance
const api = axios.create({
  baseURL: "http://localhost:5000", // your backend base URL
  withCredentials: true, // important for cookies
})

// Axios interceptor for responses
api.interceptors.response.use(
  response => response, // pass through if OK
  error => {
    if (error.response) {
      const { status } = error.response
      if (status === 408) {
        // Redirect to home if inactive or unauthorized
        window.location.href = "/home"
      }
      else if (status === 407) {
        // Redirect to home if inactive or unauthorized
        window.location.href = "/login"
      }
    }
    return Promise.reject(error)
  }
)

export default api
