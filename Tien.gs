/**
 * =====================================================================
 * Tien.gs — TÍNH TIỀN (hàm thuần, không đụng Sheet)   (Bước 3b)
 * ---------------------------------------------------------------------
 * Quy ước: ngày dạng chuỗi 'yyyy-MM-dd'; bên trong tính bằng mili-giây UTC để không lệch múi giờ.
 * Số tiền là số nguyên đồng. Mọi quy tắc tính tiền nằm ở file này (và CaiDat của từng khách).
 * =====================================================================
 */

const MS_NGAY = 86400000;
const MAU_QR_HOP_LE = ['compact2', 'compact', 'qr_only', 'print'];

/** Mã BIN → tên ngân hàng (để in trên hợp đồng/phiếu thu). Không có trong bảng thì giữ nguyên mã. */
const NGAN_HANG_BIN = {
  '970436': 'Vietcombank', '970415': 'VietinBank', '970418': 'BIDV', '970405': 'Agribank', '970422': 'MB Bank', '970407': 'Techcombank',
  '970416': 'ACB', '970432': 'VPBank', '970423': 'TPBank', '970403': 'Sacombank', '970437': 'HDBank', '970441': 'VIB', '970443': 'SHB',
  '970426': 'MSB', '970448': 'OCB', '970431': 'Eximbank', '970440': 'SeABank', '970449': 'LPBank', '970428': 'Nam A Bank', '970425': 'ABBank'
};
function tenNganHang_(ma) { ma = String(ma || '').trim(); return NGAN_HANG_BIN.hasOwnProperty(ma) ? NGAN_HANG_BIN[ma] : ma; }

/** Gọi phòng cho đúng văn phạm: "P101" → "phòng P101"; "Phòng 4" → "Phòng 4" (không lặp chữ Phòng). */
function goiPhong_(ten, vietHoa) {
  ten = String(ten || '').trim();
  const co = /^phòng\b/i.test(ten);
  const s = co ? ten : 'phòng ' + ten;
  return vietHoa ? s.charAt(0).toUpperCase() + s.slice(1) : s;   // tên đã có chữ "Phòng" thì giữ nguyên như chủ trọ đã đặt
}

/* ------------------------------ NGÀY ------------------------------ */

function pad2_(n) { return (n < 10 ? '0' : '') + n; }

/** 'yyyy-MM-dd' → ms UTC (NaN nếu sai). */
function ngayParse_(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s));
  if (!m) return NaN;
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(ms);
  // chặn ngày không có thật như 2026-02-31
  if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return NaN;
  return ms;
}

function ngayStr_(ms) {
  const d = new Date(ms);
  return d.getUTCFullYear() + '-' + pad2_(d.getUTCMonth() + 1) + '-' + pad2_(d.getUTCDate());
}

function ngayVN_(s) {            // 'yyyy-MM-dd' → 'dd/MM/yyyy'
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
}

/** Cộng n tháng, kẹp vào ngày cuối tháng nếu tháng đích ngắn hơn. */
function congThang_(ms, n) {
  const d = new Date(ms);
  const y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
  const tY = y + Math.floor((m + n) / 12);
  const tM = (((m + n) % 12) + 12) % 12;
  const last = new Date(Date.UTC(tY, tM + 1, 0)).getUTCDate();
  return Date.UTC(tY, tM, Math.min(day, last));
}

/** Số tháng (làm tròn) giữa hai ngày: dùng ghi "thời hạn thuê N tháng" trên hợp đồng. */
function soThang_(tuMs, denMs) {
  const a = new Date(tuMs), b = new Date(denMs + MS_NGAY);
  let n = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
  if (b.getUTCDate() < a.getUTCDate()) n -= 1;
  return Math.max(n, 0);
}

/** Khoảng ngày (gồm cả 2 đầu) của kỳ thu. */
function khoangKy_(ky, ngayNhanMs, cheDoKy) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ky));
  if (!m) throw loi_('DU_LIEU_SAI', 'Kỳ thu không hợp lệ (định dạng yyyy-MM).');
  const y = +m[1], mo = +m[2];
  if (cheDoKy === 'theo_ngay_vao') {
    const d0 = new Date(ngayNhanMs);
    const offset = (y - d0.getUTCFullYear()) * 12 + (mo - (d0.getUTCMonth() + 1));
    return { tu: congThang_(ngayNhanMs, offset), den: congThang_(ngayNhanMs, offset + 1) - MS_NGAY };
  }
  return { tu: Date.UTC(y, mo - 1, 1), den: Date.UTC(y, mo, 0) };
}

