import { env } from '../env'

export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

/** Turns any ASP.NET error body (plain string, string[], ProblemDetails, { message }) into one readable message. */
export async function readErrorMessage(response: Response): Promise<string> {
  const fallback = `Request failed (${response.status})`
  let text = ''
  try { text = await response.text() } catch { return fallback }
  if (!text.trim()) return fallback

  let body: unknown
  try { body = JSON.parse(text) } catch { return text.trim() }

  const fromValue = (v: unknown): string[] => {
    if (typeof v === 'string') return [v]
    if (Array.isArray(v)) return v.flatMap(fromValue)
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>
      if (o.errors && typeof o.errors === 'object') {
        const nested = fromValue(Array.isArray(o.errors) ? o.errors : Object.values(o.errors))
        if (nested.length) return nested
      }
      if (typeof o.message === 'string') return [o.message]
      if (typeof o.description === 'string') return [o.description]
      if (typeof o.detail === 'string') return [o.detail]
      if (typeof o.title === 'string') return [o.title]
    }
    return []
  }

  const messages = [...new Set(fromValue(body))]
  return messages.length ? messages.join(' ') : fallback
}

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 30_000)

  let response: Response
  try {
    response = await fetch(`${env.apiUrl}${path}`, {
      ...rest,
      signal: controller.signal,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } finally {
    clearTimeout(timeout)
  }

  if (response.status === 401) {
    window.location.replace('/login')
    throw new HttpError(401, 'Unauthorized')
  }
  if (response.status === 429) throw new HttpError(429, 'Too many requests, try again shortly.')

  if (!response.ok) {
    const message = await readErrorMessage(response)
    throw new HttpError(
      response.status,
      response.status === 403 && message.startsWith('Request failed') ? "You don't have permission to do that." : message,
    )
  }

  if (response.status === 204) return undefined as T

  return response.json() as Promise<T>
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'GET' }),

  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'POST', body }),

  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PUT', body }),

  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PATCH', body }),

  delete: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'DELETE' }),
}
