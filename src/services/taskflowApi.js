const API_BASE_URL =
  import.meta.env.VITE_TASKFLOW_API_URL || 'http://localhost:8787'

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(data?.message || data?.error || 'Помилка API')
    error.status = response.status
    error.details = data
    throw error
  }

  return data
}

export function getHealth() {
  return apiRequest('/api/health')
}

export function getTasks({ status = '', search = '' } = {}) {
  const params = new URLSearchParams()

  if (status) params.set('status', status)
  if (search) params.set('q', search)

  const query = params.toString()

  return apiRequest(`/api/tasks${query ? `?${query}` : ''}`)
}

export function getTask(id) {
  return apiRequest(`/api/tasks/${encodeURIComponent(id)}`)
}

export function validateTask(task) {
  return apiRequest('/api/tasks/validate', {
    method: 'POST',
    body: JSON.stringify(task),
  })
}