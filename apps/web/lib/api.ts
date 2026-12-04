'use client';
export type ApiError = { error?: { code?: string } };
export type Server = { id: string; name: string; country_code: string; region: string; endpoint: string; public_key: string; vpn_subnet: string; protocol: 'WIREGUARD'; enabled: number; last_health_check: string | null; created_at: string; management_host?: string | null; ssh_port?: number | null; management_user?: string | null; host_key_fingerprint?: string | null; wireguard_interface?: string | null };
export type Device = { id: string; name: string; platform: 'IOS' | 'MACOS' | 'OTHER'; public_key: string; assigned_ip: string; server_id: string; status: 'PENDING' | 'ACTIVE' | 'REVOCATION_PENDING' | 'REVOKED' | 'FAILED'; created_at: string; revoked_at: string | null };
export type AuditEvent = { id: string; action: string; target_type: string; target_id: string; metadata: string; created_at: string };
let csrfToken = '';
export const setCsrf = (value: string) => { csrfToken = value; };
export const api = async <T>(path: string, options: RequestInit = {}) => {
  const headers = new Headers(options.headers); if (options.method && !['GET', 'HEAD'].includes(options.method)) headers.set('x-csrf-token', csrfToken); if (options.body) headers.set('content-type', 'application/json');
  const response = await fetch(`/api/v1/${path}`, { ...options, headers, credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(8_000) });
  const body = await response.json().catch(() => ({})) as T & ApiError;
  if (!response.ok) throw Object.assign(new Error(body.error?.code ?? 'REQUEST_FAILED'), { status: response.status, code: body.error?.code });
  return body;
};
