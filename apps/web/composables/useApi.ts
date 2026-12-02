import { useAuthStore } from '~/stores/auth';

export function useApi() {
  const authStore = useAuthStore();
  const config = useRuntimeConfig();
  const apiBase = ((config.public?.apiBase as string) || 'http://localhost:4000/api/v1').replace(/\/$/, '');

  const getHeaders = () => {
    const token =
      authStore.token ||
      (authStore as any).accessToken ||
      (typeof window !== 'undefined' ? localStorage.getItem('hospital_crm_token') : null);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  };

  return {
    async get(path: string, options?: { params?: Record<string, any> }) {
      let url = `${apiBase}${path.startsWith('/') ? path : `/${path}`}`;
      if (options?.params) {
        const queryParams = new URLSearchParams();
        for (const [key, val] of Object.entries(options.params)) {
          if (val !== undefined && val !== null && val !== '') {
            queryParams.append(key, String(val));
          }
        }
        const qs = queryParams.toString();
        if (qs) {
          url += (url.includes('?') ? '&' : '?') + qs;
        }
      }

      const res = await fetch(url, {
        headers: getHeaders(),
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error(`API error ${res.status}: ${res.statusText}`);
      }
      return res.json();
    },

    async post(path: string, body?: any) {
      const url = `${apiBase}${path.startsWith('/') ? path : `/${path}`}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error?.message || `API error ${res.status}: ${res.statusText}`);
      }
      return res.json();
    },

    async patch(path: string, body?: any) {
      const url = `${apiBase}${path.startsWith('/') ? path : `/${path}`}`;
      const res = await fetch(url, {
        method: 'PATCH',
        headers: getHeaders(),
        credentials: 'include',
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error?.message || `API error ${res.status}: ${res.statusText}`);
      }
      return res.json();
    },

    async delete(path: string) {
      const url = `${apiBase}${path.startsWith('/') ? path : `/${path}`}`;
      const res = await fetch(url, {
        method: 'DELETE',
        headers: getHeaders(),
        credentials: 'include',
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error?.message || `API error ${res.status}: ${res.statusText}`);
      }
      return res.json();
    },
  };
}

