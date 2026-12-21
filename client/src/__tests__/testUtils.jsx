import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../AuthContext.jsx';
import App from '../App.jsx';
import { api, ApiError } from '../api.js';

export const user = { id: 1, name: 'Ann', email: 'ann@x.io', createdAt: '2026-01-01T00:00:00Z', noteCount: 2 };

// Route mocked API calls by "METHOD /path"; Error values reject, functions are called with the body.
export function mockApi(routes) {
  api.mockImplementation(async (path, { method = 'GET', body } = {}) => {
    const key = `${method} ${path}`;
    if (!(key in routes)) throw new Error(`Unmocked API call: ${key}`);
    const value = routes[key];
    if (value instanceof Error) throw value;
    return typeof value === 'function' ? value(body) : value;
  });
}

export const unauthenticated = new ApiError(401, 'Not authenticated');

export function renderApp(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}
