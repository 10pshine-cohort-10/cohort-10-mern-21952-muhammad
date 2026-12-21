import { expect } from 'chai';
import sinon from 'sinon';
import { noteController, MAX_IMPORT } from '../../src/controllers/note.controller.js';
import { noteService } from '../../src/services/note.service.js';
import { mockRes } from '../helpers.js';

const req = (extra) => ({ user: { id: 1 }, params: {}, query: {}, body: {}, ...extra });

describe('noteController', () => {
  afterEach(() => sinon.restore());

  it('list returns the user notes', async () => {
    const list = sinon.stub(noteService, 'list').resolves([]);
    const res = mockRes();
    await noteController.list(req(), res);
    expect(list.calledWith(1)).to.equal(true);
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

  it('exportAll sends a JSON attachment', async () => {
    sinon.stub(noteService, 'exportAll').resolves([{ title: 'T' }]);
    const res = mockRes();
    await noteController.exportAll(req(), res);
    expect(res.attachment.calledWith('notes-export.json')).to.equal(true);
    expect(res.json.firstCall.args[0].notes).to.deep.equal([{ title: 'T' }]);
  });

  it('importMany accepts array or {notes} and validates each note', async () => {
    const imp = sinon.stub(noteService, 'importMany').resolves(1);
    const res = mockRes();
    await noteController.importMany(req({ body: { notes: [{ title: 'a', content: 'b' }] } }), res);
    expect(imp.calledWith(1, [{ title: 'a', content: 'b' }])).to.equal(true);

    let err = await noteController.importMany(req({ body: 'nope' }), mockRes()).catch((e) => e);
    expect(err.status).to.equal(400);
    err = await noteController.importMany(req({ body: [{ title: 'ok' }, { title: '' }] }), mockRes()).catch((e) => e);
    expect(err.message).to.equal('Note #2: Title is required');
    const tooMany = Array.from({ length: MAX_IMPORT + 1 }, () => ({ title: 'x' }));
    err = await noteController.importMany(req({ body: tooMany }), mockRes()).catch((e) => e);
    expect(err.status).to.equal(400);
  });
});
