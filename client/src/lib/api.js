const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, code = '', isNetwork = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.isNetwork = isNetwork;
  }
}

export function isOfflineFallbackError(err) {
  if (!err) return false;
  if (err.isNetwork) return true;
  if (err.status === 0 || err.status >= 500) return true;
  if (err.code === 'DB_UNCONFIGURED') return true;
  return false;
}

export async function apiRequest(path, options = {}) {
  const url = `${API_BASE}/api${path.startsWith('/') ? path : `/${path}`}`;
  const headers = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {})
  };

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
      body:
        options.body !== undefined && typeof options.body !== 'string'
          ? JSON.stringify(options.body)
          : options.body
    });
  } catch (err) {
    throw new ApiError(
      err?.message || 'Unable to reach server. Running in offline mode.',
      { status: 0, code: 'NETWORK_ERROR', isNetwork: true }
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error || `Request failed (${response.status})`,
      {
        status: response.status,
        code: data?.code || '',
        isNetwork: response.status >= 500
      }
    );
  }

  return data;
}
