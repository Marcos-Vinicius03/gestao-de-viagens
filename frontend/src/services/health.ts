import { apiRequest } from './api';

export interface HealthResponse {
  status: 'ok' | 'error';
  details: { database: 'up' | 'down'; redis: 'up' | 'down' };
}

export function getHealth(signal?: AbortSignal) {
  return apiRequest<HealthResponse>('/health', { signal });
}
