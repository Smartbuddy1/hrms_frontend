const base = (import.meta.env.VITE_HRMS_API_URL || '/api').replace(/\/$/, '');

const serverUnavailable = 'Cannot reach the HRMS server. Check that the backend is running and try again.';

export async function api(path, { method = 'GET', body, blob = false, signal } = {}) {
  const json = body !== undefined && !(body instanceof FormData);
  let response;
  try {
    response = await fetch(base + path, {
      method,
      credentials: 'include',
      body: json ? JSON.stringify(body) : body,
      headers: json ? { 'Content-Type': 'application/json' } : undefined,
      signal,
    });
  } catch (error) {
    if (signal?.aborted || !(error instanceof TypeError)) throw error;
    throw new Error(serverUnavailable, { cause: error });
  }
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event('hrms:session-expired'));
    const data = await response.json().catch(() => ({}));
    const fallback = response.status >= 500 ? serverUnavailable : 'The request could not be completed.';
    throw Object.assign(new Error(data?.message || fallback), { status: response.status });
  }
  if (response.status === 204) return null;
  return blob ? response.blob() : response.json();
}

export function upload(path, file, method = 'POST') {
  const body = new FormData();
  body.set('file', file);
  return api(path, { method, body });
}
