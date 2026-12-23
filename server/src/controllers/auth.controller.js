import config from '../config.js';
import { badRequest } from '../errors.js';
import { authService } from '../services/auth.service.js';

const EMAIL_RE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const COOKIE = { httpOnly: true, sameSite: 'lax', secure: config.env === 'production' };
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const str = (v) => (typeof v === 'string' ? v.trim() : '');

function readCredentials(body = {}) {
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!EMAIL_RE.test(email) || email.length > 255) throw badRequest('A valid email is required');
  return { email, password };
}

export const authController = {
  async signup(req, res) {
    const { email, password } = readCredentials(req.body);
    const name = str(req.body.name);
    if (!name || name.length > 100) throw badRequest('Name is required (max 100 characters)');
    if (password.length < 8 || password.length > 128) throw badRequest('Password must be 8-128 characters');
    const { user, token } = await authService.signup({ name, email, password });
    res.cookie('token', token, { ...COOKIE, maxAge: SESSION_MS }).status(201).json({ user });
  },

  async login(req, res) {
    const { email, password } = readCredentials(req.body);
    if (!password) throw badRequest('Password is required');
    const { user, token } = await authService.login({ email, password });
    res.cookie('token', token, { ...COOKIE, maxAge: SESSION_MS }).json({ user });
  },

  logout(req, res) {
    req.log?.info({ userId: req.user?.id }, 'user.logout');
    res.clearCookie('token', COOKIE).status(204).end();
  },

  async me(req, res) {
    res.json({ user: await authService.getProfile(req.user.id) });
  },
};
