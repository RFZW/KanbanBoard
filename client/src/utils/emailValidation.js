export const validateEmail = mail => {
  // Basic email regex pattern
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  if (!emailPattern.test(mail)) {
    return ["Invalid Email: Please enter a valid email address."]
  }

  return []
}
