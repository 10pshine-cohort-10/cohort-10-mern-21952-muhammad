import { expect } from 'chai';
import sinon from 'sinon';
import pool from '../../src/db.js';
import { userRepository } from '../../src/repositories/user.repository.js';

describe('userRepository', () => {
  let query;
  beforeEach(() => (query = sinon.stub(pool, 'query')));
  afterEach(() => sinon.restore());

  it('findByEmail returns first row or null', async () => {
    query.resolves([[{ id: 1, email: 'a@b.co' }]]);
    expect(await userRepository.findByEmail('a@b.co')).to.deep.equal({ id: 1, email: 'a@b.co' });
    expect(query.firstCall.args[1]).to.deep.equal(['a@b.co']);

    query.resolves([[]]);
    expect(await userRepository.findByEmail('x@y.co')).to.be.null;
  });

  it('findById does not select the password hash', async () => {
    query.resolves([[{ id: 2 }]]);
    await userRepository.findById(2);
    expect(query.firstCall.args[0]).to.not.include('password_hash');
    expect(query.firstCall.args[1]).to.deep.equal([2]);
  });

  it('create returns insertId', async () => {
    query.resolves([{ insertId: 7 }]);
    const id = await userRepository.create({ name: 'A', email: 'a@b.co', passwordHash: 'h' });
    expect(id).to.equal(7);
    expect(query.firstCall.args[1]).to.deep.equal(['A', 'a@b.co', 'h']);
  });
});
