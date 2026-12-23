import { expect } from 'chai';
import sinon from 'sinon';
import pool from '../../src/db.js';
import { noteRepository } from '../../src/repositories/note.repository.js';

describe('noteRepository', () => {
  let query;
  beforeEach(() => (query = sinon.stub(pool, 'query')));
  afterEach(() => sinon.restore());

  it('list scopes by user', async () => {
    query.resolves([[{ id: 1 }]]);
    expect(await noteRepository.list(5)).to.deep.equal([{ id: 1 }]);
    const [sql, params] = query.firstCall.args;
    expect(sql).to.include('WHERE user_id = ?');
    expect(params).to.deep.equal([5]);
  });

  it('findById scopes by user and returns null when missing', async () => {
    query.resolves([[]]);
    expect(await noteRepository.findById(5, 9)).to.be.null;
    expect(query.firstCall.args[0]).to.include('user_id = ?');
    expect(query.firstCall.args[1]).to.deep.equal([9, 5]);
  });

  it('create returns insertId', async () => {
    query.resolves([{ insertId: 3 }]);
    expect(await noteRepository.create(5, { title: 't', content: 'c' })).to.equal(3);
    expect(query.firstCall.args[1]).to.deep.equal([5, 't', 'c']);
  });

  it('update and remove report whether a row was affected', async () => {
    query.resolves([{ affectedRows: 1 }]);
    expect(await noteRepository.update(5, 9, { title: 't', content: 'c' })).to.equal(true);
    expect(query.firstCall.args[1]).to.deep.equal(['t', 'c', 9, 5]);

    query.resolves([{ affectedRows: 0 }]);
    expect(await noteRepository.remove(5, 9)).to.equal(false);
    expect(query.secondCall.args[1]).to.deep.equal([9, 5]);
  });

  it('bulkCreate inserts all rows in one statement', async () => {
    query.resolves([{ affectedRows: 2 }]);
    const n = await noteRepository.bulkCreate(5, [
      { title: 'a', content: '1' },
      { title: 'b', content: '2' },
    ]);
    expect(n).to.equal(2);
    expect(query.calledOnce).to.equal(true);
    expect(query.firstCall.args[1]).to.deep.equal([
      [
        [5, 'a', '1'],
        [5, 'b', '2'],
      ],
    ]);
  });

  it('count returns a number', async () => {
    query.resolves([[{ total: '4' }]]);
    expect(await noteRepository.count(5)).to.equal(4);
  });
});
