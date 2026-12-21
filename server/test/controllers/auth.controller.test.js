import { expect } from 'chai';
import sinon from 'sinon';
import { authController } from '../../src/controllers/auth.controller.js';
import { authService } from '../../src/services/auth.service.js';
import { mockRes } from '../helpers.js';

const user = { id: 1, name: 'Ann', email: 'ann@x.io' };

describe('authController', () => {
  afterEach(() => sinon.restore());

  it('signup validates input', async () => {
    const cases = [
      [{ name: 'A', email: 'bad', password: 'secret123' }, 'valid email'],
      [{ name: '  ', email: 'a@b.co', password: 'secret123' }, 'Name is required'],
      [{ name: 'A', email: 'a@b.co', password: 'short' }, '8-128'],
    ];
    for (const [body, msg] of cases) {
      const err = await authController.signup({ body }, mockRes()).catch((e) => e);
      expect(err.status).to.equal(400);
      expect(err.message).to.include(msg);
    }
  });

  it('signup normalizes email, sets httpOnly cookie, returns 201', async () => {
    const signup = sinon.stub(authService, 'signup').resolves({ user, token: 'tok' });
    const res = mockRes();
    await authController.signup({ body: { name: ' Ann ', email: ' ANN@X.io ', password: 'secret123' } }, res);
    expect(signup.firstCall.args[0]).to.deep.equal({ name: 'Ann', email: 'ann@x.io', password: 'secret123' });
    const [name, value, opts] = res.cookie.firstCall.args;
    expect([name, value, opts.httpOnly]).to.deep.equal(['token', 'tok', true]);
    expect(res.status.calledWith(201)).to.equal(true);
    expect(res.json.calledWith({ user })).to.equal(true);
  });

  it('login requires password and sets cookie', async () => {
    const err = await authController.login({ body: { email: 'a@b.co' } }, mockRes()).catch((e) => e);
    expect(err.status).to.equal(400);

    sinon.stub(authService, 'login').resolves({ user, token: 'tok' });
    const res = mockRes();
    await authController.login({ body: { email: 'a@b.co', password: 'x' } }, res);
    expect(res.cookie.calledWith('token', 'tok')).to.equal(true);
  });

  it('logout clears cookie with 204', () => {
    const res = mockRes();
    authController.logout({}, res);
    expect(res.clearCookie.calledWith('token')).to.equal(true);
    expect(res.status.calledWith(204)).to.equal(true);
  });

  it('me returns the profile of req.user', async () => {
    sinon.stub(authService, 'getProfile').withArgs('1').resolves(user);
    const res = mockRes();
    await authController.me({ user: { id: '1' } }, res);
    expect(res.json.calledWith({ user })).to.equal(true);
  });
});
