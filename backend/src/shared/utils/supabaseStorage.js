// src/shared/utils/supabaseStorage.js
//
// Lưu tệp người dùng tải lên vào Supabase Storage qua REST API. Không thêm thư viện:
// Node 18+ đã có sẵn `fetch`.
//
// Thiếu cấu hình thì **tắt êm**: hệ thống giữ nguyên cách ghi ra đĩa `public/uploads`
// như trước, nên dev local không cần Supabase và test cũ vẫn chạy.
//
// Biến môi trường (backend/.env khi dev, Environment của Render khi production):
//   SUPABASE_URL=https://<ref>.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY=<service_role key — BÍ MẬT, chỉ dùng ở backend>
//   SUPABASE_BUCKET=uploads   (bucket phải đặt Public)
//
// Đường dẫn nghiệp vụ trong CSDL **không đổi**: vẫn là `/uploads/<folder>/<file>`.
// `server.js` chuyển hướng 302 sang URL công khai của bucket khi tệp không còn trên
// đĩa (Render restart vẫn còn ảnh), nên validator kiểm `startsWith('/uploads/')`
// và mọi link cũ vẫn hợp lệ.

const fs = require('fs');

const BUCKET_DEFAULT = 'uploads';

/** Đọc cấu hình mỗi lần gọi để test/đổi biến môi trường không cần nạp lại module. */
function config() {
  const url = String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const bucket = String(process.env.SUPABASE_BUCKET || '').trim() || BUCKET_DEFAULT;
  return { url, key, bucket, enabled: Boolean(url && key) };
}

/** Có đủ `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` hay chưa. */
const isEnabled = () => config().enabled;

/** Mã hoá từng đoạn key để URL hợp lệ với tên tệp có dấu cách/ký tự lạ. */
function encodeKey(key) {
  return String(key)
    .split('/')
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('/');
}

/** URL REST để ghi/xoá object (cần Authorization). */
function objectUrl(key) {
  const { url, bucket } = config();
  return `${url}/storage/v1/object/${bucket}/${encodeKey(key)}`;
}

/** URL công khai để đọc object (bucket Public, không cần token). */
function publicUrlOf(key) {
  const { url, bucket } = config();
  return `${url}/storage/v1/object/public/${bucket}/${encodeKey(key)}`;
}

/**
 * `/uploads/<key>` → `<key>`. Chuỗi rỗng, URL tuyệt đối hay đường dẫn khác → null.
 * @param {string|null|undefined} fileUrl
 * @returns {string|null}
 */
function keyFromPath(fileUrl) {
  if (typeof fileUrl !== 'string' || !fileUrl.startsWith('/uploads/')) return null;
  const key = fileUrl.slice('/uploads/'.length);
  return key || null;
}

async function readResponseText(response) {
  try {
    return (await response.text()).slice(0, 200);
  } catch {
    return '';
  }
}

/**
 * Đẩy một tệp từ đĩa lên bucket. Trả URL công khai, hoặc `null` khi chưa cấu hình.
 *
 * @param {{ path: string, mimetype?: string }} file tệp multer đã ghi ra đĩa
 * @param {string} key đường dẫn trong bucket, ví dụ `icons/icon-1.png`
 * @returns {Promise<string|null>}
 */
async function putObject(file, key) {
  const cfg = config();
  if (!cfg.enabled) return null;

  const body = await fs.promises.readFile(file.path);
  const response = await fetch(objectUrl(key), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': (file && file.mimetype) || 'application/octet-stream',
      'x-upsert': 'true',
    },
    body,
  });

  if (!response.ok) {
    const detail = await readResponseText(response);
    throw new Error(`Supabase Storage trả ${response.status}${detail ? `: ${detail}` : ''}`);
  }

  return publicUrlOf(key);
}

/**
 * Xoá object khỏi bucket. Lỗi mạng/bucket **không** chặn nghiệp vụ → trả false.
 * @param {string} key
 * @returns {Promise<boolean>}
 */
async function deleteObject(key) {
  const cfg = config();
  if (!cfg.enabled || !key) return false;

  try {
    const response = await fetch(objectUrl(key), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${cfg.key}` },
    });
    return response.ok;
  } catch {
    return false;
  }
}

module.exports = {
  isEnabled,
  publicUrlOf,
  keyFromPath,
  putObject,
  deleteObject,
  encodeKey,
};
