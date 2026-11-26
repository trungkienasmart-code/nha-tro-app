/* util.js — hàm tiện ích: định dạng tiền/ngày, bỏ dấu, màu avatar... */
(function (NT) {
  const U = {};

  /** 3277400 → "3.277.400" */
  U.fmtTien = function (n) {
    n = Math.round(Number(n) || 0);
    const s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (n < 0 ? '-' : '') + s;
  };

  /** Rút gọn như trong ảnh: 910600000 → "910.6 tr" */
  U.fmtTr = function (n) {
    n = Number(n) || 0;
    const a = Math.abs(n);
    const g = function (x, d) { return x.toFixed(d).replace(/\.0$/, ''); };
    if (a >= 1e9) return g(n / 1e9, 1) + ' tỷ';
    if (a >= 1e6) return g(n / 1e6, 1) + ' tr';
    if (a >= 1e3) return Math.round(n / 1e3) + ' k';
    return String(Math.round(n));
  };

  U.fmtNgay = function (s) { return s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : (s || ''); };
  U.fmtKy = function (ky) { return ky && /^\d{4}-\d{2}$/.test(ky) ? ky.slice(5, 7) + '/' + ky.slice(0, 4) : (ky || ''); };
  U.pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  U.homNay = function () { const d = new Date(); return d.getFullYear() + '-' + U.pad2(d.getMonth() + 1) + '-' + U.pad2(d.getDate()); };
  U.thangHienTai = function () { return U.homNay().slice(0, 7); };

  U.loiChao = function () {
    const h = new Date().getHours();
    return h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  };

  U.VAI_TRO = { quan_tri: 'Quản trị', quan_ly_co_so: 'Quản lý cơ sở', nhan_vien: 'Nhân viên', chi_xem: 'Chỉ xem' };
  U.tenVaiTro = function (v) { return U.VAI_TRO[v] || v || ''; };

  /** "Quản trị viên" → "TV" (2 chữ cái đầu của 2 từ cuối) */
  U.chuVietTat = function (ten) {
    const p = String(ten || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return '?';
    if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
    return (p[p.length - 2][0] + p[p.length - 1][0]).toUpperCase();
  };
  const MAU = ['#0f9d8a', '#e5484d', '#f08c2e', '#3b82f6', '#8b5cf6', '#d4538d', '#16a34a', '#0ea5e9'];
  U.mauAvatar = function (ten) {
    let h = 0; const s = String(ten || '');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return MAU[h % MAU.length];
  };

  /** Bỏ dấu tiếng Việt + chữ thường, dùng để tìm kiếm. */
  U.boDau = function (s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  };

  U.debounce = function (fn, ms) { let t; return function () { const a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; };
  U.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  U.uid = function () { return 'x' + Math.random().toString(36).slice(2, 10); };

  /** Đọc phần sau dấu ? của hash: "#/so-do?q=P101" → { q: 'P101' } */
  U.parseHash = function (hash) {
    const h = String(hash || '').replace(/^#\/?/, '');
    const i = h.indexOf('?');
    const name = i >= 0 ? h.slice(0, i) : h;
    const query = {};
    if (i >= 0) h.slice(i + 1).split('&').forEach(function (kv) { const p = kv.split('='); if (p[0]) query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
    return { name: name, query: query };
  };

  U.TRANG_THAI_PHONG = {
    trong: { ten: 'TRỐNG', mau: '#3b82f6' }, dang_thue: { ten: 'ĐANG THUÊ', mau: '#1f9d63' }, sap_het: { ten: 'SẮP HẾT', mau: '#eeb21c' },
    qua_han: { ten: 'QUÁ HẠN', mau: '#e5484d' }, bao_tri: { ten: 'BẢO TRÌ', mau: '#9aa5b1' }
  };

  /** Ngân hàng phổ biến: mã BIN (VietQR nhận mã BIN). Chọn "Khác" để tự nhập. */
  U.NGAN_HANG = [
    ['970436', 'Vietcombank'], ['970415', 'VietinBank'], ['970418', 'BIDV'], ['970405', 'Agribank'], ['970422', 'MB Bank'],
    ['970407', 'Techcombank'], ['970416', 'ACB'], ['970432', 'VPBank'], ['970423', 'TPBank'], ['970403', 'Sacombank'],
    ['970437', 'HDBank'], ['970441', 'VIB'], ['970443', 'SHB'], ['970426', 'MSB'], ['970448', 'OCB'],
    ['970431', 'Eximbank'], ['970440', 'SeABank'], ['970449', 'LPBank'], ['970428', 'Nam A Bank'], ['970425', 'ABBank']
  ];

  NT.util = U;
})(window.NT = window.NT || {});
