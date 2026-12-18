/**
 * =====================================================================
 * ApiThu.gs — PHIẾU THU, THU CHI, SƠ ĐỒ PHÒNG   (Bước 3b)
 * =====================================================================
 */

/* ================================ MÃ QR ================================ */

function taoQR_(cd, coSo, phong, ky, soTien) {
  const noiDung = noiDungChuyenKhoan_(cd.qr_noi_dung, { phong: phong.ten_phong, cs: coSo.ma, ky: ky });
  const url = urlVietQR_({
    ngan_hang: coSo.ma_ngan_hang, so_tai_khoan: coSo.so_tai_khoan, ten_tai_khoan: coSo.ten_tai_khoan,
    so_tien: soTien, noi_dung: noiDung, mau: cd.qr_mau
  });
  return {
    url: url, noi_dung: noiDung, so_tien: soTien, ngan_hang: coSo.ma_ngan_hang,
    so_tai_khoan: coSo.so_tai_khoan, ten_tai_khoan: coSo.ten_tai_khoan, da_cau_hinh: !!url
  };
}

/* ============================ TÍNH PHIẾU THU ============================ */

/**
 * Chuẩn bị + tính 1 phiếu thu tháng (dùng cho xem trước, lập, sửa).
 * payload: { hop_dong_id, ky:'yyyy-MM', dien_cuoi, nuoc_cuoi, doi_dong_ho?:{dien:{..},nuoc:{..}},
 *            dien_dau?/nuoc_dau? (CHỈ quản trị mới được ghi đè), dich_vu?, thu_khac?, giam_tru? }
 * Chỉ số đầu kỳ tự lấy từ chỉ số cuối gần nhất của phòng (khoá, không cho sửa tay).
 */
