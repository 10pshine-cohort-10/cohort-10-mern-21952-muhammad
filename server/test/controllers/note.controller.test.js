import { expect } from 'chai';
import sinon from 'sinon';
import { noteController } from '../../src/controllers/note.controller.js';
import { noteService } from '../../src/services/note.service.js';
import { mockRes } from '../helpers.js';

const req = (extra) => ({ user: { id: 1 }, params: {}, query: {}, body: {}, ...extra });

describe('noteController', () => {
  afterEach(() => sinon.restore());

  it('list passes trimmed search term', async () => {
    const list = sinon.stub(noteService, 'list').resolves([]);
    const res = mockRes();
    await noteController.list(req({ query: { q: '  hello ' } }), res);
    expect(list.calledWith(1, 'hello')).to.equal(true);
    expect(res.json.calledWith({ notes: [] })).to.equal(true);
  });

  it('get rejects non-numeric id with 404', async () => {
    const err = await noteController.get(req({ params: { id: 'abc' } }), mockRes()).catch((e) => e);
    expect(err.status).to.equal(404);
  });

  it('create validates title', async () => {
    let err = await noteController.create(req({ body: { title: ' ' } }), mockRes()).catch((e) => e);
    expect(err.status).to.equal(400);
    err = await noteController.create(req({ body: { title: 'x'.repeat(256) } }), mockRes()).catch((e) => e);
    expect(err.message).to.include('255');
  });

  it('create returns 201 with note', async () => {
    const create = sinon.stub(noteService, 'create').resolves({ id: 1 });
    const res = mockRes();
    await noteController.create(req({ body: { title: ' T ', content: '<p>x</p>' } }), res);
    expect(create.calledWith(1, { title: 'T', content: '<p>x</p>' })).to.equal(true);
    expect(res.status.calledWith(201)).to.equal(true);
  });

  it('update and remove parse id', async () => {
    const update = sinon.stub(noteService, 'update').resolves({ id: 4 });
    const remove = sinon.stub(noteService, 'remove').resolves();
    await noteController.update(req({ params: { id: '4' }, body: { title: 'T' } }), mockRes());
    expect(update.calledWith(1, 4, { title: 'T', content: '' })).to.equal(true);
    const res = mockRes();
    await noteController.remove(req({ params: { id: '4' } }), res);
    expect(remove.calledWith(1, 4)).to.equal(true);
    expect(res.status.calledWith(204)).to.equal(true);
  });
});
