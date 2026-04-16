import { useState, useEffect } from "react"

const useFetchUserId = () => {
  const [userId, setUserId] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchUserId = async () => {
      try {
        const response = await fetch("/api/user", {
          method: "GET",
          credentials: "include"
        })

        if (!response.ok) {
          throw new Error("Failed to fetch user ID")
        }

        const data = await response.json()
        if (data.success) {
          setUserId(data.userId)
        } else {
          setError(data.message)
        }
      } catch (err) {
        setError(err.message)
      }
    }

    fetchUserId()
  }, [])

  return { userId, error }
}

export default useFetchUserId