function chuanBiPhieu_(ctx, dl, p, boQuaPhieuId) {
  const hd = dl.hdById[chuan_(p.hop_dong_id)];
  if (!hd) throw khongTimThay_('hợp đồng');
  if (hd.trang_thai !== 'hieu_luc') throw loi_('HD_KHONG_HIEU_LUC', 'Hợp đồng đã thanh lý, không lập phiếu thu tháng được.');
  const ky = kyHopLe_(p.ky);
  const phong = dl.phongById[hd.phong_id], coSo = dl.coSoById[phong.co_so_id], cd = dl.caiDat;
  if (dl.phieuThu.some(function (x) { return x.hop_dong_id === hd.id && x.loai_phieu === 'thang' && x.ky === ky && x.id !== boQuaPhieuId; })) {
    throw loi_('TRUNG_KY', 'Hợp đồng ' + hd.so_hd + ' đã có phiếu thu kỳ ' + ky + '.');
  }
  const cheDoKy = cd.ky_thu === 'theo_ngay_vao' ? 'theo_ngay_vao' : 'thang_duong_lich';
  const quanTri = ctx.user.vai_tro === 'quan_tri';
  const doi = (p.doi_dong_ho && typeof p.doi_dong_ho === 'object') ? p.doi_dong_ho : {};
  const cuaNuoc = coSo.cach_tinh_nuoc === 'm3' || !coSo.cach_tinh_nuoc;

  let dienDau = chiSoCuoi_(dl, phong.id, 'dien', boQuaPhieuId);
  if (dienDau === null) dienDau = Number(hd.chi_so_dien_nhan);
  if (p.dien_dau !== undefined && p.dien_dau !== '' && Number(p.dien_dau) !== dienDau) {
    if (!quanTri) throw loi_('KHONG_CO_QUYEN', 'Chỉ quản trị mới được sửa chỉ số điện đầu kỳ.');
    dienDau = soThuc_(p.dien_dau, 'Chỉ số điện đầu kỳ');
  }
  let nuocDau = chiSoCuoi_(dl, phong.id, 'nuoc', boQuaPhieuId);
  if (nuocDau === null) nuocDau = Number(hd.chi_so_nuoc_nhan);
  if (cuaNuoc && p.nuoc_dau !== undefined && p.nuoc_dau !== '' && Number(p.nuoc_dau) !== nuocDau) {
    if (!quanTri) throw loi_('KHONG_CO_QUYEN', 'Chỉ quản trị mới được sửa chỉ số nước đầu kỳ.');
    nuocDau = soThuc_(p.nuoc_dau, 'Chỉ số nước đầu kỳ');
  }
  const dienCuoi = soThuc_(p.dien_cuoi, 'Chỉ số điện cuối kỳ');
  const nuocCuoi = cuaNuoc ? soThuc_(p.nuoc_cuoi, 'Chỉ số nước cuối kỳ') : null;

  const tinh = tinhPhieu_({
    gia_thue: Number(hd.gia_thue), ky: ky, ngay_nhan: ngayParse_(hd.ngay_nhan_phong), ngay_tra: null, che_do_ky: cheDoKy,
    che_do_dem: cd.tinh_ngay_nhan_tra === 'tinh_ca_hai' ? 'tinh_ca_hai' : 'tinh_nhan_khong_tinh_tra',
    mau_so: cd.mau_so_ngay_le === 'thuc_te' ? 'thuc_te' : '30', lam_tron: cdSo_(cd, 'lam_tron', 1000),
    so_thang_ky: Number(hd.ky_thanh_toan_thang) || 1, so_nguoi: Number(hd.so_nguoi) || 1,
    co_so: { gia_dien: Number(coSo.gia_dien), gia_nuoc: Number(coSo.gia_nuoc), phi_dich_vu: Number(coSo.phi_dich_vu),
             cach_tinh_nuoc: coSo.cach_tinh_nuoc || 'm3', cach_tinh_dich_vu: coSo.cach_tinh_dich_vu || 'phong' },
    dien: { dau: dienDau, cuoi: dienCuoi, doi: doi.dien || null },
    nuoc: cuaNuoc ? { dau: nuocDau, cuoi: nuocCuoi, doi: doi.nuoc || null } : {},
    dich_vu: (p.dich_vu === undefined || p.dich_vu === '') ? undefined : soTien_(p.dich_vu, 'Phí dịch vụ'),
    thu_khac: soTuyChon_(p.thu_khac, 'Thu khác', 0), giam_tru: soTuyChon_(p.giam_tru, 'Giảm trừ', 0), tru_coc_toi_da: 0
  });
  if (tinh.tong_thu < 0) throw loi_('DU_LIEU_SAI', 'Giảm trừ lớn hơn tổng tiền phải thu.');

  // Cảnh báo (không chặn): tiêu thụ bất thường so với 3 kỳ trước
  const canhBao = [];
  const nBao = Math.max(cdSo_(cd, 'canh_bao_dien_lan', 3), 1);
  const truoc = dl.phieuThu.filter(function (x) { return x.hop_dong_id === hd.id && x.loai_phieu === 'thang' && x.ky < ky && x.id !== boQuaPhieuId; })
    .sort(function (a, b) { return String(b.ky).localeCompare(String(a.ky)); }).slice(0, 3);
  if (truoc.length) {
    const tb = function (f) { return truoc.reduce(function (s, x) { return s + (Number(x[f]) || 0); }, 0) / truoc.length; };
    const tbDien = tb('so_dien');
    if (tbDien > 0 && tinh.so_dien > nBao * tbDien) canhBao.push('Điện kỳ này ' + tinh.so_dien + ' kWh, gấp hơn ' + nBao + ' lần trung bình ' + truoc.length + ' kỳ trước (' + Math.round(tbDien) + ' kWh). Hãy kiểm tra lại chỉ số.');
    if (cuaNuoc) {
      const tbNuoc = tb('so_nuoc');
      if (tbNuoc > 0 && tinh.so_nuoc > nBao * tbNuoc) canhBao.push('Nước kỳ này ' + tinh.so_nuoc + ' m³, gấp hơn ' + nBao + ' lần trung bình ' + truoc.length + ' kỳ trước (' + (Math.round(tbNuoc * 10) / 10) + ' m³). Hãy kiểm tra lại chỉ số.');
    }
  }
  return {
    hd: hd, phong: phong, coSo: coSo, ky: ky, tinh: tinh, canh_bao: canhBao,
    dien: { dau: dienDau, cuoi: dienCuoi, doi: doi.dien || null },
    nuoc: cuaNuoc ? { dau: nuocDau, cuoi: nuocCuoi, doi: doi.nuoc || null } : null
  };
}

/**
 * Khởi tạo form thu tiền: trả chỉ số đầu kỳ, đơn giá, tiền phòng, kỳ gợi ý (kỳ kế tiếp phiếu gần nhất, tối đa tháng hiện tại).
 * payload: { hop_dong_id, ky? }
 */
