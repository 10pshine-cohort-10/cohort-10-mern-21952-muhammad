import { expect } from 'chai';
import sinon from 'sinon';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authService } from '../../src/services/auth.service.js';
import { userRepository } from '../../src/repositories/user.repository.js';
import { noteRepository } from '../../src/repositories/note.repository.js';

const row = { id: 1, name: 'Ann', email: 'ann@x.io', created_at: new Date('2026-01-01') };

describe('authService', () => {
  afterEach(() => sinon.restore());

  it('signup hashes password, creates user and returns token', async () => {
    sinon.stub(userRepository, 'findByEmail').resolves(null);
    const create = sinon.stub(userRepository, 'create').resolves(1);
    sinon.stub(userRepository, 'findById').resolves(row);

    const { user, token } = await authService.signup({ name: 'Ann', email: 'ann@x.io', password: 'secret123' });

    const { passwordHash } = create.firstCall.args[0];
    expect(passwordHash).to.not.equal('secret123');
    expect(await bcrypt.compare('secret123', passwordHash)).to.equal(true);
    expect(user).to.deep.equal({ id: 1, name: 'Ann', email: 'ann@x.io', createdAt: row.created_at });
    expect(jwt.verify(token, 'test-secret').sub).to.equal('1');
  });

  it('signup rejects duplicate email with 409', async () => {
    sinon.stub(userRepository, 'findByEmail').resolves(row);
    const err = await authService.signup({ name: 'A', email: 'ann@x.io', password: 'x' }).catch((e) => e);
    expect(err.status).to.equal(409);
  });

  it('login succeeds with correct password and never returns the hash', async () => {
    const password_hash = await bcrypt.hash('secret123', 4);
    sinon.stub(userRepository, 'findByEmail').resolves({ ...row, password_hash });
    const { user, token } = await authService.login({ email: 'ann@x.io', password: 'secret123' });
    expect(user).to.not.have.property('password_hash');
    expect(token).to.be.a('string');
  });

  it('login fails with 401 for wrong password or unknown email', async () => {
    const password_hash = await bcrypt.hash('secret123', 4);
    const find = sinon.stub(userRepository, 'findByEmail').resolves({ ...row, password_hash });
    let err = await authService.login({ email: 'ann@x.io', password: 'nope' }).catch((e) => e);
    expect(err.status).to.equal(401);

    find.resolves(null);
    err = await authService.login({ email: 'who@x.io', password: 'nope' }).catch((e) => e);
    expect(err.status).to.equal(401);
    expect(err.message).to.equal('Invalid email or password');
  });

  it('getProfile includes note count, 401 if user is gone', async () => {
    const find = sinon.stub(userRepository, 'findById').resolves(row);
    sinon.stub(noteRepository, 'count').resolves(3);
    expect(await authService.getProfile(1)).to.include({ name: 'Ann', noteCount: 3 });

    find.resolves(null);
    const err = await authService.getProfile(1).catch((e) => e);
    expect(err.status).to.equal(401);
  });
});
