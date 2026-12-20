// src/shared/utils/fileStorage.js
const fs = require('fs');
const path = require('path');

const { deleteObject, keyFromPath } = require('./supabaseStorage');

const UPLOAD_ROOT = path.resolve(__dirname, '../../../public/uploads');

/**
 * Xoá tệp đã upload theo URL nghiệp vụ (`/uploads/<folder>/<file>`).
 *
 * - Tệp cũ nằm trên đĩa `public/uploads` → xoá như trước.
 * - Tệp mới đã được đẩy lên Supabase Storage (bản đĩa bị xoá ngay sau khi upload)
 *   → xoá object trên bucket, không chặn nghiệp vụ nếu mạng lỗi.
 *
 * Chặn đường dẫn thoát thư mục (SEC-04). Lỗi file hệ thống được bỏ qua.
 *
 * @param {string|null|undefined} fileUrl
 * @returns {boolean} true nếu đã xoá được tệp trên đĩa
 */
function removeUploadedFile(fileUrl) {
  if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('/uploads/')) return false;

  const target = path.resolve(UPLOAD_ROOT, `.${fileUrl.slice('/uploads'.length)}`);
  if (!target.startsWith(UPLOAD_ROOT + path.sep)) return false;

  let deleted = false;
  try {
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
      deleted = true;
    }
  } catch {
    deleted = false;
  }

  // Không còn trên đĩa ⇒ tệp đang nằm trong bucket: xoá object (không chờ).
  if (!deleted) {
    const key = keyFromPath(fileUrl);
    if (key) void deleteObject(key);
  }

  return deleted;
}

module.exports = { removeUploadedFile };
