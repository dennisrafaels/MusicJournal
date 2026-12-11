export async function apiRequest(path, { body, headers, ...options } = {}) {
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');

  let payload;
  if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
    payload = JSON.stringify(body);
  }

  const response = await fetch(`/api/${path.replace(/^\/+/, '')}`, {
    ...options,
    headers: requestHeaders,
    body: payload,
  });

  if (!response.ok) {
    const details = await response.json().catch(() => null);
    const error = new Error(details?.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204 || response.status === 205) {
    return null;
  }

  return response.json();
}
