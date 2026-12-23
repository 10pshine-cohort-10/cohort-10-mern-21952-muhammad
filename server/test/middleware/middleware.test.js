import { expect } from 'chai';
import sinon from 'sinon';
import jwt from 'jsonwebtoken';
import { requireAuth } from '../../src/middleware/auth.js';
import { errorHandler, notFoundHandler } from '../../src/middleware/error.js';
import { AppError } from '../../src/errors.js';
import { mockRes } from '../helpers.js';

describe('requireAuth', () => {
  it('rejects missing cookie', () => {
    const next = sinon.spy();
    requireAuth({ cookies: {} }, {}, next);
    expect(next.firstCall.args[0].status).to.equal(401);
  });

  it('rejects invalid or expired token', () => {
    const next = sinon.spy();
    const expired = jwt.sign({}, 'test-secret', { subject: '1', expiresIn: -10 });
    requireAuth({ cookies: { token: expired } }, {}, next);
    requireAuth({ cookies: { token: jwt.sign({}, 'other', { subject: '1' }) } }, {}, next);
    expect(next.args.map((a) => a[0].status)).to.deep.equal([401, 401]);
  });

  it('sets req.user for a valid token', () => {
    const next = sinon.spy();
    const req = { cookies: { token: jwt.sign({}, 'test-secret', { subject: '42' }) } };
    requireAuth(req, {}, next);
    expect(req.user).to.deep.equal({ id: '42' });
    expect(next.calledWithExactly()).to.equal(true);
  });
});

describe('errorHandler', () => {
  const run = (err) => {
    const res = mockRes();
    const log = { warn: sinon.spy(), error: sinon.spy() };
    errorHandler(err, { log }, res, () => {});
    return { status: res.status.firstCall.args[0], body: res.json.firstCall.args[0], log };
  };

  it('maps AppError and logs 4xx as warn', () => {
    const { status, body, log } = run(new AppError(404, 'Note not found'));
    expect(status).to.equal(404);
    expect(body).to.deep.equal({ error: { message: 'Note not found' } });
    expect(log.warn.calledOnce).to.equal(true);
  });

  it('maps duplicate key and malformed JSON', () => {
    expect(run(Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' })).status).to.equal(409);
    expect(run(Object.assign(new Error('x'), { type: 'entity.parse.failed' })).status).to.equal(400);
    expect(run(Object.assign(new Error('x'), { type: 'entity.too.large' })).status).to.equal(413);
  });

  it('hides internal error details and logs at error level', () => {
    const { status, body, log } = run(new Error('ECONNREFUSED 127.0.0.1:3306'));
    expect(status).to.equal(500);
    expect(body.error.message).to.not.include('ECONNREFUSED');
    expect(log.error.calledOnce).to.equal(true);
  });

  it('notFoundHandler forwards a 404', () => {
    const next = sinon.spy();
    notFoundHandler({ method: 'GET', originalUrl: '/nope' }, {}, next);
    expect(next.firstCall.args[0].status).to.equal(404);
  });
});