/** Ngày bất kỳ thuộc kỳ nào (nhãn yyyy-MM). Dùng khi thanh lý/trả phòng. */
function kyChoNgay_(ngayMs, ngayNhanMs, cheDoKy) {
  const d = new Date(ngayMs);
  if (cheDoKy !== 'theo_ngay_vao') return d.getUTCFullYear() + '-' + pad2_(d.getUTCMonth() + 1);
  const n = new Date(ngayNhanMs);
  let k = (d.getUTCFullYear() - n.getUTCFullYear()) * 12 + (d.getUTCMonth() - n.getUTCMonth());
  if (congThang_(ngayNhanMs, k) > ngayMs) k -= 1;
  const bd = new Date(congThang_(ngayNhanMs, k));
  return bd.getUTCFullYear() + '-' + pad2_(bd.getUTCMonth() + 1);
}

/* --------------------------- TIỀN PHÒNG --------------------------- */

/**
 * o: { gia, ky, ngayNhan(ms), ngayTra(ms|null), cheDoKy, cheDoDem, mauSo, lamTron, soThangKy }
 *  cheDoDem: 'tinh_nhan_khong_tinh_tra' (mặc định) | 'tinh_ca_hai'
 *  mauSo   : '30' | 'thuc_te'   (chia tiền ngày lẻ cho 30 hay số ngày thực của kỳ)
 * Nguyên kỳ → tiền = giá × soThangKy. Ngày lẻ → giá × số ngày ÷ mẫu số, làm tròn theo lamTron, tối đa = giá.
 */
function tinhTienPhong_(o) {
  const k = khoangKy_(o.ky, o.ngayNhan, o.cheDoKy);
  const batDau = Math.max(k.tu, o.ngayNhan);
  let cuoi = k.den;
  if (o.ngayTra && o.ngayTra <= k.den) {
    cuoi = (o.cheDoDem === 'tinh_ca_hai') ? o.ngayTra : o.ngayTra - MS_NGAY;
  }
  const base = { khoang_tu: ngayStr_(k.tu), khoang_den: ngayStr_(k.den) };
  if (cuoi < batDau) {
    return Object.assign(base, { tien: 0, so_ngay: 0, nguyen_ky: false, tu_ngay: ngayStr_(batDau), den_ngay: ngayStr_(Math.max(cuoi, batDau)) });
  }
  const soNgay = Math.round((cuoi - batDau) / MS_NGAY) + 1;
  const nguyenKy = (batDau === k.tu && cuoi === k.den);
  if (nguyenKy) {
    return Object.assign(base, { tien: Math.round(o.gia * (o.soThangKy || 1)), so_ngay: soNgay, nguyen_ky: true, tu_ngay: ngayStr_(batDau), den_ngay: ngayStr_(cuoi) });
  }
  const tongNgayKy = Math.round((k.den - k.tu) / MS_NGAY) + 1;
  const mau = (o.mauSo === 'thuc_te') ? tongNgayKy : 30;
  const lt = o.lamTron || 1;
  let tien = Math.round((o.gia * soNgay / mau) / lt) * lt;
  tien = Math.min(tien, o.gia);
  return Object.assign(base, { tien: tien, so_ngay: soNgay, nguyen_ky: false, tu_ngay: ngayStr_(batDau), den_ngay: ngayStr_(cuoi) });
}

/* --------------------------- ĐIỆN / NƯỚC --------------------------- */

function lamTron2_(x) { return Math.round(x * 100) / 100; }

function soChiSo_(v, ten) {
  const n = Number(v);
  if (v === '' || v === null || v === undefined || !isFinite(n) || n < 0) throw loi_('CHI_SO_SAI', ten + ' không hợp lệ.');
  return n;
}

/**
 * Tiêu thụ = cuối − đầu. Thay đồng hồ: doi = { chi_so_cuoi_cu, chi_so_dau_moi }
 * → tiêu thụ = (cuối_cũ − đầu) + (cuối − đầu_mới).
 */
function tinhTieuThu_(dau, cuoi, doi, ten) {
  const d = soChiSo_(dau, 'Chỉ số đầu ' + ten);
  const c = soChiSo_(cuoi, 'Chỉ số cuối ' + ten);
  if (doi) {
    const cc = soChiSo_(doi.chi_so_cuoi_cu, 'Chỉ số cuối đồng hồ cũ (' + ten + ')');
    const dm = soChiSo_(doi.chi_so_dau_moi, 'Chỉ số đầu đồng hồ mới (' + ten + ')');
    if (cc < d) throw loi_('CHI_SO_SAI', 'Chỉ số cuối đồng hồ cũ (' + ten + ') nhỏ hơn chỉ số đầu.');
    if (c < dm) throw loi_('CHI_SO_SAI', 'Chỉ số cuối (' + ten + ') nhỏ hơn chỉ số đầu đồng hồ mới.');
    return lamTron2_((cc - d) + (c - dm));
  }
  if (c < d) throw loi_('CHI_SO_SAI', 'Chỉ số cuối ' + ten + ' (' + c + ') nhỏ hơn chỉ số đầu (' + d + '). Nếu đã thay đồng hồ, hãy chọn "Thay đồng hồ".');
  return lamTron2_(c - d);
}

