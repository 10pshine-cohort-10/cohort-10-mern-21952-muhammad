import { expect } from 'chai';
import sinon from 'sinon';
import { noteService, sanitize } from '../../src/services/note.service.js';
import { noteRepository } from '../../src/repositories/note.repository.js';

const row = { id: 9, title: 'T', content: '<p>c</p>', created_at: 'c', updated_at: 'u' };
const dto = { id: 9, title: 'T', content: '<p>c</p>', createdAt: 'c', updatedAt: 'u' };

describe('noteService', () => {
  afterEach(() => sinon.restore());

  it('sanitize keeps Quill formatting and strips scripts/handlers', () => {
    const html = '<p class="ql-align-center"><strong>hi</strong><img src=x onerror=alert(1)></p><script>bad()</script>'
      + '<ol><li data-list="bullet">x</li></ol><a href="javascript:alert(1)">l</a>';
    const out = sanitize(html);
    expect(out).to.include('<p class="ql-align-center"><strong>hi</strong></p>');
    expect(out).to.include('<li data-list="bullet">x</li>');
    expect(out).to.not.match(/script|onerror|img|javascript/);
  });

  it('list maps rows to DTOs', async () => {
    sinon.stub(noteRepository, 'list').resolves([row]);
    expect(await noteService.list(1)).to.deep.equal([dto]);
  });

  it('get throws 404 when note missing', async () => {
    sinon.stub(noteRepository, 'findById').resolves(null);
    const err = await noteService.get(1, 9).catch((e) => e);
    expect(err.status).to.equal(404);
  });

  it('create sanitizes content and returns the stored note', async () => {
    const create = sinon.stub(noteRepository, 'create').resolves(9);
    sinon.stub(noteRepository, 'findById').resolves(row);
    expect(await noteService.create(1, { title: 'T', content: '<p>c</p><script>x</script>' })).to.deep.equal(dto);
    expect(create.firstCall.args).to.deep.equal([1, { title: 'T', content: '<p>c</p>' }]);
  });

  it('update throws 404 for missing or foreign note', async () => {
    sinon.stub(noteRepository, 'update').resolves(false);
    const err = await noteService.update(1, 9, { title: 'T', content: '' }).catch((e) => e);
    expect(err.status).to.equal(404);
  });

  it('update returns the updated note', async () => {
    sinon.stub(noteRepository, 'update').resolves(true);
    sinon.stub(noteRepository, 'findById').resolves(row);
    expect(await noteService.update(1, 9, { title: 'T', content: '' })).to.deep.equal(dto);
  });

  it('remove throws 404 when nothing deleted', async () => {
    const remove = sinon.stub(noteRepository, 'remove').resolves(false);
    expect((await noteService.remove(1, 9).catch((e) => e)).status).to.equal(404);
    remove.resolves(true);
    expect(await noteService.remove(1, 9)).to.be.undefined;
  });

  it('exportAll strips ids', async () => {
    sinon.stub(noteRepository, 'list').resolves([row]);
    expect(await noteService.exportAll(1)).to.deep.equal([
      { title: 'T', content: '<p>c</p>', createdAt: 'c', updatedAt: 'u' },
    ]);
  });

  it('importMany sanitizes and bulk inserts, skips DB for empty list', async () => {
    const bulk = sinon.stub(noteRepository, 'bulkCreate').resolves(1);
    expect(await noteService.importMany(1, [{ title: 'a', content: '<b onclick="x()">b</b>' }])).to.equal(1);
    expect(bulk.firstCall.args[1]).to.deep.equal([{ title: 'a', content: 'b' }]);

    expect(await noteService.importMany(1, [])).to.equal(0);
    expect(bulk.calledOnce).to.equal(true);
  });
});
