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

  /**
   * Nén ảnh về khoảng 300 KB (JPEG) trước khi gửi: giảm cỡ cạnh dài và chất lượng dần cho tới khi đủ nhỏ.
   * Trả { du_lieu: base64 (không có "data:"), mime, kb }.
   */
  U.nenAnh = function (file, mucTieuKb) {
    mucTieuKb = mucTieuKb || 300;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) { reject(new Error('Chỉ nhận ảnh JPG, PNG hoặc WEBP.')); return; }
      /* Đọc ra data URL (không dùng blob: vì chính sách bảo mật của trang chỉ cho ảnh từ data: và https:) */
      const rd = new FileReader();
      rd.onerror = function () { reject(new Error('Không đọc được tệp ảnh.')); };
      rd.onload = function () {
        const img = new Image();
        img.onerror = function () { reject(new Error('Không đọc được ảnh này. Hãy thử ảnh JPG hoặc PNG khác.')); };
        img.onload = function () {
          const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          if (!w || !h) { reject(new Error('Không đọc được ảnh này.')); return; }
          const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
          const bac = [[1600, 0.8], [1600, 0.7], [1400, 0.65], [1200, 0.6], [1000, 0.55], [800, 0.5], [640, 0.45]];
          let data = '', kb = 0;
          for (let i = 0; i < bac.length; i++) {
            const r = Math.min(1, bac[i][0] / Math.max(w, h));
            cv.width = Math.max(1, Math.round(w * r)); cv.height = Math.max(1, Math.round(h * r));
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
            ctx.drawImage(img, 0, 0, cv.width, cv.height);
            data = cv.toDataURL('image/jpeg', bac[i][1]);
            kb = Math.round((data.length - data.indexOf(',') - 1) * 0.75 / 1024);
            if (kb <= mucTieuKb) break;
          }
          if (kb > 1400) { reject(new Error('Ảnh vẫn quá lớn sau khi nén, hãy chọn ảnh khác.')); return; }
          resolve({ du_lieu: data.slice(data.indexOf(',') + 1), mime: 'image/jpeg', kb: kb });
        };
        img.src = String(rd.result);
      };
      rd.readAsDataURL(file);
    });
  };

  /** Đọc tệp (PDF...) thành base64, không nén. */
  U.docBase64 = function (file) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () { const s = String(r.result); resolve(s.slice(s.indexOf(',') + 1)); };
      r.onerror = function () { reject(new Error('Không đọc được tệp.')); };
      r.readAsDataURL(file);
    });
  };

  /** Tuổi từ ngày sinh yyyy-MM-dd */
  U.tuoi = function (s) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(s || '')) return '';
    const n = new Date(), y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    let t = n.getFullYear() - y;
    if (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d)) t--;
    return t >= 0 && t < 130 ? t : '';
  };

  /** Cộng n tháng vào ngày yyyy-MM-dd (kẹp ngày cuối tháng), trả yyyy-MM-dd. */
  U.congThang = function (s, n) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(s || '')) return '';
    const y = +s.slice(0, 4), m = +s.slice(5, 7) - 1, d = +s.slice(8, 10);
    const t = m + n, Y = y + Math.floor(t / 12), M = ((t % 12) + 12) % 12;
    const cuoi = new Date(Date.UTC(Y, M + 1, 0)).getUTCDate();
    return Y + '-' + U.pad2(M + 1) + '-' + U.pad2(Math.min(d, cuoi));
  };
  /** Cộng n ngày (có thể âm) vào ngày yyyy-MM-dd. */
  U.congNgay = function (s, n) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(s || '')) return '';
    const d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) + n * 86400000);
    return d.getUTCFullYear() + '-' + U.pad2(d.getUTCMonth() + 1) + '-' + U.pad2(d.getUTCDate());
  };
  U.soNgay = function (a, b) {   // b - a (ngày)
    const f = function (s) { return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)); };
    return Math.round((f(b) - f(a)) / 86400000);
  };
  /** Danh sách n kỳ gần nhất (kỳ hiện tại trước): [{ v:'2026-12', t:'12/2026' }] */
  U.dsKy = function (n) {
    const r = []; let y = +U.thangHienTai().slice(0, 4), m = +U.thangHienTai().slice(5, 7);
    for (let i = 0; i < n; i++) { r.push({ v: y + '-' + U.pad2(m), t: U.pad2(m) + '/' + y }); m--; if (m < 1) { m = 12; y--; } }
    return r;
  };
  U.cuoiThang = function (ky) { const y = +ky.slice(0, 4), m = +ky.slice(5, 7); return ky + '-' + U.pad2(new Date(Date.UTC(y, m, 0)).getUTCDate()); };
  /** Sao chép chữ vào bộ nhớ tạm; trả Promise<boolean>. */
  U.copy = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; });
    return new Promise(function (resolve) {
      const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} document.body.removeChild(t); resolve(ok);
    });
  };
  U.HINH_THUC = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản' };
  U.TT_HOP_DONG = { hieu_luc: ['Hiệu lực', 'b-green'], sap_het: ['Sắp hết hạn', 'b-orange'], qua_han: ['Quá hạn', 'b-red'], thanh_ly: ['Đã thanh lý', 'b-gray'] };

  NT.util = U;
})(window.NT = window.NT || {});
