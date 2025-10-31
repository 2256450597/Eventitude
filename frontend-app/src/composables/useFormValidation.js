import { ref, reactive } from 'vue'
import { validationRules } from '../utils/validators'

export function useFormValidation(formSchema) {
  const errors = reactive({})
  const touched = reactive({})
  const isValid = ref(false)

  // 初始化错误和触摸状态
  Object.keys(formSchema).forEach(field => {
    errors[field] = ''
    touched[field] = false
  })

  // 验证单个字段
  const validateField = (fieldName, value) => {
    const rule = formSchema[fieldName]
    if (rule) {
      errors[fieldName] = rule(value) || ''
    }
    
    // 更新整体验证状态
    updateValidationStatus()
  }

  // 验证整个表单
  const validateForm = (formData) => {
    let hasErrors = false
    
    Object.keys(formSchema).forEach(field => {
      const rule = formSchema[field]
      if (rule) {
        const error = rule(formData[field])
        errors[field] = error || ''
        if (error) {
          hasErrors = true
        }
      }
    })
    
    updateValidationStatus()
    return !hasErrors
  }

  // 标记字段为已触摸
  const markFieldAsTouched = (fieldName) => {
    touched[fieldName] = true
  }

  // 重置表单验证状态
  const resetValidation = () => {
    Object.keys(formSchema).forEach(field => {
      errors[field] = ''
      touched[field] = false
    })
    isValid.value = false
  }

  // 更新整体验证状态
  const updateValidationStatus = () => {
    isValid.value = Object.values(errors).every(error => !error)
  }

  // 获取字段的错误状态
  const getFieldError = (fieldName) => {
    return {
      hasError: !!errors[fieldName],
      message: errors[fieldName],
      showError: touched[fieldName] && !!errors[fieldName]
    }
  }

  return {
    errors,
    touched,
    isValid,
    validateField,
    validateForm,
    markFieldAsTouched,
    resetValidation,
    getFieldError
  }
}

// 预定义的表单验证模式
export const formValidationSchemas = {
  login: {
    email: validationRules.email,
    password: validationRules.password
  },
  
  register: {
    first_name: validationRules.firstName,
    last_name: validationRules.lastName,
    email: validationRules.email,
    password: validationRules.password
  },
  
  event: {
    name: validationRules.eventName,
    description: validationRules.eventDescription,
    location: validationRules.location,
    start: validationRules.futureDate,
    close_registration_time: validationRules.futureDate,
    max_attendees: validationRules.maxAttendees
  }
}