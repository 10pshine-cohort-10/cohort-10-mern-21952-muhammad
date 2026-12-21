import { expect } from 'chai';
import sinon from 'sinon';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { userRepository } from '../src/repositories/user.repository.js';
import { noteRepository } from '../src/repositories/note.repository.js';

// Full HTTP stack (routing, cookies, middleware, controllers, services) with the DB layer stubbed.
describe('API', () => {
  const user = { id: 1, name: 'Ann', email: 'ann@x.io', created_at: new Date() };
  let cookie;

  beforeEach(async () => {
    const password_hash = await bcrypt.hash('secret123', 4);
    sinon.stub(userRepository, 'findByEmail').resolves({ ...user, password_hash });
    sinon.stub(userRepository, 'findById').resolves(user);
    const res = await request(app).post('/api/auth/login').send({ email: 'ann@x.io', password: 'secret123' });
    cookie = res.headers['set-cookie'];
  });
  afterEach(() => sinon.restore());

  it('login sets an httpOnly cookie and /me returns profile', async () => {
    expect(cookie[0]).to.match(/^token=.+HttpOnly/);
    sinon.stub(noteRepository, 'count').resolves(2);
    const res = await request(app).get('/api/auth/me').set('Cookie', cookie).expect(200);
    expect(res.body.user).to.include({ email: 'ann@x.io', noteCount: 2 });
  });

  it('protected routes return 401 without cookie', async () => {
    const res = await request(app).get('/api/notes').expect(401);
    expect(res.body).to.deep.equal({ error: { message: 'Not authenticated' } });
  });

  it('CRUD flow scoped to the logged-in user', async () => {
    const row = { id: 5, title: 'T', content: '<p>x</p>', created_at: 'c', updated_at: 'u' };
    const list = sinon.stub(noteRepository, 'list').resolves([row]);
    sinon.stub(noteRepository, 'create').resolves(5);
    const find = sinon.stub(noteRepository, 'findById').resolves(row);
    sinon.stub(noteRepository, 'remove').resolves(true);

    const listed = await request(app).get('/api/notes').set('Cookie', cookie).expect(200);
    expect(listed.body.notes).to.have.length(1);
    expect(list.firstCall.args).to.deep.equal(['1']);

    await request(app).post('/api/notes').set('Cookie', cookie).send({ title: 'T', content: '<p>x</p>' }).expect(201);
    await request(app).delete('/api/notes/5').set('Cookie', cookie).expect(204);

    find.resolves(null);
    await request(app).get('/api/notes/77').set('Cookie', cookie).expect(404);
  });

  it('export returns attachment, import inserts', async () => {
    sinon.stub(noteRepository, 'list').resolves([]);
    sinon.stub(noteRepository, 'bulkCreate').resolves(2);
    const exp = await request(app).get('/api/notes/export').set('Cookie', cookie).expect(200);
    expect(exp.headers['content-disposition']).to.include('notes-export.json');
    const imp = await request(app)
      .post('/api/notes/import')
      .set('Cookie', cookie)
      .send([{ title: 'a' }, { title: 'b' }])
      .expect(201);
    expect(imp.body).to.deep.equal({ imported: 2 });
  });

  it('malformed JSON gives 400, unknown route 404, DB failure 500 with safe message', async () => {
    await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad').expect(400);
    await request(app).get('/api/nope').expect(404);
    sinon.stub(noteRepository, 'list').rejects(new Error('ECONNREFUSED'));
    const res = await request(app).get('/api/notes').set('Cookie', cookie).expect(500);
    expect(res.body.error.message).to.not.include('ECONNREFUSED');
  });

  it('logout clears the cookie', async () => {
    const res = await request(app).post('/api/auth/logout').expect(204);
    expect(res.headers['set-cookie'][0]).to.match(/^token=;/);
  });
});