function apiPhieuThuMoi_(ctx, p) {
  const dl = taiDuLieu_(ctx);
  const hd = dl.hdById[chuan_(p.hop_dong_id)];
  if (!hd) throw khongTimThay_('hợp đồng');
  if (hd.trang_thai !== 'hieu_luc') throw loi_('HD_KHONG_HIEU_LUC', 'Hợp đồng đã thanh lý, không lập phiếu thu tháng được.');
  const phong = dl.phongById[hd.phong_id], coSo = dl.coSoById[phong.co_so_id], cd = dl.caiDat;
  const cheDoKy = cd.ky_thu === 'theo_ngay_vao' ? 'theo_ngay_vao' : 'thang_duong_lich';
  const nhanMs = ngayParse_(hd.ngay_nhan_phong);
  let ky;
  if (chuan_(p.ky)) { ky = kyHopLe_(p.ky); }
  else {
    const da = dl.phieuThu.filter(function (x) { return x.hop_dong_id === hd.id && x.loai_phieu === 'thang'; }).map(function (x) { return x.ky; }).sort();
    ky = da.length ? ymCong_(da[da.length - 1], 1) : kyChoNgay_(nhanMs, nhanMs, cheDoKy);
    const nay = homNay_().substring(0, 7);
    if (ky > nay) ky = nay;
  }
  const daCo = dl.phieuThu.some(function (x) { return x.hop_dong_id === hd.id && x.loai_phieu === 'thang' && x.ky === ky; });
  const tp = tinhTienPhong_({ gia: Number(hd.gia_thue), ky: ky, ngayNhan: nhanMs, ngayTra: null, cheDoKy: cheDoKy,
    cheDoDem: cd.tinh_ngay_nhan_tra === 'tinh_ca_hai' ? 'tinh_ca_hai' : 'tinh_nhan_khong_tinh_tra', mauSo: cd.mau_so_ngay_le === 'thuc_te' ? 'thuc_te' : '30',
    lamTron: cdSo_(cd, 'lam_tron', 1000), soThangKy: Number(hd.ky_thanh_toan_thang) || 1 });
  const cuaNuoc = coSo.cach_tinh_nuoc === 'm3' || !coSo.cach_tinh_nuoc;
  let dienDau = chiSoCuoi_(dl, phong.id, 'dien'); if (dienDau === null) dienDau = Number(hd.chi_so_dien_nhan);
  let nuocDau = chiSoCuoi_(dl, phong.id, 'nuoc'); if (nuocDau === null) nuocDau = Number(hd.chi_so_nuoc_nhan);
  const soNguoi = Number(hd.so_nguoi) || 1;
  const dd = dl.khachAllById[hd.dai_dien_khach_id] || {};
  return {
    hop_dong: { id: hd.id, so_hd: hd.so_hd, phong_ten: phong.ten_phong, co_so_id: coSo.id, co_so_ma: coSo.ma, co_so_ten: coSo.ten, dai_dien_ten: dd.ho_ten || '', gia_thue: Number(hd.gia_thue), so_nguoi: soNguoi, ngay_nhan_phong: hd.ngay_nhan_phong },
    ky: ky, da_co_phieu: daCo, ngoai_thoi_han: tp.so_ngay <= 0,
    tien_phong: { tien: tp.tien, so_ngay: tp.so_ngay, nguyen_ky: tp.nguyen_ky, tu_ngay: tp.tu_ngay, den_ngay: tp.den_ngay },
    dien_dau: dienDau, nuoc_dau: cuaNuoc ? nuocDau : null, cach_tinh_nuoc: coSo.cach_tinh_nuoc || 'm3', cach_tinh_dich_vu: coSo.cach_tinh_dich_vu || 'phong',
    don_gia_dien: Number(coSo.gia_dien), don_gia_nuoc: Number(coSo.gia_nuoc),
    dich_vu_mac_dinh: Math.round(coSo.cach_tinh_dich_vu === 'nguoi' ? Number(coSo.phi_dich_vu) * soNguoi : Number(coSo.phi_dich_vu)),
    co_qr: !!(coSo.ma_ngan_hang && coSo.so_tai_khoan)
  };
}

function apiPhieuThuTinh_(ctx, p) {
  const dl = taiDuLieu_(ctx);
  const c = chuanBiPhieu_(ctx, dl, p, chuan_(p.phieu_id) || null);
  return {
    ky: c.ky, tinh: c.tinh, dien_dau: c.dien.dau, nuoc_dau: c.nuoc ? c.nuoc.dau : null, canh_bao: c.canh_bao,
    qr: c.tinh.tong_thu > 0 ? taoQR_(dl.caiDat, c.coSo, c.phong, c.ky, c.tinh.tong_thu) : null
  };
}

