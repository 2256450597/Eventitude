// Form validation utilities
class Validators {
  // Required field validation
  static required(value, fieldName = 'This field') {
    if (!value || value.toString().trim() === '') {
      return `${fieldName} is required`
    }
    return null
  }

  // Email format validation
  static email(value) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (value && !emailRegex.test(value)) {
      return 'Please enter a valid email address'
    }
    return null
  }

  // Password strength validation
  static password(value) {
    if (!value) return null
    
    const minLength = 8
    const maxLength = 30
    const hasNumber = /\d/
    const hasUpperCase = /[A-Z]/
    const hasLowerCase = /[a-z]/
    const hasSpecialChar = /[@$!%*?&]/
    
    const errors = []
    
    if (value.length < minLength) {
      errors.push(`at least ${minLength} characters`)
    }
    
    if (value.length > maxLength) {
      errors.push(`no more than ${maxLength} characters`)
    }
    
    if (!hasNumber.test(value)) {
      errors.push('at least one number')
    }
    
    if (!hasUpperCase.test(value)) {
      errors.push('at least one uppercase letter')
    }
    
    if (!hasLowerCase.test(value)) {
      errors.push('at least one lowercase letter')
    }
    
    if (!hasSpecialChar.test(value)) {
      errors.push('at least one special character (@$!%*?&)')
    }
    
    if (errors.length > 0) {
      return `Password must contain: ${errors.join(', ')}`
    }
    
    return null
  }

  // Minimum length validation
  static minLength(value, min) {
    if (value && value.length < min) {
      return `Must be at least ${min} characters long`
    }
    return null
  }

  // Maximum length validation
  static maxLength(value, max) {
    if (value && value.length > max) {
      return `Must be no more than ${max} characters long`
    }
    return null
  }

  // Number range validation
  static numberRange(value, min, max) {
    const num = Number(value)
    if (isNaN(num)) {
      return 'Must be a valid number'
    }
    if (num < min || num > max) {
      return `Must be between ${min} and ${max}`
    }
    return null
  }

  // Date validation (future date)
  static futureDate(value) {
    if (!value) return null
    
    const date = new Date(value)
    const now = new Date()
    
    if (date <= now) {
      return 'Must be a future date'
    }
    return null
  }

  // Combined validation
  static validate(value, rules) {
    for (const rule of rules) {
      const error = rule(value)
      if (error) {
        return error
      }
    }
    return null
  }
  
  // Confirm password validation
  static confirmPassword(value, password) {
    if (!value) {
      return 'Confirm Password is required'
    }
    if (value !== password) {
      return 'Passwords do not match'
    }
    return null
  }
}

// Predefined validation rule sets
export const validationRules = {
  firstName: (value) => Validators.validate(value, [
    (v) => Validators.required(v, 'First name'),
    (v) => Validators.minLength(v, 2),
    (v) => Validators.maxLength(v, 50)
  ]),
  
  lastName: (value) => Validators.validate(value, [
    (v) => Validators.required(v, 'Last name'),
    (v) => Validators.minLength(v, 2),
    (v) => Validators.maxLength(v, 50)
  ]),
  
  email: (value) => Validators.validate(value, [
    (v) => Validators.required(v, 'Email'),
    (v) => Validators.email(v)
  ]),
  
  password: (value) => Validators.validate(value, [
    (v) => Validators.required(v, 'Password'),
    (v) => Validators.password(v)
  ]),
  
  // Note: This function will get the password value through closure when used
  confirmPassword: (password) => (value) => Validators.confirmPassword(value, password),
  
  eventName: (value) => Validators.validate(value, [
    (v) => Validators.required(v, 'Event name'),
    (v) => Validators.minLength(v, 3),
    (v) => Validators.maxLength(v, 100)
  ]),
  
  eventDescription: (value) => Validators.validate(value, [
    (v) => Validators.required(v, 'Description'),
    (v) => Validators.minLength(v, 10),
    (v) => Validators.maxLength(v, 1000)
  ]),
  
  location: (value) => Validators.validate(value, [
    (v) => Validators.required(v, 'Location'),
    (v) => Validators.minLength(v, 3),
    (v) => Validators.maxLength(v, 200)
  ]),
  
  maxAttendees: (value) => Validators.validate(value, [
    (v) => Validators.required(v, 'Maximum attendees'),
    (v) => Validators.numberRange(v, 1, 1000)
  ]),
  
  futureDate: (value) => Validators.validate(value, [
    (v) => Validators.required(v, 'Date'),
    (v) => Validators.futureDate(v)
  ])
}

export default Validators