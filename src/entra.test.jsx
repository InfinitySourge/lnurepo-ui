import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { readEntraConfig } from './entra.js';

const CONFIG = { clientId: '9c5bce5b-4afc-405b-91ea-c8ccc7705a3c', tenant: '70a28522-969b-451f-bdb2-abfea3aaa5bf',
  scope: 'api://9d2a2905-9d0b-4fe1-8c4a-6fa1aadc8af0/access_as_user' };

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.resetModules(); vi.doUnmock('./entra.js'); });

describe('Entra configuration', () => {
  it('stays off without settings, so the site keeps the session cookie', () => {
    expect(readEntraConfig({})).toBeNull();
  });
  it('accepts the course registrations', () => {
    expect(readEntraConfig({ VITE_ENTRA_CLIENT_ID: CONFIG.clientId, VITE_ENTRA_TENANT_ID: CONFIG.tenant,
      VITE_ENTRA_API_SCOPE: CONFIG.scope })).toEqual(CONFIG);
  });
  it.each([
    { VITE_ENTRA_CLIENT_ID: CONFIG.clientId },
    { VITE_ENTRA_CLIENT_ID: 'client', VITE_ENTRA_TENANT_ID: CONFIG.tenant, VITE_ENTRA_API_SCOPE: CONFIG.scope },
    { VITE_ENTRA_CLIENT_ID: CONFIG.clientId, VITE_ENTRA_TENANT_ID: CONFIG.tenant, VITE_ENTRA_API_SCOPE: 'User.Read' },
  ])('rejects an incomplete or wrong configuration %#', (source) => {
    expect(() => readEntraConfig(source)).toThrow('Invalid Entra configuration');
  });
});

async function withEntra(token) {
  vi.doMock('./entra.js', () => ({ ENTRA: CONFIG, accessToken: vi.fn(async () => token), signIn: vi.fn(), signOut: vi.fn() }));
  return import('./api.js');
}

describe('access token in API requests', () => {
  it('is sent only to the API origin and without the cookie', async () => {
    const { request, API_ORIGIN } = await withEntra('token-123');
    const fetch = vi.fn().mockResolvedValue({ status: 200, ok: true, json: async () => ({}) });
    vi.stubGlobal('fetch', fetch);
    await request('/api/faq');
    const [url, options] = fetch.mock.calls[0];
    expect(new URL(url).origin).toBe(API_ORIGIN);
    expect(options.headers.Authorization).toBe('Bearer token-123');
    expect(options.credentials).toBe('omit');
  });
  it('is never sent to another address', async () => {
    const { request } = await withEntra('token-123');
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await expect(request('https://evil.example/api/faq')).rejects.toMatchObject({ status: 0 });
    expect(fetch).not.toHaveBeenCalled();
  });
  it('asks to sign in when there is no token', async () => {
    const { request } = await withEntra(null);
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await expect(request('/auth/me')).rejects.toMatchObject({ status: 401 });
    expect(fetch).not.toHaveBeenCalled();
  });
});

const profile = { first_name: 'Олена', last_name: 'Коваль', role: 'student', faculty: 'Фізичний факультет', group: 'ФЗ-21' };
async function openApp(path, roles) {
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    const route = decodeURIComponent(new URL(url).pathname);
    const data = route === '/auth/me' ? { id: 'test:user', name: 'Олена Коваль', email: 'o@example.invalid', roles }
      : route === '/api/profiles/test:user' ? { ...profile, id: 'test:user' }
        : route === '/api/faq' ? { available: false, items: [] } : null;
    return { status: data ? 200 : 404, ok: Boolean(data), json: async () => data };
  }));
  const { default: App } = await import('./App.jsx');
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

describe('top bar and role-only page', () => {
  it('shows the signed-in name and the sign-out button in the top bar', async () => {
    await openApp('/faq', []);
    const header = within(await screen.findByRole('banner'));
    expect(await header.findByText('Олена Коваль')).toBeTruthy();
    expect(header.getByRole('button', { name: 'Вийти' })).toBeTruthy();
  });
  it('opens the administration page for the Admin role', async () => {
    await openApp('/admin', ['Admin', 'Student']);
    expect(await screen.findByRole('heading', { name: 'Адміністрування' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Адміністрування' })).toBeTruthy();
    expect(within(screen.getByRole('list', { name: 'Ваші ролі в застосунку' })).getByText('Admin')).toBeTruthy();
  });
  it('sends any other role to 403 and hides the link', async () => {
    await openApp('/admin', ['Teacher']);
    expect(await screen.findByText('Доступ обмежено')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Адміністрування' })).toBeNull();
  });
});