function dongPhieu_(c, loai, hinhThuc, ngayThu, nguoiThu, ghiChu) {
  const x = c.tinh;
  return {
    hop_dong_id: c.hd.id, phong_id: c.phong.id, co_so_id: c.coSo.id, ky: c.ky, loai_phieu: loai, ngay_thu: ngayThu,
    tu_ngay: x.tu_ngay, den_ngay: x.den_ngay, so_ngay_o: x.so_ngay_o, tien_phong: x.tien_phong,
    dien_dau: c.dien.dau, dien_cuoi: c.dien.cuoi, so_dien: x.so_dien, don_gia_dien: x.don_gia_dien, tien_dien: x.tien_dien,
    nuoc_dau: c.nuoc ? c.nuoc.dau : '', nuoc_cuoi: c.nuoc ? c.nuoc.cuoi : '', so_nuoc: x.so_nuoc, don_gia_nuoc: x.don_gia_nuoc, tien_nuoc: x.tien_nuoc,
    dich_vu: x.dich_vu, thu_khac: x.thu_khac, giam_tru: x.giam_tru, tru_coc: x.tru_coc, tong_thu: x.tong_thu,
    hinh_thuc: hinhThuc, nguoi_thu: nguoiThu, ghi_chu: ghiChu
  };
}

function ghiChiSoPhieu_(ctx, c, phieuId, ngay) {
  themDong_(ctx, 'ChiSoDienNuoc', dongChiSo_(c.phong, c.hd, c.ky, 'dien', c.dien.dau, c.dien.cuoi, c.dien.doi, ngay, 'phieu', phieuId, ''), 'CN', true);
  if (c.nuoc) themDong_(ctx, 'ChiSoDienNuoc', dongChiSo_(c.phong, c.hd, c.ky, 'nuoc', c.nuoc.dau, c.nuoc.cuoi, c.nuoc.doi, ngay, 'phieu', phieuId, ''), 'CN', true);
}

/** payload như phieuThu.tinh + { hinh_thuc, ngay_thu?, ghi_chu? } */
function apiPhieuThuLap_(ctx, p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const dl = taiDuLieu_(ctx);
    const c = chuanBiPhieu_(ctx, dl, p, null);
    const hinhThuc = chonTrong_(p.hinh_thuc, ['tien_mat', 'chuyen_khoan'], 'Hình thức thu', 'tien_mat');
    const ngayThu = ngayHopLe_(p.ngay_thu, 'Ngày thu') || homNay_();
    const id = themDong_(ctx, 'PhieuThu', dongPhieu_(c, 'thang', hinhThuc, ngayThu, ctx.user.username, tuyChon_(p.ghi_chu, 'Ghi chú', 300)), 'PT', true);
    ghiChiSoPhieu_(ctx, c, id, ngayThu);
    return {
      id: id, tong_thu: c.tinh.tong_thu, canh_bao: c.canh_bao,
      qr: c.tinh.tong_thu > 0 ? taoQR_(dl.caiDat, c.coSo, c.phong, c.ky, c.tinh.tong_thu) : null
    };
  } finally { lock.releaseLock(); }
}

/** Chỉ phiếu tháng MỚI NHẤT của hợp đồng mới được sửa/xoá (để chuỗi chỉ số đầu-cuối không bị lệch). */
function phieuMoiNhat_(dl, phieu) {
  const ds = dl.phieuThu.filter(function (x) { return x.hop_dong_id === phieu.hop_dong_id; });
  return ds.length && ds[ds.length - 1].id === phieu.id;
}

/** payload: { id, dien_cuoi, nuoc_cuoi, doi_dong_ho?, dich_vu?, thu_khac?, giam_tru?, hinh_thuc?, ngay_thu?, ghi_chu? } — kỳ không đổi được. */
function apiPhieuThuSua_(ctx, p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const dl = taiDuLieu_(ctx);
    const cu = dl.phieuThu.filter(function (x) { return x.id === chuan_(p.id); })[0];
    if (!cu) throw khongTimThay_('phiếu thu');
    if (cu.loai_phieu !== 'thang') throw loi_('RANG_BUOC', 'Phiếu tất toán trả phòng không sửa được.');
    if (!phieuMoiNhat_(dl, cu)) throw loi_('RANG_BUOC', 'Chỉ sửa được phiếu mới nhất của hợp đồng. Hãy xoá các phiếu sau nó trước.');
    const q = Object.assign({}, p, { hop_dong_id: cu.hop_dong_id, ky: cu.ky });
    const c = chuanBiPhieu_(ctx, dl, q, cu.id);
    const d = dongPhieu_(c, 'thang', chonTrong_(p.hinh_thuc, ['tien_mat', 'chuyen_khoan'], 'Hình thức thu', cu.hinh_thuc || 'tien_mat'),
      ngayHopLe_(p.ngay_thu, 'Ngày thu') || cu.ngay_thu, cu.nguoi_thu, p.ghi_chu === undefined ? cu.ghi_chu : tuyChon_(p.ghi_chu, 'Ghi chú', 300));
    suaDong_(ctx, 'PhieuThu', cu.id, d, true);
    dl.chiSo.forEach(function (x) { if (x.phieu_id === cu.id) xoaMem_(ctx, 'ChiSoDienNuoc', x.id, true); });
    ghiChiSoPhieu_(ctx, c, cu.id, d.ngay_thu);
    return {
      id: cu.id, tong_thu: c.tinh.tong_thu, canh_bao: c.canh_bao,
      qr: c.tinh.tong_thu > 0 ? taoQR_(dl.caiDat, c.coSo, c.phong, c.ky, c.tinh.tong_thu) : null
    };
  } finally { lock.releaseLock(); }
}

