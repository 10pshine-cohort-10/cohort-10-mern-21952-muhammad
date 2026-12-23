import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api, ApiError } from '../api.js';
import { mockApi, renderApp, unauthenticated, user } from './testUtils.jsx';

jest.mock('../api.js', () => ({ ...jest.requireActual('../api.js'), api: jest.fn() }));

describe('authentication screens', () => {
  it('redirects protected routes to login when not authenticated', async () => {
    mockApi({ 'GET /auth/me': unauthenticated });
    renderApp('/profile');
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('logs in and lands on the dashboard', async () => {
    mockApi({ 'GET /auth/me': unauthenticated, 'POST /auth/login': { user }, 'GET /notes': { notes: [] } });
    renderApp('/login');
    await userEvent.type(await screen.findByLabelText('Email'), 'ann@x.io');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText(/No notes yet/)).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith('/auth/login', { method: 'POST', body: { email: 'ann@x.io', password: 'secret123' } });
  });

  it('shows the server error on failed login', async () => {
    mockApi({ 'GET /auth/me': unauthenticated, 'POST /auth/login': new ApiError(401, 'Invalid email or password') });
    renderApp('/login');
    await userEvent.type(await screen.findByLabelText('Email'), 'ann@x.io');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('signs up with name, email and password', async () => {
    mockApi({ 'GET /auth/me': unauthenticated, 'POST /auth/signup': { user }, 'GET /notes': { notes: [] } });
    renderApp('/signup');
    await userEvent.type(await screen.findByLabelText('Name'), 'Ann');
    await userEvent.type(screen.getByLabelText('Email'), 'ann@x.io');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/auth/signup', {
        method: 'POST',
        body: { name: 'Ann', email: 'ann@x.io', password: 'secret123' },
      }),
    );
    expect(await screen.findByRole('link', { name: 'Ann' })).toBeInTheDocument();
  });

  it('redirects logged-in users away from login', async () => {
    mockApi({ 'GET /auth/me': { user }, 'GET /notes': { notes: [] } });
    renderApp('/login');
    expect(await screen.findByRole('link', { name: '+ New note' })).toBeInTheDocument();
  });
});
