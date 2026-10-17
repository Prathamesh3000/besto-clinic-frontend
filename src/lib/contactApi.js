/**
 * Contact Form API client — public, no auth needed.
 */

const API_BASE = import.meta.env.VITE_API_URL || 'https://bestoclinic.com/api/v1';

async function publicRequest(path, options = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers,
        },
        ...options,
        body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const data = await res.json().catch(() => ({ message: 'Invalid response' }));
    if (!res.ok) {
        const err = new Error(data.message || 'Request failed');
        if (data.errors) err.errors = data.errors;
        throw err;
    }
    return data;
}

// ─── Contact Form (no auth) ─────────────────────────────
export const sendContactMessage = (data) =>
    publicRequest('/contact', { method: 'POST', body: data });