function apiPhieuThuXoa_(ctx, p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const dl = taiDuLieu_(ctx);
    const cu = dl.phieuThu.filter(function (x) { return x.id === chuan_(p.id); })[0];
    if (!cu) throw khongTimThay_('phiếu thu');
    if (cu.loai_phieu !== 'thang') throw loi_('RANG_BUOC', 'Phiếu tất toán trả phòng không xoá được.');
    if (!phieuMoiNhat_(dl, cu)) throw loi_('RANG_BUOC', 'Chỉ xoá được phiếu mới nhất của hợp đồng.');
    dl.chiSo.forEach(function (x) { if (x.phieu_id === cu.id) xoaMem_(ctx, 'ChiSoDienNuoc', x.id, true); });
    xoaMem_(ctx, 'PhieuThu', cu.id, true);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/** payload: { ky? } hoặc { tu?, den? } (theo ngày thu); mặc định tháng hiện tại. */
function apiPhieuThuDs_(ctx, p) {
  const dl = taiDuLieu_(ctx);
  let loc;
  if (p.tu || p.den) {
    const tu = ngayHopLe_(p.tu, 'Từ ngày') || '0000-00-00', den = ngayHopLe_(p.den, 'Đến ngày') || '9999-99-99';
    loc = function (x) { return String(x.ngay_thu) >= tu && String(x.ngay_thu) <= den; };
  } else {
    const ky = p.ky ? kyHopLe_(p.ky) : homNay_().substring(0, 7);
    loc = function (x) { return x.ky === ky; };
  }
  const csId = chuan_(p.co_so_id);
  const ds = dl.phieuThu.filter(function (x) { return loc(x) && (!csId || x.co_so_id === csId); })
    .sort(function (a, b) { return String(b.ngay_thu).localeCompare(String(a.ngay_thu)); });
  const tong = { so_phieu: ds.length, tien_phong: 0, dien: 0, nuoc: 0, dich_vu: 0, giam_tru: 0, tong_thu: 0 };
  const rows = ds.map(function (x) {
    const hd = dl.hdById[x.hop_dong_id] || {}, ph = dl.phongById[x.phong_id] || {}, cs = dl.coSoById[x.co_so_id] || {};
    const dd = dl.khachAllById[hd.dai_dien_khach_id] || {};
    tong.tien_phong += Number(x.tien_phong) || 0; tong.dien += Number(x.tien_dien) || 0; tong.nuoc += Number(x.tien_nuoc) || 0;
    tong.dich_vu += (Number(x.dich_vu) || 0) + (Number(x.thu_khac) || 0); tong.giam_tru += Number(x.giam_tru) || 0; tong.tong_thu += Number(x.tong_thu) || 0;
    const o = boNoiBo1_(x);
    o.phong_ten = ph.ten_phong; o.co_so_ma = cs.ma; o.co_so_ten = cs.ten; o.so_hd = hd.so_hd; o.dai_dien_ten = dd.ho_ten || '';
    o.moi_nhat = x.loai_phieu === 'thang' && phieuMoiNhat_(dl, x);
    return o;
  });
  return { phieuThu: rows, tong: tong };
}

/** In phiếu thu: trả HTML (hiển thị trong iframe sandbox) kèm mã QR VietQR nếu cơ sở đã cấu hình tài khoản. */
function apiPhieuThuIn_(ctx, p) {
  const dl = taiDuLieu_(ctx);
  const x = dl.phieuThu.filter(function (r) { return r.id === chuan_(p.id); })[0];
  if (!x) throw khongTimThay_('phiếu thu');
  const hd = dl.hdById[x.hop_dong_id] || {}, ph = dl.phongById[x.phong_id] || {}, cs = dl.coSoById[x.co_so_id] || {}, cd = dl.caiDat;
  const dd = dl.khachAllById[hd.dai_dien_khach_id] || {};
  const e = escHtml_;
  const dong = function (ten, giaTri, ghiChu) {
    return '<tr><td>' + e(ten) + '</td><td style="text-align:right">' + e(giaTri) + '</td><td>' + e(ghiChu || '') + '</td></tr>';
  };
  const q = Number(x.tong_thu) > 0 ? taoQR_(cd, cs, ph, x.ky, Number(x.tong_thu)) : null;
  const rows = [];
  rows.push(dong('Tiền phòng', fmtTien_(x.tien_phong), Number(x.so_ngay_o) && x.tu_ngay ? ngayVN_(x.tu_ngay) + ' – ' + ngayVN_(x.den_ngay) + ' (' + x.so_ngay_o + ' ngày)' : ''));
  rows.push(dong('Tiền điện', fmtTien_(x.tien_dien), x.dien_dau + ' → ' + x.dien_cuoi + ' = ' + x.so_dien + ' kWh × ' + fmtTien_(x.don_gia_dien)));
  rows.push(dong('Tiền nước', fmtTien_(x.tien_nuoc), x.nuoc_dau !== '' ? x.nuoc_dau + ' → ' + x.nuoc_cuoi + ' = ' + x.so_nuoc + ' × ' + fmtTien_(x.don_gia_nuoc) : ''));
  rows.push(dong('Phí dịch vụ', fmtTien_(x.dich_vu), ''));
  if (Number(x.thu_khac)) rows.push(dong('Thu khác', fmtTien_(x.thu_khac), ''));
  if (Number(x.giam_tru)) rows.push(dong('Giảm trừ', '-' + fmtTien_(x.giam_tru), ''));
  if (Number(x.tru_coc)) rows.push(dong('Trừ tiền cọc', '-' + fmtTien_(x.tru_coc), ''));
  const html =
    '<div style="text-align:center"><b>' + e(cd.hkd_ten || cd.ten_don_vi) + '</b><br>' + e(cd.hkd_dia_chi || cd.dia_chi) + (cd.dien_thoai ? ' – ĐT: ' + e(cd.dien_thoai) : '') + '</div>' +
    '<h2 style="text-align:center;margin:12px 0 2px">' + (x.loai_phieu === 'tra_phong' ? 'PHIẾU TẤT TOÁN TRẢ PHÒNG' : 'PHIẾU THU TIỀN PHÒNG') + '</h2>' +
    '<p style="text-align:center;margin:0 0 10px">Kỳ ' + e(String(x.ky).split('-')[1] + '/' + String(x.ky).split('-')[0]) + ' – Ngày thu: ' + e(ngayVN_(x.ngay_thu)) + '</p>' +
    '<p>Khách thuê: <b>' + e(dd.ho_ten) + '</b><br>Phòng: <b>' + e(ph.ten_phong) + '</b> – ' + e(cs.ten) + '<br>Hợp đồng: ' + e(hd.so_hd) + '</p>' +
    '<table style="width:100%" border="1" cellpadding="5">' + rows.join('') +
    '<tr><td><b>TỔNG CỘNG</b></td><td style="text-align:right"><b>' + e(fmtTien_(x.tong_thu)) + '</b></td><td>' + e(Number(x.tong_thu) >= 0 ? docSoTien_(x.tong_thu) : 'Hoàn lại cho khách: ' + docSoTien_(-Number(x.tong_thu))) + '</td></tr></table>' +
    (q && q.url ? '<div style="margin-top:12px;text-align:center"><img src="' + e(q.url) + '" alt="QR thanh toán" style="width:200px"><br><small>Quét mã để thanh toán – nội dung: ' + e(q.noi_dung) + '</small></div>' : '') +
    '<table style="width:100%;text-align:center;margin-top:18px"><tr><td><b>Người nộp tiền</b><br><i>(Ký, ghi rõ họ tên)</i></td><td><b>Người thu tiền</b><br><i>(Ký, ghi rõ họ tên)</i><br><br><br>' + e(x.nguoi_thu) + '</td></tr></table>';
  return { html: html, css: CSS_IN_A4, so_hd: hd.so_hd };
}

/* ================================= THU CHI ================================= */

function chuanThuChi_(ctx, dl, p, idHienTai, cu) {
  const loai = chonTrong_(p.loai, ['thu', 'chi'], 'Loại');
  const danhMuc = batBuoc_(p.danh_muc, 'Danh mục', 60);
  const dm = docBang_(ctx.ss(), 'DanhMuc').filter(function (d) { return d.loai === loai && d.ten === danhMuc; })[0];
  const giuNguyen = cu && cu.loai === loai && cu.danh_muc === danhMuc;
  if (!dm || (!laTrue_(dm.hoat_dong) && !giuNguyen)) throw loi_('DU_LIEU_SAI', 'Danh mục "' + danhMuc + '" không hợp lệ hoặc đã tắt.');
  const cs = chuan_(p.co_so_id) || CHUNG;
  if (cs === CHUNG) {
    if (ctx.user.pham_vi.length) throw loi_('KHONG_CO_QUYEN', 'Tài khoản bị giới hạn phạm vi không ghi được khoản chung.');
  } else if (!dl.coSoById[cs]) throw khongTimThay_('cơ sở');
  const chungTu = chuan_(p.chung_tu_link);
  if (chungTu && !/^https:\/\/[^\s"'<>]{1,490}$/.test(chungTu)) throw loi_('DU_LIEU_SAI', 'Link chứng từ phải bắt đầu bằng https://');
  const du = {
    ngay: ngayHopLe_(p.ngay, 'Ngày', true), loai: loai, danh_muc: danhMuc, co_so_id: cs,
    noi_dung: batBuoc_(p.noi_dung, 'Nội dung', 200), nguoi_nop_nhan: tuyChon_(p.nguoi_nop_nhan, 'Người nộp/nhận', 100),
    so_tien: soTien_(p.so_tien, 'Số tiền', { min: 1 }),
    hinh_thuc: chonTrong_(p.hinh_thuc, ['tien_mat', 'chuyen_khoan'], 'Hình thức', 'tien_mat'), chung_tu_link: chungTu
  };
  const trung = dl.thuChi.filter(function (x) {
    return x.id !== idHienTai && x.ngay === du.ngay && x.loai === du.loai && x.danh_muc === du.danh_muc && x.co_so_id === du.co_so_id && Number(x.so_tien) === du.so_tien;
  })[0];
  if (trung && !laTrue_(p.chap_nhan_trung)) {
    throw loi_('TRUNG_KHOAN', 'Đã có khoản cùng ngày, loại, danh mục, cơ sở và số tiền (' + trung.noi_dung + '). Nếu đúng là khoản khác, hãy xác nhận để lưu.');
  }
  return du;
}

function apiThuChiThem_(ctx, p) {
  const dl = taiDuLieu_(ctx);
  const du = chuanThuChi_(ctx, dl, p, '', null);
  du.nguoi_tao = ctx.user.username;
  return { id: themDong_(ctx, 'ThuChi', du, 'TC') };
}

function apiThuChiSua_(ctx, p) {
  const dl = taiDuLieu_(ctx);
  const cu = dl.thuChi.filter(function (x) { return x.id === chuan_(p.id); })[0];
  if (!cu) throw khongTimThay_('khoản thu chi');
  const du = chuanThuChi_(ctx, dl, p, cu.id, cu);
  suaDong_(ctx, 'ThuChi', cu.id, du);
  return { id: cu.id };
}

function apiThuChiXoa_(ctx, p) {
  const dl = taiDuLieu_(ctx);
  const cu = dl.thuChi.filter(function (x) { return x.id === chuan_(p.id); })[0];
  if (!cu) throw khongTimThay_('khoản thu chi');
  xoaMem_(ctx, 'ThuChi', cu.id);
  return { ok: true };
}

/** payload: { tu?, den?, co_so_id?, loai? } — mặc định tháng hiện tại. */
function apiThuChiDs_(ctx, p) {
  const dl = taiDuLieu_(ctx);
  const nay = homNay_(), y = +nay.substring(0, 4), m = +nay.substring(5, 7);
  const tu = ngayHopLe_(p.tu, 'Từ ngày') || ngayStr_(Date.UTC(y, m - 1, 1));
  const den = ngayHopLe_(p.den, 'Đến ngày') || ngayStr_(Date.UTC(y, m, 0));
  const csId = chuan_(p.co_so_id), loai = chuan_(p.loai);
  const ds = dl.thuChi.filter(function (x) {
    return x.ngay >= tu && x.ngay <= den && (!csId || x.co_so_id === csId) && (!loai || x.loai === loai);
  }).sort(function (a, b) { return String(b.ngay).localeCompare(String(a.ngay)); });
  const tong = { thu: 0, chi: 0, so_khoan_thu: 0, so_khoan_chi: 0 };
  const theoDm = {};
  ds.forEach(function (x) {
    const t = Number(x.so_tien) || 0;
    if (x.loai === 'thu') { tong.thu += t; tong.so_khoan_thu++; } else { tong.chi += t; tong.so_khoan_chi++; theoDm[x.danh_muc] = (theoDm[x.danh_muc] || 0) + t; }
  });
  let nhieu = null;
  Object.keys(theoDm).forEach(function (k) { if (!nhieu || theoDm[k] > nhieu.so_tien) nhieu = { danh_muc: k, so_tien: theoDm[k], ty_le: tong.chi ? Math.round(theoDm[k] / tong.chi * 100) : 0 }; });
  return {
    tu: tu, den: den,
    thuChi: ds.map(function (x) {
      const o = boNoiBo1_(x), cs = dl.coSoById[x.co_so_id];
      o.co_so_ma = cs ? cs.ma : ''; o.co_so_ten = cs ? cs.ten : 'Chung';
      return o;
    }),
    tong: { thu: tong.thu, chi: tong.chi, chenh_lech: tong.thu - tong.chi, so_khoan_thu: tong.so_khoan_thu, so_khoan_chi: tong.so_khoan_chi, chi_nhieu_nhat: nhieu }
  };
}

/* =============================== SƠ ĐỒ PHÒNG =============================== */

/** payload: { ky? } — kỳ để tính "chưa thu" (mặc định tháng hiện tại). */
function apiSoDo_(ctx, p) {
  const dl = taiDuLieu_(ctx);
  const homNay = homNay_();
  const ky = p.ky ? kyHopLe_(p.ky) : homNay.substring(0, 7);
  const cuoiKy = ngayStr_(Date.UTC(+ky.substring(0, 4), +ky.substring(5, 7), 0));
  const nhac = cdSo_(dl.caiDat, 'ngay_nhac_het_han', 30);
  const hdTheoPhong = {};
  dl.hopDong.forEach(function (h) { if (h.trang_thai === 'hieu_luc') hdTheoPhong[h.phong_id] = h; });
  const daThu = {};
  dl.phieuThu.forEach(function (x) { if (x.loai_phieu === 'thang' && x.ky === ky) daThu[x.hop_dong_id] = true; });
  const soTv = {};
  dl.thanhVien.forEach(function (t) { if (!t.ngay_ra) soTv[t.hop_dong_id] = (soTv[t.hop_dong_id] || 0) + 1; });

  const tong = { tong: 0, trong: 0, dang_thue: 0, sap_het: 0, qua_han: 0, bao_tri: 0, chua_thu: 0 };
  const coSo = dl.coSo.slice().sort(function (a, b) { return String(a.ma).localeCompare(String(b.ma)); }).map(function (cs) {
    const ph = dl.phong.filter(function (x) { return x.co_so_id === cs.id; })
      .sort(function (a, b) { return String(a.tang).localeCompare(String(b.tang)) || String(a.ten_phong).localeCompare(String(b.ten_phong), 'vi', { numeric: true }); });
    let dem = 0, thue = 0, baoTri = 0;
    const phong = ph.map(function (x) {
      const hd = hdTheoPhong[x.id];
      let tt = 'trong';
      if (laTrue_(x.bao_tri) && !hd) tt = 'bao_tri';
      else if (hd) { const s = ttHopDong_(hd, homNay, nhac); tt = s === 'hieu_luc' ? 'dang_thue' : s; }
      const chuaThu = !!hd && !daThu[hd.id] && String(hd.ngay_nhan_phong) <= cuoiKy;
      dem++; if (tt === 'bao_tri') baoTri++; if (hd) thue++;
      tong.tong++; tong[tt]++; if (chuaThu) tong.chua_thu++;
      const dd = hd ? (dl.khachAllById[hd.dai_dien_khach_id] || {}) : {};
      return {
        id: x.id, ten_phong: x.ten_phong, tang: x.tang, gia_thue: x.gia_thue, dien_tich: x.dien_tich, toi_da: x.toi_da, ghi_chu: x.ghi_chu,
        trang_thai: tt, chua_thu: chuaThu,
        hop_dong: hd ? {
          id: hd.id, so_hd: hd.so_hd, dai_dien_ten: dd.ho_ten || '', so_nguoi: soTv[hd.id] || 0, so_nguoi_hd: hd.so_nguoi,
          ngay_ket_thuc: hd.ngay_ket_thuc, con_lai_ngay: Math.round((ngayParse_(hd.ngay_ket_thuc) - ngayParse_(homNay)) / MS_NGAY)
        } : null
      };
    });
    const mau = dem - baoTri;
    return { id: cs.id, ma: cs.ma, ten: cs.ten, dia_chi: cs.dia_chi, so_phong: dem, dang_thue: thue, bao_tri: baoTri, lap_day: mau > 0 ? Math.round(thue / mau * 100) : 0, phong: phong };
  });
  return { ky: ky, tong: tong, coSo: coSo };
}