/* ----------------------------- PHIẾU THU ----------------------------- */

/**
 * o: {
 *   gia_thue, ky, ngay_nhan, ngay_tra, che_do_ky, che_do_dem, mau_so, lam_tron, so_thang_ky, so_nguoi,
 *   co_so: { gia_dien, gia_nuoc, phi_dich_vu, cach_tinh_nuoc: 'm3'|'dau_nguoi'|'khoan', cach_tinh_dich_vu: 'phong'|'nguoi' },
 *   dien: { dau, cuoi, doi }, nuoc: { dau, cuoi, doi },
 *   dich_vu (ghi đè, tuỳ chọn), thu_khac, giam_tru, tru_coc_toi_da (chỉ dùng khi tất toán), bo_qua_tien_phong (đã thu cả kỳ)
 * }
 * tong_thu = tiền thực thu từ khách (có thể âm khi tất toán và phải hoàn tiền).
 */
function tinhPhieu_(o) {
  const cs = o.co_so;
  const ph = o.bo_qua_tien_phong
    ? { tien: 0, so_ngay: 0, nguyen_ky: false, tu_ngay: '', den_ngay: '', khoang_tu: '', khoang_den: '' }
    : tinhTienPhong_({ gia: o.gia_thue, ky: o.ky, ngayNhan: o.ngay_nhan, ngayTra: o.ngay_tra, cheDoKy: o.che_do_ky,
                       cheDoDem: o.che_do_dem, mauSo: o.mau_so, lamTron: o.lam_tron, soThangKy: o.so_thang_ky });
  // Phiếu tháng cho kỳ nằm ngoài thời gian thuê → lỗi. Tất toán (có ngày trả) thì 0 ngày vẫn hợp lệ
  // (ví dụ nhận và trả cùng ngày: không tính tiền phòng, vẫn thu điện nước, dịch vụ).
  if (!o.bo_qua_tien_phong && !o.ngay_tra && ph.so_ngay <= 0) throw loi_('NGOAI_THOI_HAN', 'Kỳ ' + o.ky + ' nằm ngoài thời gian thuê của hợp đồng.');

  const soDien = tinhTieuThu_(o.dien.dau, o.dien.cuoi, o.dien.doi, 'điện');
  const tienDien = Math.round(soDien * cs.gia_dien);

  let soNuoc = 0, tienNuoc = 0;
  if (cs.cach_tinh_nuoc === 'dau_nguoi') { soNuoc = o.so_nguoi; tienNuoc = Math.round(cs.gia_nuoc * o.so_nguoi); }
  else if (cs.cach_tinh_nuoc === 'khoan') { tienNuoc = Math.round(cs.gia_nuoc); }
  else { soNuoc = tinhTieuThu_(o.nuoc.dau, o.nuoc.cuoi, o.nuoc.doi, 'nước'); tienNuoc = Math.round(soNuoc * cs.gia_nuoc); }

  const dichVu = (o.dich_vu !== undefined && o.dich_vu !== null)
    ? Math.round(o.dich_vu)
    : Math.round(cs.cach_tinh_dich_vu === 'nguoi' ? cs.phi_dich_vu * o.so_nguoi : cs.phi_dich_vu);
  const thuKhac = Math.round(o.thu_khac || 0);
  const giamTru = Math.round(o.giam_tru || 0);

  const tienPhongKyTruoc = Math.round(o.tien_phong_them || 0);     // tiền phòng các kỳ trước chưa lập phiếu (tất toán gộp)
  const canThu = ph.tien + tienPhongKyTruoc + tienDien + tienNuoc + dichVu + thuKhac - giamTru;
  const truCoc = Math.min(Math.max(Math.round(o.tru_coc_toi_da || 0), 0), Math.max(canThu, 0));
  const tong = canThu - truCoc;
  return {
    tu_ngay: ph.tu_ngay, den_ngay: ph.den_ngay, so_ngay_o: ph.so_ngay, nguyen_ky: ph.nguyen_ky,
    tien_phong: ph.tien + tienPhongKyTruoc, tien_phong_ky_truoc: tienPhongKyTruoc,
    so_dien: soDien, don_gia_dien: cs.gia_dien, tien_dien: tienDien,
    so_nuoc: soNuoc, don_gia_nuoc: cs.gia_nuoc, tien_nuoc: tienNuoc,
    dich_vu: dichVu, thu_khac: thuKhac, giam_tru: giamTru,
    can_thu: canThu, tru_coc: truCoc, tong_thu: tong
  };
}

