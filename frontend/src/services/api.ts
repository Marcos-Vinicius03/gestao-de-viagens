/** Cliente HTTP central: toda chamada ao backend passa por aqui. */

const API_URL: string = import.meta.env.VITE_API_URL;
if (!API_URL) {
  throw new Error('VITE_API_URL não definida. Copie frontend/.env.example para frontend/.env.');
}

export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, body: unknown) {
    super(`Erro ${status} na requisição à API`);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  const isJson = response.headers.get('Content-Type')?.includes('application/json');
  const body: unknown = isJson ? await response.json() : undefined;

  if (!response.ok) throw new ApiError(response.status, body);
  return body as T;
}
