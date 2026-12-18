/**
 * =====================================================================
 * Api.gs — CỔNG VÀO WEB APP + BỘ ĐỊNH TUYẾN   (Bước 3a)
 * ---------------------------------------------------------------------
 * Frontend gọi:
 *   fetch(API_URL, { method:'POST', headers:{'Content-Type':'text/plain'},
 *                    body: JSON.stringify({ action, token, payload, v }) })
 * (Dùng text/plain để trình duyệt không gửi preflight CORS — Apps Script không xử lý được.)
 *
 * Phản hồi luôn là JSON:  { ok:true, data:... }  hoặc  { ok:false, code:'...', message:'...' }
 *
 * THÊM API MỚI: viết hàm apiXxx_(ctx, payload) rồi khai báo 1 dòng trong hanhDongNghiepVu_() (Routes.gs).
 *   quyen: tên nhóm quyền trong QUYEN (Auth.gs)     ghi: true = bị chặn khi tài khoản ở chế độ CHỈ ĐỌC (quá hạn)
 * =====================================================================
 */

const API_VERSION = '1.3.0';

/**
 * Danh sách hành động. Là hàm (không phải hằng) để không phụ thuộc thứ tự nạp file của Apps Script.
 * Khai báo thêm API mới ở file Routes.gs (hàm hanhDongNghiepVu_).
 */
let _hanhDong = null;
function hanhDong_() {
  if (_hanhDong) return _hanhDong;
  _hanhDong = {
    ping:       { auth: false, fn: function () { return { time: new Date().toISOString(), version: API_VERSION }; } },
    login:      { auth: false, fn: apiLogin_ },
    logout:     { auth: true, boQuaDoiMk: true, fn: apiLogout_ },
    me:         { auth: true, boQuaDoiMk: true, fn: apiMe_ },
    doiMatKhau: { auth: true, boQuaDoiMk: true, fn: apiDoiMatKhau_ },
    bootstrap:  { auth: true, quyen: 'xem', fn: apiBootstrap_ }
  };
  const them = hanhDongNghiepVu_();
  Object.keys(them).forEach(function (k) { _hanhDong[k] = them[k]; });
  return _hanhDong;
}

function doGet() {
  return phanHoi_({ ok: true, data: { name: 'App nha tro API', version: API_VERSION } });
}

function doPost(e) {
  let req = null;
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 8 * 1024 * 1024) throw new Error('rong/qua lon');
    req = JSON.parse(raw);
  } catch (err) {
    return phanHoi_({ ok: false, code: 'YEU_CAU_SAI', message: 'Yêu cầu không hợp lệ.' });
  }
  return phanHoi_(xuLy_(req));
}

function phanHoi_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function xuLy_(req) {
  const ref = Utilities.getUuid().substring(0, 8);   // mã tham chiếu để bạn tra trong Logs khi khách báo lỗi
  const action = (req && typeof req === 'object') ? String(req.action) : '';
  try {
    if (!req || typeof req !== 'object') throw loi_('YEU_CAU_SAI', 'Yêu cầu không hợp lệ.');
    const bang = hanhDong_();
    const meta = bang.hasOwnProperty(action) ? bang[action] : null;
    if (!meta) throw loi_('KHONG_BIET_HANH_DONG', 'Hành động không hợp lệ.');
    kiemTraPhienBan_(req.v);

    let ctx = null;
    if (meta.auth) {
      ctx = xacThuc_(req.token);
      if (ctx.user.doi_mk && !meta.boQuaDoiMk) throw loi_('DOI_MAT_KHAU', 'Bạn cần đổi mật khẩu trước khi sử dụng.');
      if (meta.quyen) {
        const ds = QUYEN[meta.quyen];
        if (!ds || ds.indexOf(ctx.user.vai_tro) < 0) throw loi_('KHONG_CO_QUYEN', 'Bạn không có quyền thực hiện thao tác này.');
      }
      if (meta.ghi && ctx.han.chiDoc) {
        throw loi_('CHI_DOC', 'Gói sử dụng đã hết hạn. Hệ thống chỉ cho xem và xuất dữ liệu, vui lòng gia hạn để tiếp tục thao tác.');
      }
    }
    const payload = (req.payload && typeof req.payload === 'object') ? req.payload : {};
    return { ok: true, data: meta.fn(ctx, payload) };
  } catch (err) {
    if (err && err.isApi) return { ok: false, code: err.code, message: err.message };
    try { log_('', '', 'API_LOI', 'LOI', ref + ' | ' + action + ' | ' + (err && err.message)); } catch (e2) {}
    return { ok: false, code: 'LOI_HE_THONG', message: 'Lỗi hệ thống. Mã tham chiếu: ' + ref };
  }
}

/** Frontend quá cũ so với backend → bắt tải lại trang. Chỉnh "phien_ban_toi_thieu" ở sheet Config của master. */
function kiemTraPhienBan_(v) {
  if (!v) return;
  const min = String(cfgMaster_('phien_ban_toi_thieu', '0'));
  const a = String(v).split('.').map(Number), b = min.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] || 0, y = b[i] || 0;
    if (x > y) return;
    if (x < y) throw loi_('PHIEN_BAN_CU', 'Đã có phiên bản mới, vui lòng tải lại trang (Ctrl+F5).');
  }
}

/* ------------------------------ BOOTSTRAP ------------------------------ */

/**
 * Nạp dữ liệu nền sau khi đăng nhập: cài đặt, danh mục, cơ sở, phòng (đã lọc theo phạm vi cơ sở của user).
 * Dữ liệu nghiệp vụ lớn (hợp đồng, phiếu thu...) sẽ có API riêng ở Bước 3b.
 */
function apiBootstrap_(ctx) {
  const ss = ctx.ss();
  const caiDat = {};
  docBang_(ss, 'CaiDat').forEach(function (r) {
    if (CAI_DAT_AN.indexOf(r.key) < 0) caiDat[r.key] = r.value;
  });

  const danhMuc = docBang_(ss, 'DanhMuc')
    .filter(function (r) { return laTrue_(r.hoat_dong); })
    .sort(function (a, b) { return (Number(a.thu_tu) || 0) - (Number(b.thu_tu) || 0); });

  const coSo = docBang_(ss, 'CoSo').filter(function (c) { return trongPhamVi_(ctx, c.ma); });
  const idCoSo = coSo.map(function (c) { return c.id; });
  const phong = docBang_(ss, 'Phong').filter(function (p) { return idCoSo.indexOf(p.co_so_id) >= 0; });

  return {
    user: { username: ctx.user.username, ho_ten: ctx.user.ho_ten, vai_tro: ctx.user.vai_tro, pham_vi: ctx.user.pham_vi },
    tenant: { ma: ctx.tenant.ma, ten: ctx.tenant.ten },
    han: ctx.han,
    quyen: Object.keys(QUYEN).reduce(function (o, k) { o[k] = QUYEN[k].indexOf(ctx.user.vai_tro) >= 0; return o; }, {}),
    caiDat: caiDat,
    danhMuc: boNoiBo_(danhMuc),
    coSo: boNoiBo_(coSo),
    phong: boNoiBo_(phong)
  };
}