/* -------------------------------- QR -------------------------------- */

/** Bỏ dấu tiếng Việt, chỉ giữ chữ-số-khoảng trắng (nội dung chuyển khoản không được có dấu). */
function boDau_(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Mẫu: {PHONG} {CS} {MM} {YY}. d = { phong, cs, ky:'yyyy-MM' } */
function noiDungChuyenKhoan_(mau, d) {
  const p = String(d.ky).split('-');
  const s = String(mau || '{PHONG} {CS} T{MM}')
    .replace(/\{PHONG\}/g, d.phong).replace(/\{CS\}/g, d.cs)
    .replace(/\{MM\}/g, p[1] || '').replace(/\{YY\}/g, (p[0] || '').slice(2));
  return boDau_(s).substring(0, 50);
}

/** Link ảnh QR VietQR (dịch vụ img.vietqr.io). Trả '' nếu cơ sở chưa cấu hình tài khoản. */
function urlVietQR_(o) {
  if (!o.ngan_hang || !o.so_tai_khoan) return '';
  const mau = MAU_QR_HOP_LE.indexOf(o.mau) >= 0 ? o.mau : 'compact2';
  const q = [];
  if (o.so_tien > 0) q.push('amount=' + Math.round(o.so_tien));
  if (o.noi_dung) q.push('addInfo=' + encodeURIComponent(o.noi_dung));
  if (o.ten_tai_khoan) q.push('accountName=' + encodeURIComponent(boDau_(o.ten_tai_khoan).toUpperCase()));
  return 'https://img.vietqr.io/image/' + encodeURIComponent(o.ngan_hang) + '-' + encodeURIComponent(o.so_tai_khoan) +
         '-' + mau + '.png' + (q.length ? '?' + q.join('&') : '');
}

/* ------------------------- ĐỊNH DẠNG / ĐỌC SỐ ------------------------- */

function fmtTien_(n) {
  const s = String(Math.round(Number(n) || 0));
  const neg = s[0] === '-';
  const t = (neg ? s.slice(1) : s).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '-' : '') + t;
}

function doc3_(so, docKhongTram) {
  const ch = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const tram = Math.floor(so / 100), chuc = Math.floor((so % 100) / 10), dv = so % 10;
  const s = [];
  if (tram > 0 || docKhongTram) s.push(ch[tram] + ' trăm');
  if (chuc > 1) {
    s.push(ch[chuc] + ' mươi');
    if (dv === 1) s.push('mốt'); else if (dv === 5) s.push('lăm'); else if (dv > 0) s.push(ch[dv]);
  } else if (chuc === 1) {
    s.push('mười');
    if (dv === 5) s.push('lăm'); else if (dv > 0) s.push(ch[dv]);
  } else if (dv > 0) {
    if (tram > 0 || docKhongTram) s.push('lẻ');
    s.push(ch[dv]);
  }
  return s.join(' ');
}

/** 2800000 → "Hai triệu tám trăm nghìn đồng". Hỗ trợ đến hàng trăm nghìn tỷ. */
function docSoTien_(n) {
  n = Math.round(Number(n) || 0);
  if (n === 0) return 'Không đồng';
  const am = n < 0; n = Math.abs(n);
  const donVi = ['', ' nghìn', ' triệu', ' tỷ', ' nghìn tỷ', ' triệu tỷ'];
  const nhom = [];
  while (n > 0) { nhom.push(n % 1000); n = Math.floor(n / 1000); }
  const parts = [];
  for (let i = nhom.length - 1; i >= 0; i--) {
    if (nhom[i] === 0) continue;
    parts.push(doc3_(nhom[i], i < nhom.length - 1) + donVi[i]);
  }
  let s = parts.join(' ').replace(/\s+/g, ' ').trim();
  s = (am ? 'âm ' : '') + s;
  return s.charAt(0).toUpperCase() + s.slice(1) + ' đồng';
}

/* ------------------------ TRẠNG THÁI HỢP ĐỒNG ------------------------ */

/** hieu_luc | sap_het | qua_han | thanh_ly (tính theo ngày hôm nay) */
function ttHopDong_(hd, homNay, nhacNgay) {
  if (hd.trang_thai !== 'hieu_luc') return hd.trang_thai;
  const conLai = Math.round((ngayParse_(hd.ngay_ket_thuc) - ngayParse_(homNay)) / MS_NGAY);
  if (conLai < 0) return 'qua_han';
  if (conLai <= nhacNgay) return 'sap_het';
  return 'hieu_luc';
}
