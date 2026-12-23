import { api, ApiError } from '../api.js';

const respond = (status, body) => ({
  status,
  ok: status < 400,
  json: () => (body ? Promise.resolve(body) : Promise.reject(new Error('no body'))),
});

describe('api', () => {
  afterEach(() => delete global.fetch);

  it('sends JSON with credentials and returns parsed body', async () => {
    global.fetch = jest.fn().mockResolvedValue(respond(200, { ok: 1 }));
    expect(await api('/notes', { method: 'POST', body: { title: 'x' } })).toEqual({ ok: 1 });
    expect(global.fetch).toHaveBeenCalledWith('/api/notes', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title":"x"}',
    });
  });

  it('returns null for 204', async () => {
    global.fetch = jest.fn().mockResolvedValue(respond(204));
    expect(await api('/notes/1', { method: 'DELETE' })).toBeNull();
  });

  it('throws ApiError with server message, or a fallback', async () => {
    global.fetch = jest.fn().mockResolvedValue(respond(400, { error: { message: 'Title is required' } }));
    await expect(api('/notes')).rejects.toEqual(new ApiError(400, 'Title is required'));
    global.fetch = jest.fn().mockResolvedValue(respond(502));
    await expect(api('/notes')).rejects.toThrow('Request failed (502)');
  });
});
