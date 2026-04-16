export const validateNewPassword = newPassword => {
  const lengthValid = newPassword.length >= 8 && newPassword.length <= 10
  const hasLetters = /[a-zA-Z]/.test(newPassword)
  const hasNumbers = /\d/.test(newPassword)
  const hasSpecialChars = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword)

  if (!lengthValid ) {
    return ["Password must be between 8 and 10 characters." ]
  }else if (!hasLetters || !hasNumbers || !hasSpecialChars)
    return ["Password must contain letters, numbers, and special characters."]

  return []
}
