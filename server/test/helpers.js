import sinon from 'sinon';

export function mockRes() {
  const res = {};
  for (const m of ['status', 'json', 'cookie', 'clearCookie', 'end']) {
    res[m] = sinon.stub().returns(res);
  }
  return res;
}
