// src/middlewares/upload.js
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const { AppError } = require('../shared/errors/AppError');
const { removeUploadedFile } = require('../shared/utils/fileStorage');
const {
  isEnabled: isStorageEnabled,
  putObject,
  deleteObject,
} = require('../shared/utils/supabaseStorage');

// BE-UP-02: tối đa 5MB/ảnh, chỉ nhận jpeg/png/webp
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_EXT = /^\.(jpe?g|png|webp)$/i;

// Tệp đính kèm thông báo: ảnh ≤5MB, tài liệu ≤10MB (UC-ADM-THONGBAO-01).
const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;
const DOCUMENT_MIME = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
const DOCUMENT_EXT = /^\.(pdf|docx|xlsx)$/i;
const IMAGE_FIELDS = ['hinhAnh'];
const DOCUMENT_FIELDS = ['tepDinhKem'];

/** Gom mọi tệp multer đã ghi của request, dùng được cho `single`, `array`, `fields`. */
const collectUploadedFiles = (req) => {
  const files = [];
  if (req.file) files.push(req.file);
  Object.values(req.files || {}).forEach((value) => {
    if (Array.isArray(value)) files.push(...value);
    else if (value) files.push(value);
  });
  return files;
};

/**
 * Đẩy tệp vừa ghi ra đĩa lên Supabase Storage rồi xoá bản tạm (BE-UP-06).
 *
 * Đường dẫn nghiệp vụ vẫn là `/uploads/<folder>/<file>` — `server.js` chuyển hướng
 * 302 sang URL công khai của bucket khi đĩa không còn tệp, nên ảnh sống qua lần
 * Render restart. Lỗi Storage thì trả 502 và dọn sạch cả object lẫn tệp tạm, không
 * để lại bản ghi trỏ tới tệp không tồn tại.
 *
 * @param {string} folder thư mục con của bucket, ví dụ 'logos'
 */
const pushToSupabase = (folder) => async (req, res, next) => {
  if (!isStorageEnabled()) return next();

  const files = collectUploadedFiles(req);
  if (!files.length) return next();

  const pushed = [];

  try {
    for (const file of files) {
      const key = `${folder}/${file.filename}`;
      await putObject(file, key);
      pushed.push(key);
      try {
        fs.unlinkSync(file.path);
      } catch {
        // Tệp đã bị dọn ở bước trước — bỏ qua.
      }
    }
    return next();
  } catch (error) {
    await Promise.all(pushed.map((key) => deleteObject(key)));
    files.forEach((file) => {
      try {
        fs.unlinkSync(file.path);
      } catch {
        // Bỏ qua: tệp không còn.
      }
    });
    console.error('[STORAGE] Không đẩy được tệp lên Supabase:', error.message);
    return next(new AppError('STORAGE_ERROR', 502, 'Không lưu được tệp lên kho lưu trữ'));
  }
};

/**
 * Bọc multer để tệp vừa ghi luôn được đẩy lên Storage. Giữ nguyên cách dùng ở route
 * (`.single()`, `.array()`, `.fields()`), nên không phải sửa file route nào.
 *
 * @param {import('multer').Multer} instance
 * @param {string} folder
 */
const withStorage = (instance, folder) => {
  const wrap = (handler) => (req, res, next) =>
    handler(req, res, (error) => {
      if (error) return next(error);
      return pushToSupabase(folder)(req, res, next);
    });

  return {
    single: (field) => wrap(instance.single(field)),
    array: (field, maxCount) => wrap(instance.array(field, maxCount)),
    fields: (fields) => wrap(instance.fields(fields)),
    none: () => wrap(instance.none()),
    any: () => wrap(instance.any()),
  };
};

/**
 * Tạo middleware upload ảnh cho một thư mục con của `public/uploads`
 * (BE-MW-06). Tên file sinh ngẫu nhiên để không dựa vào `originalname` (BE-UP-03/06).
 *
 * @param {string} folder thư mục con, ví dụ 'logos'
 * @param {string} prefix tiền tố tên file, ví dụ 'logo'
 */
function createImageUpload(folder, prefix) {
  const uploadDir = path.join(__dirname, '../../public/uploads', folder);
  fs.mkdirSync(uploadDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      cb(null, `${prefix}-${crypto.randomUUID()}${ext}`);
    },
  });

  return withStorage(
    multer({
      storage,
      limits: { fileSize: MAX_FILE_SIZE },
      fileFilter: (req, file, cb) => {
        const validMime = ALLOWED_MIME.includes(file.mimetype);
        const validExt = ALLOWED_EXT.test(path.extname(file.originalname));
        if (validMime && validExt) return cb(null, true);
        return cb(
          new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Chỉ cho phép ảnh jpeg, png hoặc webp')
        );
      },
    }),
    folder
  );
}

