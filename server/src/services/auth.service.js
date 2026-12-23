import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import config from '../config.js';
import logger from '../logger.js';
import { AppError, unauthorized } from '../errors.js';
import { userRepository } from '../repositories/user.repository.js';
import { noteRepository } from '../repositories/note.repository.js';

const publicUser = ({ id, name, email, created_at }) => ({ id, name, email, createdAt: created_at });

export const authService = {
  signToken(userId) {
    return jwt.sign({}, config.jwtSecret, { subject: String(userId), expiresIn: config.jwtExpiresIn });
  },

  async signup({ name, email, password }) {
    if (await userRepository.findByEmail(email)) throw new AppError(409, 'Email already registered');
    const passwordHash = await bcrypt.hash(password, 10);
    const id = await userRepository.create({ name, email, passwordHash });
    logger.info({ userId: id }, 'user.signup');
    const user = await userRepository.findById(id);
    return { user: publicUser(user), token: this.signToken(id) };
  },

  async login({ email, password }) {
    const user = await userRepository.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      logger.warn({ email }, 'user.login.failed');
      throw unauthorized('Invalid email or password');
    }
    logger.info({ userId: user.id }, 'user.login');
    return { user: publicUser(user), token: this.signToken(user.id) };
  },

  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw unauthorized('Account no longer exists');
    const noteCount = await noteRepository.count(userId);
    return { ...publicUser(user), noteCount };
  },
};
