// One Axios instance for the whole app. It adds the JWT to every request and
// logs the user out when the server says the session is no longer valid.
import axios from 'axios'

export const TOKEN_KEY = 'tsdpms_token'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// AuthContext registers a handler here so a 401 anywhere logs the user out.
let onUnauthorized = null
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLoginRequest && onUnauthorized) {
      onUnauthorized()
    }
    return Promise.reject(error)
  },
)

// Turns an Axios error into a message that can be shown to the user.
export function getErrorMessage(error) {
  if (!error.response) return 'Cannot reach the server. Please check that the API is running.'
  return error.response.data?.message || 'Something went wrong. Please try again.'
}

// The server's field errors ({ field, message }[]) as { field: message },
// so a form can show each message under its own input.
export function getFieldErrors(error) {
  const details = error.response?.data?.details
  if (!Array.isArray(details)) return {}
  return Object.fromEntries(details.filter((d) => d.field).map((d) => [d.field, d.message]))
}

export default api