/**
 * Upload nhiều ảnh + nhiều tệp cho một thông báo (UC-ADM-THONGBAO-01).
 * `hinhAnh` chỉ nhận jpeg/png/webp, `tepDinhKem` chỉ nhận pdf/docx/xlsx.
 * Giới hạn 10MB ở multer (mức cao nhất), ảnh vượt 5MB bị loại ở middleware sau.
 *
 * @param {string} folder thư mục con của `public/uploads`
 * @param {string} prefix tiền tố tên file
 */
function createAttachmentUpload(folder, prefix) {
  const uploadDir = path.join(__dirname, '../../public/uploads', folder);
  fs.mkdirSync(uploadDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const group = IMAGE_FIELDS.includes(file.fieldname) ? 'hinh' : 'tep';
      cb(null, `${prefix}-${group}-${crypto.randomUUID()}${ext}`);
    },
  });

  return withStorage(
    multer({
      storage,
      limits: { fileSize: MAX_DOCUMENT_SIZE, files: 10 },
      fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname);

        if (IMAGE_FIELDS.includes(file.fieldname)) {
          if (ALLOWED_MIME.includes(file.mimetype) && ALLOWED_EXT.test(ext)) {
            return cb(null, true);
          }
          return cb(
            new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Chỉ cho phép ảnh jpeg, png hoặc webp')
          );
        }

        if (DOCUMENT_FIELDS.includes(file.fieldname)) {
          if (DOCUMENT_MIME.includes(file.mimetype) && DOCUMENT_EXT.test(ext)) {
            return cb(null, true);
          }
          return cb(
            new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Chỉ cho phép tệp PDF, DOCX hoặc XLSX')
          );
        }

        return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Trường tệp không hợp lệ'));
      },
    }),
    folder
  );
}

/**
 * Ảnh tối đa 5MB (multer chỉ chặn chung 10MB). Ảnh quá lớn thì xoá toàn bộ
 * file vừa upload của request để không rác trong `public/uploads` (BE-UP-05).
 *
 * @param {string} folder thư mục con của `public/uploads`
 */
const assertAttachmentSizes = (folder) => (req, res, next) => {
  const files = Object.values(req.files || {}).flat();
  const oversized = files.find(
    (file) => IMAGE_FIELDS.includes(file.fieldname) && file.size > MAX_FILE_SIZE
  );

  if (!oversized) return next();

  files.forEach((file) => removeUploadedFile(`/uploads/${folder}/${file.filename}`));
  const error = new AppError('INVALID_FILE', 422, 'Mỗi ảnh tối đa 5MB');
  return next(error);
};

/** Đường dẫn tĩnh của ảnh vừa upload, ví dụ `/uploads/logos/logo-1.png`. */
const publicUrl = (folder, file) => (file ? `/uploads/${folder}/${file.filename}` : null);

/** Xoá mọi file vừa upload của request (dùng khi validate body thất bại). */
const cleanupUploadedFiles = (folder, req) => {
  Object.values(req.files || {})
    .flat()
    .forEach((file) => removeUploadedFile(`/uploads/${folder}/${file.filename}`));
};

/**
 * Nhận nhiều tệp trong field `images` và **dọn tệp đã ghi** nếu multer báo lỗi
 * (sai MIME, quá dung lượng, quá số tệp) — không để rác trong `public/uploads`
 * (BE-UP-05). Số ảnh nghiệp vụ (ví dụ 5 ảnh/nhận xét) do controller kiểm để trả
 * đúng `VALIDATION_ERROR` của hợp đồng.
 *
 * @param {string} folder thư mục con của `public/uploads`
 * @param {string} prefix tiền tố tên file
 * @param {number} maxCount trần cứng của multer cho một request
 */
const createImageListHandler = (folder, prefix, maxCount) => {
  const nhanAnh = createImageUpload(folder, prefix).array('images', maxCount);

  return (req, res, next) =>
    nhanAnh(req, res, (error) => {
      if (!error) return next();
      cleanupUploadedFiles(folder, req);
      return next(error);
    });
};

/**
 * Ghi URL ảnh vừa upload vào `req.body[bodyKey]` để validator/service xử lý
 * như một trường text bình thường (BE-MW-06). Không có file thì giữ nguyên.
 *
 * @param {string} folder thư mục con của `public/uploads`
 * @param {string} bodyKey tên trường trong body, ví dụ 'nhg_logo'
 */
const attachUploadedFile = (folder, bodyKey) => (req, res, next) => {
  const url = publicUrl(folder, req.file);
  if (url) req.body[bodyKey] = url;
  return next();
};

module.exports = {
  createImageUpload,
  createImageListHandler,
  createAttachmentUpload,
  assertAttachmentSizes,
  publicUrl,
  attachUploadedFile,
  cleanupUploadedFiles,
  pushToSupabase,
};
