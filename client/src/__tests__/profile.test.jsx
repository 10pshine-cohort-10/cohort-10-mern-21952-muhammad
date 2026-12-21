import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../api.js';
import { mockApi, renderApp, user } from './testUtils.jsx';

jest.mock('../api.js', () => ({ ...jest.requireActual('../api.js'), api: jest.fn() }));

describe('Profile', () => {
  it('shows user details and note count', async () => {
    mockApi({ 'GET /auth/me': { user } });
    renderApp('/profile');
    expect(await screen.findByText('ann@x.io')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('logs out and returns to login', async () => {
    mockApi({ 'GET /auth/me': { user }, 'POST /auth/logout': null });
    renderApp('/profile');
    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith('/auth/logout', { method: 'POST' });
  });
});
