// src/shared/utils/supabaseStorage.test.js
// Kiểm lớp Storage mà không gọi mạng thật: thay `global.fetch` bằng hàm giả.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const STORAGE_URL = 'https://demo.supabase.co';
process.env.SUPABASE_URL = STORAGE_URL;
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-key';
process.env.SUPABASE_BUCKET = 'uploads';

const storage = require('./supabaseStorage');

/** Tạo tệp tạm để `putObject` đọc, trả về đường dẫn. */
function tmpFile(content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'supabase-storage-'));
  const file = path.join(dir, 'anh.png');
  fs.writeFileSync(file, content);
  return file;
}

function cleanTmp(file) {
  fs.rmSync(path.dirname(file), { recursive: true, force: true });
}

test('bật khi có URL + service key, tắt khi thiếu key', () => {
  assert.equal(storage.isEnabled(), true);

  const saved = process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  assert.equal(storage.isEnabled(), false);
  process.env.SUPABASE_SERVICE_ROLE_KEY = saved;
});

test('publicUrlOf ghép URL công khai và mã hoá tên tệp có dấu cách', () => {
  assert.equal(
    storage.publicUrlOf('icons/icon-1.png'),
    `${STORAGE_URL}/storage/v1/object/public/uploads/icons/icon-1.png`
  );
  assert.equal(
    storage.publicUrlOf('hinhanh phong/a b.png'),
    `${STORAGE_URL}/storage/v1/object/public/uploads/hinhanh%20phong/a%20b.png`
  );
});

test('keyFromPath chỉ nhận đường dẫn /uploads/', () => {
  assert.equal(storage.keyFromPath('/uploads/logos/logo-1.png'), 'logos/logo-1.png');
  assert.equal(storage.keyFromPath('/uploads/'), null);
  assert.equal(storage.keyFromPath('https://x/y.png'), null);
  assert.equal(storage.keyFromPath(null), null);
});

test('putObject POST đúng URL, header và nội dung tệp', async () => {
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, status: 200, text: async () => '' };
  };

  const file = tmpFile('noi-dung-anh');
  const url = await storage.putObject({ path: file, mimetype: 'image/png' }, 'icons/icon-1.png');

  assert.equal(url, `${STORAGE_URL}/storage/v1/object/public/uploads/icons/icon-1.png`);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `${STORAGE_URL}/storage/v1/object/uploads/icons/icon-1.png`);
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer service-role-key');
  assert.equal(calls[0].options.headers['Content-Type'], 'image/png');
  assert.equal(calls[0].options.body.toString(), 'noi-dung-anh');

  cleanTmp(file);
});

test('putObject ném lỗi kèm mã HTTP khi bucket từ chối', async () => {
  global.fetch = async () => ({ ok: false, status: 403, text: async () => 'denied' });

  const file = tmpFile('x');
  await assert.rejects(
    () => storage.putObject({ path: file, mimetype: 'image/png' }, 'a.png'),
    /403/
  );
  cleanTmp(file);
});

test('putObject trả null khi chưa cấu hình Storage', async () => {
  const saved = process.env.SUPABASE_URL;
  delete process.env.SUPABASE_URL;

  const file = tmpFile('x');
  assert.equal(await storage.putObject({ path: file, mimetype: 'image/png' }, 'a.png'), null);

  process.env.SUPABASE_URL = saved;
  cleanTmp(file);
});

test('deleteObject gọi DELETE và trả false khi mạng lỗi', async () => {
  let method = null;
  global.fetch = async (url, options) => {
    method = options.method;
    return { ok: true, status: 200 };
  };

  assert.equal(await storage.deleteObject('icons/a.png'), true);
  assert.equal(method, 'DELETE');

  global.fetch = async () => {
    throw new Error('offline');
  };
  assert.equal(await storage.deleteObject('icons/a.png'), false);
});
