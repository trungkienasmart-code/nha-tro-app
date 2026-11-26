/* store.js — trạng thái dùng chung: phiên đăng nhập, dữ liệu nền, thông báo, hộp xác nhận. */
(function (NT) {
  const { reactive } = Vue;
  const KEY = 'nt_session', KEY_MA = 'nt_ma_gan_nhat';
  const state = reactive({
    session: null, boot: null, stats: null, thongBao: null, dangTai: false,
    refreshKey: 0, toasts: [], dialog: null, thongBaoLoi: '', thuGon: false, phienBanCu: false
  });
  const S = { state: state };
  let timerPhien = null;

  function luu(ghiNho) {
    try {
      sessionStorage.removeItem(KEY); localStorage.removeItem(KEY);
      (ghiNho ? localStorage : sessionStorage).setItem(KEY, JSON.stringify({ s: state.session, ghiNho: !!ghiNho }));
    } catch (e) { /* trình duyệt chặn bộ nhớ: bỏ qua, vẫn dùng được trong phiên */ }
  }
  function datHenGio() {
    clearTimeout(timerPhien);
    if (!state.session) return;
    const con = state.session.exp - Date.now();
    if (con <= 0) { S.thoat('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.'); return; }
    timerPhien = setTimeout(function () { S.thoat('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.'); }, Math.min(con, 2147000000));
  }

  S.token = function () { return state.session ? state.session.token : ''; };
  S.maGanNhat = function () { try { return localStorage.getItem(KEY_MA) || ''; } catch (e) { return ''; } };
  S.ghiNho = function () { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };

  S.khoiTao = function () {
    try {
      const raw = sessionStorage.getItem(KEY) || localStorage.getItem(KEY);
      if (raw) {
        const o = JSON.parse(raw);
        if (o && o.s && o.s.token && o.s.exp > Date.now()) { state.session = o.s; datHenGio(); }
      }
    } catch (e) { /* dữ liệu hỏng: coi như chưa đăng nhập */ }
  };

  /** Gắn kết quả đăng nhập/đổi mật khẩu vào phiên. */
  S.datPhien = function (d, ghiNho) {
    state.session = { token: d.token, exp: d.exp, user: d.user, tenant: d.tenant, han: d.han, doiMatKhau: !!d.doiMatKhau };
    luu(ghiNho === undefined ? S.ghiNho() : ghiNho);
    datHenGio();
  };

  S.dangNhap = async function (ma, username, password, ghiNho) {
    const d = await NT.api.call('login', { ma: ma, username: username, password: password }, { token: '' });
    try { localStorage.setItem(KEY_MA, String(ma).trim().toUpperCase()); } catch (e) {}
    state.thongBaoLoi = '';
    S.datPhien(d, ghiNho);
    return d;
  };

  S.thoat = function (lyDo) {
    clearTimeout(timerPhien);
    try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch (e) {}
    if (state.session && state.session.token) { try { NT.api.call('logout', {}, { token: state.session.token }).catch(function () {}); } catch (e) {} }
    state.session = null; state.boot = null; state.stats = null; state.thongBao = null;
    state.thongBaoLoi = lyDo || '';
  };

  S.taiBoot = async function () {
    const b = await NT.api.call('bootstrap');
    state.boot = b;
    if (state.session) { state.session.han = b.han; state.session.user = b.user; }
    return b;
  };

  S.taiThongKe = async function () {
    const ky = NT.util.thangHienTai();
    const r = await Promise.all([NT.api.call('tongQuan', { ky: ky }), NT.api.call('thongBao', { ky: ky })]);
    state.stats = r[0]; state.thongBao = r[1];
  };

  /** Tải lại mọi thứ (nút làm mới) và báo cho các trang tự nạp lại dữ liệu của chúng. */
  S.lamMoi = async function () {
    state.dangTai = true;
    try { await S.taiBoot(); await S.taiThongKe(); state.refreshKey++; }
    finally { state.dangTai = false; }
  };

  S.quyen = function (ten) { return !!(state.boot && state.boot.quyen && state.boot.quyen[ten]); };
  /** Có quyền VÀ gói chưa ở chế độ chỉ đọc (dùng để ẩn nút ghi). */
  S.coTheGhi = function (ten) { return S.quyen(ten) && !(state.session && state.session.han && state.session.han.chiDoc); };
  S.caiDat = function (k) { const v = state.boot && state.boot.caiDat ? state.boot.caiDat[k] : ''; return v === undefined || v === null ? '' : String(v); };

  S.toast = function (msg, kieu) {
    const id = NT.util.uid();
    state.toasts.push({ id: id, msg: msg, kieu: kieu || 'ok' });
    setTimeout(function () { state.toasts = state.toasts.filter(function (t) { return t.id !== id; }); }, kieu === 'err' ? 7000 : 4000);
  };
  S.loi = function (e) { S.toast(e && e.message ? e.message : 'Có lỗi xảy ra.', 'err'); };

  S.xacNhan = function (o) {
    return new Promise(function (resolve) { state.dialog = Object.assign({ tieuDe: 'Xác nhận', nutOk: 'Đồng ý', nguyHiem: false }, o, { resolve: resolve }); });
  };

  NT.store = S;
})(window.NT = window.NT || {});
