/**
 * =====================================================================
 * ApiKhachHopDong.gs — KHÁCH THUÊ & HỢP ĐỒNG   (Bước 3b)
 * =====================================================================
 */

function boNoiBo1_(o) {
  const r = {};
  Object.keys(o).forEach(function (k) { if (k !== '_row') r[k] = o[k]; });
  return r;
}

/** CCCD/SĐT chỉ hiện đầu-cuối cho tài khoản "chỉ xem". */
function anSo_(s) {
  s = chuan_(s);
  return s.length > 4 ? s.substring(0, 2) + new Array(s.length - 2).join('x') + s.substring(s.length - 1) : s;
}

/* =============================== KHÁCH THUÊ =============================== */

function apiKhachDs_(ctx) {
  const ss = ctx.ss();
  const dl = taiDuLieu_(ctx);
  const tvTrongPhamVi = {};
  dl.thanhVien.forEach(function (t) { (tvTrongPhamVi[t.khach_id] = tvTrongPhamVi[t.khach_id] || []).push(t); });
  const daTungO = {};
  docBang_(ss, 'HopDong_ThanhVien').forEach(function (t) { daTungO[t.khach_id] = true; });
  const che = ctx.user.vai_tro === 'chi_xem';

  const ds = dl.khachAll.filter(function (k) { return tvTrongPhamVi[k.id] || !daTungO[k.id]; }).map(function (k) {
    const dangO = hopDongDangO_(dl, k.id);
    const ph = dangO ? dl.phongById[dangO.phong_id] : null;
    const o = boNoiBo1_(k);
    o.cccd_truoc_co = !!k.cccd_truoc_file_id;
    o.cccd_sau_co = !!k.cccd_sau_file_id;
    delete o.cccd_truoc_file_id; delete o.cccd_sau_file_id;
    o.thieu_cccd = !(k.cccd_truoc_file_id && k.cccd_sau_file_id);
    o.dang_o = !!dangO;
    o.hop_dong_id = dangO ? dangO.id : '';
    o.so_hd = dangO ? dangO.so_hd : '';
    o.phong = ph ? tenPhong_(dl, ph.id) : '';
    if (che) { o.cccd = anSo_(o.cccd); o.sdt = anSo_(o.sdt); }
    return o;
  });
  return { khach: ds };
}

function khachHopLe_(p, dl, idHienTai) {
  const du = {
    ho_ten: batBuoc_(p.ho_ten, 'Họ tên', 100),
    cccd: chuan_(p.cccd),
    ngay_cap: ngayHopLe_(p.ngay_cap, 'Ngày cấp CCCD'),
    noi_cap: tuyChon_(p.noi_cap, 'Nơi cấp', 100),
    sdt: sdtHopLe_(p.sdt),
    email: emailHopLe_(p.email),
    ngay_sinh: ngayHopLe_(p.ngay_sinh, 'Ngày sinh'),
    gioi_tinh: chonTrong_(p.gioi_tinh, ['Nam', 'Nữ'], 'Giới tính', ''),
    nghe_nghiep: tuyChon_(p.nghe_nghiep, 'Nghề nghiệp', 60),
    thuong_tru: tuyChon_(p.thuong_tru, 'Nơi thường trú', 200),
    bien_so_xe: tuyChon_(p.bien_so_xe, 'Biển số xe', 30),
    tam_tru_dang_ky: laTrue_(p.tam_tru_dang_ky),
    ghi_chu: tuyChon_(p.ghi_chu, 'Ghi chú', 300)
  };
  if (du.cccd) {
    if (!/^([0-9]{9}|[0-9]{12})$/.test(du.cccd)) throw loi_('DU_LIEU_SAI', 'Số CCCD gồm 12 chữ số (hoặc CMND 9 số).');
    const trung = dl.khachAll.filter(function (k) { return k.cccd === du.cccd && k.id !== idHienTai; })[0];
    if (trung) throw loi_('TRUNG', 'Số CCCD này đã có ở khách "' + trung.ho_ten + '".');
  }
  return du;
}

/** payload: { id?, ho_ten, cccd, ngay_cap, noi_cap, sdt, email, ngay_sinh, gioi_tinh, nghe_nghiep, thuong_tru, bien_so_xe, tam_tru_dang_ky, ghi_chu } */
function apiKhachLuu_(ctx, p) {
  const dl = taiDuLieu_(ctx);
  const id = chuan_(p.id);
  const du = khachHopLe_(p, dl, id);
  if (id) {
    if (!dl.khachAllById[id]) throw khongTimThay_('khách thuê');
    suaDong_(ctx, 'KhachThue', id, du);
    return { id: id };
  }
  return { id: themDong_(ctx, 'KhachThue', du, 'KH') };
}

function apiKhachXoa_(ctx, p) {
  const id = chuan_(p.id);
  const dl = taiDuLieu_(ctx);
  if (!dl.khachAllById[id]) throw khongTimThay_('khách thuê');
  if (docBang_(ctx.ss(), 'HopDong_ThanhVien').some(function (t) { return t.khach_id === id; })) {
    throw loi_('RANG_BUOC', 'Khách đã từng đứng tên/ở trong hợp đồng nên không xoá được.');
  }
  xoaMem_(ctx, 'KhachThue', id);
  return { ok: true };
}

/* ================================ HỢP ĐỒNG ================================ */

function apiHopDongDs_(ctx) {
  const dl = taiDuLieu_(ctx);
  const homNay = homNay_();
  const nhac = cdSo_(dl.caiDat, 'ngay_nhac_het_han', 30);
  const thu = {}, soKy = {}, soTv = {};
  dl.phieuThu.forEach(function (x) {
    thu[x.hop_dong_id] = (thu[x.hop_dong_id] || 0) + (Number(x.tong_thu) || 0) + (Number(x.tru_coc) || 0);
    if (x.loai_phieu === 'thang') soKy[x.hop_dong_id] = (soKy[x.hop_dong_id] || 0) + 1;
  });
  dl.thanhVien.forEach(function (t) { if (!t.ngay_ra) soTv[t.hop_dong_id] = (soTv[t.hop_dong_id] || 0) + 1; });
  return {
    hopDong: dl.hopDong.map(function (h) {
      const ph = dl.phongById[h.phong_id], cs = dl.coSoById[ph.co_so_id], dd = dl.khachAllById[h.dai_dien_khach_id];
      const o = boNoiBo1_(h);
      o.phong_ten = ph.ten_phong; o.co_so_id = cs.id; o.co_so_ma = cs.ma; o.co_so_ten = cs.ten;
      o.dai_dien_ten = dd ? dd.ho_ten : '';
      o.so_tv = soTv[h.id] || 0;
      o.tt = ttHopDong_(h, homNay, nhac);
      o.con_lai_ngay = h.trang_thai === 'hieu_luc' ? Math.round((ngayParse_(h.ngay_ket_thuc) - ngayParse_(homNay)) / MS_NGAY) : null;
      o.da_thu = thu[h.id] || 0;
      o.so_ky_da_thu = soKy[h.id] || 0;
      return o;
    })
  };
}

function apiHopDongChiTiet_(ctx, p) {
  const dl = taiDuLieu_(ctx);
  const hd = dl.hdById[chuan_(p.id)];
  if (!hd) throw khongTimThay_('hợp đồng');
  const che = ctx.user.vai_tro === 'chi_xem';
  const ph = dl.phongById[hd.phong_id], cs = dl.coSoById[ph.co_so_id];
  const thanhVien = dl.thanhVien.filter(function (t) { return t.hop_dong_id === hd.id; }).map(function (t) {
    const k = dl.khachAllById[t.khach_id] || {};
    return {
      khach_id: t.khach_id, ho_ten: k.ho_ten, cccd: che ? anSo_(k.cccd) : k.cccd, sdt: che ? anSo_(k.sdt) : k.sdt,
      la_dai_dien: laTrue_(t.la_dai_dien), ngay_vao: t.ngay_vao, ngay_ra: t.ngay_ra,
      thieu_cccd: !(k.cccd_truoc_file_id && k.cccd_sau_file_id), tam_tru_dang_ky: laTrue_(k.tam_tru_dang_ky)
    };
  });
  const phieu = dl.phieuThu.filter(function (x) { return x.hop_dong_id === hd.id; })
    .sort(function (a, b) { return String(b.ky).localeCompare(String(a.ky)) || String(b.ngay_thu).localeCompare(String(a.ngay_thu)); });
  const homNay = homNay_();
  const o = boNoiBo1_(hd);
  o.tt = ttHopDong_(hd, homNay, cdSo_(dl.caiDat, 'ngay_nhac_het_han', 30));
  o.con_lai_ngay = hd.trang_thai === 'hieu_luc' ? Math.round((ngayParse_(hd.ngay_ket_thuc) - ngayParse_(homNay)) / MS_NGAY) : null;
  return {
    hopDong: o, phong: boNoiBo1_(ph), coSo: { id: cs.id, ma: cs.ma, ten: cs.ten },
    thanhVien: thanhVien, phieuThu: boNoiBo_(phieu)
  };
}

/** Số hợp đồng: theo CaiDat.dinh_dang_so_hd, số thứ tự tăng liên tục toàn nhà trọ (HĐ2603-002, HĐ2607-009...). */
function taoSoHd_(ss, cd) {
  const mau = chuan_(cd.dinh_dang_so_hd) || 'HĐ{YY}{MM}-{SEQ}';
  let max = 0;
  docBang_(ss, 'HopDong', true).forEach(function (h) {
    const m = /(\d+)\s*$/.exec(String(h.so_hd));
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  const nay = homNay_().split('-');
  return mau.replace(/\{YY\}/g, nay[0].slice(2)).replace(/\{MM\}/g, nay[1]).replace(/\{YYYY\}/g, nay[0])
            .replace(/\{SEQ\}/g, ('000' + (max + 1)).slice(-Math.max(3, String(max + 1).length)));
}

function dongChiSo_(phong, hd, ky, loai, dau, cuoi, doi, ngay, nguon, phieuId, ghiChu) {
  return {
    phong_id: phong.id, hop_dong_id: hd.id, ky: ky, loai: loai, chi_so_dau: dau, chi_so_cuoi: cuoi,
    doi_dong_ho: !!doi, chi_so_cuoi_cu: doi ? doi.chi_so_cuoi_cu : '', chi_so_dau_moi: doi ? doi.chi_so_dau_moi : '',
    ngay_ghi: ngay, ghi_chu: ghiChu || '', nguon: nguon, phieu_id: phieuId || ''
  };
}

/**
 * payload: { phong_id, dai_dien_khach_id, thanh_vien_ids:[...], ngay_bat_dau, ngay_ket_thuc, ngay_nhan_phong?,
 *            gia_thue?, tien_coc?, ky_thanh_toan_thang?, so_nguoi?, chi_so_dien_nhan, chi_so_nuoc_nhan,
 *            doi_dong_ho?, mau_hop_dong_id? }
 */
function apiHopDongLap_(ctx, p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = ctx.ss();
    const dl = taiDuLieu_(ctx);
    const cd = dl.caiDat;
    const phong = dl.phongById[chuan_(p.phong_id)];
    if (!phong) throw khongTimThay_('phòng');
    const coSo = dl.coSoById[phong.co_so_id];
    if (laTrue_(phong.bao_tri)) throw loi_('PHONG_BAO_TRI', 'Phòng đang bảo trì, không lập hợp đồng được.');

    const hdAll = docBang_(ss, 'HopDong');
    const dang = hdAll.filter(function (h) { return h.phong_id === phong.id && h.trang_thai === 'hieu_luc'; })[0];
    if (dang) throw loi_('PHONG_DANG_THUE', 'Phòng ' + phong.ten_phong + ' đang có hợp đồng hiệu lực (' + dang.so_hd + '). Hãy thanh lý trước.');

    // Người ở
    const ddId = chuan_(p.dai_dien_khach_id);
    const ids = [];
    (Array.isArray(p.thanh_vien_ids) ? p.thanh_vien_ids : []).concat([ddId]).forEach(function (x) {
      x = chuan_(x);
      if (x && ids.indexOf(x) < 0) ids.push(x);
    });
    if (!ddId || !ids.length) throw loi_('DU_LIEU_SAI', 'Chưa chọn người đại diện hợp đồng.');
    const hdHieuLuc = {};
    hdAll.forEach(function (h) { if (h.trang_thai === 'hieu_luc') hdHieuLuc[h.id] = h; });
    const tvAll = docBang_(ss, 'HopDong_ThanhVien');
    ids.forEach(function (kid) {
      const k = dl.khachAllById[kid];
      if (!k) throw khongTimThay_('khách thuê');
      const o = tvAll.filter(function (t) { return t.khach_id === kid && !t.ngay_ra && hdHieuLuc[t.hop_dong_id]; })[0];
      if (o) throw loi_('KHACH_DANG_O', '"' + k.ho_ten + '" đang ở trong hợp đồng ' + hdHieuLuc[o.hop_dong_id].so_hd + '.');
    });
    const toiDa = Number(phong.toi_da) || 1;
    const soNguoi = soTuyChon_(p.so_nguoi, 'Số người', ids.length, { min: 1 });
    if (soNguoi > toiDa || ids.length > toiDa) throw loi_('VUOT_SO_NGUOI', 'Phòng ' + phong.ten_phong + ' tối đa ' + toiDa + ' người.');

    // Thời hạn, tiền
    const batDau = ngayHopLe_(p.ngay_bat_dau, 'Ngày bắt đầu', true);
    const ketThuc = ngayHopLe_(p.ngay_ket_thuc, 'Ngày kết thúc', true);
    const nhan = ngayHopLe_(p.ngay_nhan_phong, 'Ngày nhận phòng') || batDau;
    if (ngayParse_(ketThuc) <= ngayParse_(batDau)) throw loi_('DU_LIEU_SAI', 'Ngày kết thúc phải sau ngày bắt đầu.');
    if (ngayParse_(nhan) < ngayParse_(batDau) || ngayParse_(nhan) > ngayParse_(ketThuc)) throw loi_('DU_LIEU_SAI', 'Ngày nhận phòng phải nằm trong thời hạn hợp đồng.');
    const gia = soTuyChon_(p.gia_thue, 'Giá thuê', soTien_(phong.gia_thue, 'Giá thuê'), { min: 1 });
    const coc = soTuyChon_(p.tien_coc, 'Tiền cọc', gia * cdSo_(cd, 'tien_coc_so_thang', 1));
    const kyTT = soTuyChon_(p.ky_thanh_toan_thang, 'Kỳ thanh toán', cdSo_(cd, 'ky_thanh_toan_mac_dinh', 1), { min: 1 });
    if (kyTT > 12) throw loi_('DU_LIEU_SAI', 'Kỳ thanh toán tối đa 12 tháng.');

    // Chỉ số khi nhận phòng
    const doi = laTrue_(p.doi_dong_ho);
    const dienNhan = soThuc_(p.chi_so_dien_nhan, 'Chỉ số điện khi nhận phòng');
    const cuaNuoc = coSo.cach_tinh_nuoc === 'm3' || coSo.cach_tinh_nuoc === '' || !coSo.cach_tinh_nuoc;
    const nuocNhan = cuaNuoc ? soThuc_(p.chi_so_nuoc_nhan, 'Chỉ số nước khi nhận phòng') : soTuyChon_(p.chi_so_nuoc_nhan, 'Chỉ số nước', 0);
    const dienCuoiCu = chiSoCuoi_(dl, phong.id, 'dien');
    if (dienCuoiCu !== null && dienNhan < dienCuoiCu && !doi) throw loi_('CHI_SO_SAI', 'Chỉ số điện nhận phòng (' + dienNhan + ') nhỏ hơn chỉ số cuối đã ghi (' + dienCuoiCu + '). Nếu đã thay đồng hồ, hãy chọn "Thay đồng hồ".');
    const nuocCuoiCu = chiSoCuoi_(dl, phong.id, 'nuoc');
    if (cuaNuoc && nuocCuoiCu !== null && nuocNhan < nuocCuoiCu && !doi) throw loi_('CHI_SO_SAI', 'Chỉ số nước nhận phòng (' + nuocNhan + ') nhỏ hơn chỉ số cuối đã ghi (' + nuocCuoiCu + '). Nếu đã thay đồng hồ, hãy chọn "Thay đồng hồ".');

    let mauId = chuan_(p.mau_hop_dong_id);
    if (!mauId) {
      const mau = docBang_(ss, 'MauHopDong');
      const md = mau.filter(function (m) { return laTrue_(m.mac_dinh); })[0] || mau[0];
      mauId = md ? md.id : '';
    }

    const soHd = taoSoHd_(ss, cd);
    const hdId = themDong_(ctx, 'HopDong', {
      so_hd: soHd, phong_id: phong.id, dai_dien_khach_id: ddId, ngay_bat_dau: batDau, ngay_ket_thuc: ketThuc,
      gia_thue: gia, tien_coc: coc, ky_thanh_toan_thang: kyTT, so_nguoi: soNguoi, ngay_nhan_phong: nhan,
      chi_so_dien_nhan: dienNhan, chi_so_nuoc_nhan: nuocNhan, trang_thai: 'hieu_luc',
      mau_hop_dong_id: mauId, nguoi_lap: ctx.user.username
    }, 'HD', true);
    ids.forEach(function (kid) {
      themDong_(ctx, 'HopDong_ThanhVien', { hop_dong_id: hdId, khach_id: kid, la_dai_dien: kid === ddId, ngay_vao: nhan, ngay_ra: '' }, 'TV', true);
    });
    const hd = { id: hdId };
    const ky = nhan.substring(0, 7);
    themDong_(ctx, 'ChiSoDienNuoc', dongChiSo_(phong, hd, ky, 'dien', dienNhan, dienNhan, null, nhan, 'nhan_phong', '', 'Nhận phòng'), 'CN', true);
    if (cuaNuoc || nuocNhan > 0) {
      themDong_(ctx, 'ChiSoDienNuoc', dongChiSo_(phong, hd, ky, 'nuoc', nuocNhan, nuocNhan, null, nhan, 'nhan_phong', '', 'Nhận phòng'), 'CN', true);
    }
    return { id: hdId, so_hd: soHd };
  } finally { lock.releaseLock(); }
}

/**
 * Sửa hợp đồng đang hiệu lực.
 * payload: { id, so_nguoi?, tien_coc?, ky_thanh_toan_thang?, gia_thue?, ngay_ket_thuc?, mau_hop_dong_id?,
 *            dai_dien_khach_id?, thanh_vien_ids?, ngay_thay_doi? }
 * Đổi giá thuê chỉ áp dụng cho các phiếu thu lập SAU đó (phiếu cũ đã lưu giá riêng).
 */
function apiHopDongSua_(ctx, p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = ctx.ss();
    const dl = taiDuLieu_(ctx);
    const hd = dl.hdById[chuan_(p.id)];
    if (!hd) throw khongTimThay_('hợp đồng');
    if (hd.trang_thai !== 'hieu_luc') throw loi_('HD_KHONG_HIEU_LUC', 'Hợp đồng đã thanh lý, không sửa được.');
    const phong = dl.phongById[hd.phong_id];
    const upd = {};
    if (p.gia_thue !== undefined) upd.gia_thue = soTien_(p.gia_thue, 'Giá thuê', { min: 1 });
    if (p.tien_coc !== undefined) upd.tien_coc = soTien_(p.tien_coc, 'Tiền cọc');
    if (p.ky_thanh_toan_thang !== undefined) {
      upd.ky_thanh_toan_thang = soTien_(p.ky_thanh_toan_thang, 'Kỳ thanh toán', { min: 1 });
      if (upd.ky_thanh_toan_thang > 12) throw loi_('DU_LIEU_SAI', 'Kỳ thanh toán tối đa 12 tháng.');
    }
    if (p.ngay_ket_thuc !== undefined) {
      upd.ngay_ket_thuc = ngayHopLe_(p.ngay_ket_thuc, 'Ngày kết thúc', true);
      if (ngayParse_(upd.ngay_ket_thuc) <= ngayParse_(hd.ngay_bat_dau)) throw loi_('DU_LIEU_SAI', 'Ngày kết thúc phải sau ngày bắt đầu.');
    }
    if (p.mau_hop_dong_id !== undefined) upd.mau_hop_dong_id = chuan_(p.mau_hop_dong_id);

    // Thành viên
    const tvHienTai = dl.thanhVien.filter(function (t) { return t.hop_dong_id === hd.id && !t.ngay_ra; });
    let soNguoi = p.so_nguoi !== undefined ? soTien_(p.so_nguoi, 'Số người', { min: 1 }) : undefined;
    let ddId = chuan_(p.dai_dien_khach_id) || hd.dai_dien_khach_id;
    if (Array.isArray(p.thanh_vien_ids)) {
      const ids = [];
      p.thanh_vien_ids.concat([ddId]).forEach(function (x) { x = chuan_(x); if (x && ids.indexOf(x) < 0) ids.push(x); });
      const toiDa = Number(phong.toi_da) || 1;
      if (ids.length > toiDa) throw loi_('VUOT_SO_NGUOI', 'Phòng ' + phong.ten_phong + ' tối đa ' + toiDa + ' người.');
      const homNay = ngayHopLe_(p.ngay_thay_doi, 'Ngày thay đổi') || homNay_();
      const dangO = tvHienTai.map(function (t) { return t.khach_id; });
      ids.forEach(function (kid) {
        if (dangO.indexOf(kid) >= 0) return;
        const k = dl.khachAllById[kid];
        if (!k) throw khongTimThay_('khách thuê');
        const o = hopDongDangO_(dl, kid);
        if (o) throw loi_('KHACH_DANG_O', '"' + k.ho_ten + '" đang ở trong hợp đồng ' + o.so_hd + '.');
        themDong_(ctx, 'HopDong_ThanhVien', { hop_dong_id: hd.id, khach_id: kid, la_dai_dien: kid === ddId, ngay_vao: homNay, ngay_ra: '' }, 'TV', true);
      });
      tvHienTai.forEach(function (t) {
        if (ids.indexOf(t.khach_id) < 0) suaDong_(ctx, 'HopDong_ThanhVien', t.id, { ngay_ra: homNay }, true);
        else if (laTrue_(t.la_dai_dien) !== (t.khach_id === ddId)) suaDong_(ctx, 'HopDong_ThanhVien', t.id, { la_dai_dien: t.khach_id === ddId }, true);
      });
      upd.dai_dien_khach_id = ddId;
      if (soNguoi === undefined) soNguoi = ids.length;
    } else if (p.dai_dien_khach_id !== undefined) {
      if (!tvHienTai.some(function (t) { return t.khach_id === ddId; })) throw loi_('DU_LIEU_SAI', 'Người đại diện phải đang ở trong hợp đồng.');
      tvHienTai.forEach(function (t) { suaDong_(ctx, 'HopDong_ThanhVien', t.id, { la_dai_dien: t.khach_id === ddId }, true); });
      upd.dai_dien_khach_id = ddId;
    }
    if (soNguoi !== undefined) {
      if (soNguoi > (Number(phong.toi_da) || 1)) throw loi_('VUOT_SO_NGUOI', 'Phòng ' + phong.ten_phong + ' tối đa ' + phong.toi_da + ' người.');
      upd.so_nguoi = soNguoi;
    }
    if (Object.keys(upd).length) suaDong_(ctx, 'HopDong', hd.id, upd, true);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/** payload: { id, ngay_ket_thuc, gia_thue? } */
function apiHopDongGiaHan_(ctx, p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const dl = taiDuLieu_(ctx);
    const hd = dl.hdById[chuan_(p.id)];
    if (!hd) throw khongTimThay_('hợp đồng');
    if (hd.trang_thai !== 'hieu_luc') throw loi_('HD_KHONG_HIEU_LUC', 'Hợp đồng đã thanh lý, không gia hạn được.');
    const moi = ngayHopLe_(p.ngay_ket_thuc, 'Ngày kết thúc mới', true);
    if (ngayParse_(moi) <= ngayParse_(hd.ngay_ket_thuc)) throw loi_('DU_LIEU_SAI', 'Ngày kết thúc mới phải sau ngày kết thúc hiện tại (' + ngayVN_(hd.ngay_ket_thuc) + ').');
    const upd = { ngay_ket_thuc: moi };
    if (p.gia_thue !== undefined && p.gia_thue !== '') upd.gia_thue = soTien_(p.gia_thue, 'Giá thuê mới', { min: 1 });
    suaDong_(ctx, 'HopDong', hd.id, upd, true);
    ghiNhatKy_(ctx, 'GIA_HAN', 'HopDong', hd.id, hd.ngay_ket_thuc + ' -> ' + moi + (upd.gia_thue ? ' | giá ' + hd.gia_thue + ' -> ' + upd.gia_thue : ''));
    return { ok: true, ngay_ket_thuc: moi };
  } finally { lock.releaseLock(); }
}

/** Tính tất toán khi trả phòng (dùng cho cả xem trước và lưu). */
function tinhTatToan_(ctx, dl, hd, p) {
  const phong = dl.phongById[hd.phong_id], coSo = dl.coSoById[phong.co_so_id], cd = dl.caiDat;
  const ngayTra = ngayHopLe_(p.ngay_tra_phong, 'Ngày trả phòng', true);
  const nhanMs = ngayParse_(hd.ngay_nhan_phong), traMs = ngayParse_(ngayTra);
  if (traMs < nhanMs) throw loi_('DU_LIEU_SAI', 'Ngày trả phòng không được trước ngày nhận phòng (' + ngayVN_(hd.ngay_nhan_phong) + ').');
  const cheDoKy = cd.ky_thu === 'theo_ngay_vao' ? 'theo_ngay_vao' : 'thang_duong_lich';
  const ky = kyChoNgay_(traMs, nhanMs, cheDoKy);
  const daThuKy = dl.phieuThu.some(function (x) { return x.hop_dong_id === hd.id && x.loai_phieu === 'thang' && x.ky === ky; });
  // Các kỳ TRƯỚC kỳ trả phòng mà chưa có phiếu thu tháng (vd. nhận phòng 22/11 nhưng chưa lập phiếu 11/2026)
  const cheDoDem = cd.tinh_ngay_nhan_tra === 'tinh_ca_hai' ? 'tinh_ca_hai' : 'tinh_nhan_khong_tinh_tra';
  const mauSo = cd.mau_so_ngay_le === 'thuc_te' ? 'thuc_te' : '30';
  const kyChuaLap = [];
  let kyDuyet = kyChoNgay_(nhanMs, nhanMs, cheDoKy), vong = 0;
  while (kyDuyet < ky && vong++ < 60) {
    const co = dl.phieuThu.some(function (x) { return x.hop_dong_id === hd.id && x.loai_phieu === 'thang' && x.ky === kyDuyet; });
    if (!co) {
      const tp = tinhTienPhong_({ gia: Number(hd.gia_thue), ky: kyDuyet, ngayNhan: nhanMs, ngayTra: null, cheDoKy: cheDoKy, cheDoDem: cheDoDem, mauSo: mauSo, lamTron: cdSo_(cd, 'lam_tron', 1000), soThangKy: 1 });
      if (tp.so_ngay > 0) kyChuaLap.push({ ky: kyDuyet, tien: tp.tien, so_ngay: tp.so_ngay, nguyen_ky: tp.nguyen_ky });
    }
    kyDuyet = ymCong_(kyDuyet, 1);
  }
  const gop = laTrue_(p.gop_ky_truoc);
  const tienKyTruoc = gop ? kyChuaLap.reduce(function (s, k) { return s + k.tien; }, 0) : 0;

  const doi = (p.doi_dong_ho && typeof p.doi_dong_ho === 'object') ? p.doi_dong_ho : {};
  const dienDau = chiSoCuoi_(dl, phong.id, 'dien'), nuocDau = chiSoCuoi_(dl, phong.id, 'nuoc');
  const cuaNuoc = coSo.cach_tinh_nuoc === 'm3' || !coSo.cach_tinh_nuoc;
  const truCoc = p.tru_coc === undefined ? true : laTrue_(p.tru_coc);
  const tien = Number(hd.tien_coc) || 0;
  const tinh = tinhPhieu_({
    gia_thue: Number(hd.gia_thue), ky: ky, ngay_nhan: nhanMs, ngay_tra: traMs, che_do_ky: cheDoKy,
    che_do_dem: cd.tinh_ngay_nhan_tra === 'tinh_ca_hai' ? 'tinh_ca_hai' : 'tinh_nhan_khong_tinh_tra',
    mau_so: cd.mau_so_ngay_le === 'thuc_te' ? 'thuc_te' : '30', lam_tron: cdSo_(cd, 'lam_tron', 1000),
    so_thang_ky: 1, so_nguoi: Number(hd.so_nguoi) || 1,
    co_so: { gia_dien: Number(coSo.gia_dien), gia_nuoc: Number(coSo.gia_nuoc), phi_dich_vu: Number(coSo.phi_dich_vu),
             cach_tinh_nuoc: coSo.cach_tinh_nuoc || 'm3', cach_tinh_dich_vu: coSo.cach_tinh_dich_vu || 'phong' },
    dien: { dau: dienDau === null ? hd.chi_so_dien_nhan : dienDau, cuoi: soThuc_(p.chi_so_dien_tra, 'Chỉ số điện khi trả phòng'), doi: doi.dien || null },
    nuoc: cuaNuoc ? { dau: nuocDau === null ? hd.chi_so_nuoc_nhan : nuocDau, cuoi: soThuc_(p.chi_so_nuoc_tra, 'Chỉ số nước khi trả phòng'), doi: doi.nuoc || null } : {},
    dich_vu: (p.dich_vu === undefined || p.dich_vu === '') ? undefined : soTien_(p.dich_vu, 'Phí dịch vụ'),
    thu_khac: soTuyChon_(p.thu_khac, 'Thu khác', 0), giam_tru: soTuyChon_(p.giam_tru, 'Giảm trừ', 0),
    tru_coc_toi_da: truCoc ? tien : 0, bo_qua_tien_phong: daThuKy, tien_phong_them: tienKyTruoc
  });
  const hoanCoc = tien - tinh.tru_coc;
  const hoanTong = hoanCoc + (tinh.tong_thu < 0 ? -tinh.tong_thu : 0);
  return {
    ky: ky, da_thu_ca_ky: daThuKy, ky_chua_lap: kyChuaLap, gop_ky_truoc: gop, tinh: tinh, tien_coc: tien, hoan_coc: hoanCoc, hoan_tra_tong: hoanTong,
    khach_phai_tra: tinh.tong_thu > 0 ? tinh.tong_thu : 0, ngay_tra: ngayTra,
    dien: { dau: dienDau === null ? Number(hd.chi_so_dien_nhan) : dienDau, cuoi: soThuc_(p.chi_so_dien_tra, 'Chỉ số điện khi trả phòng'), doi: doi.dien || null },
    nuoc: cuaNuoc ? { dau: nuocDau === null ? Number(hd.chi_so_nuoc_nhan) : nuocDau, cuoi: soThuc_(p.chi_so_nuoc_tra, 'Chỉ số nước khi trả phòng'), doi: doi.nuoc || null } : null
  };
}

/**
 * Trả phòng / thanh lý hợp đồng. Có xem trước: xem_truoc = true thì chỉ tính, không ghi.
 * payload: { id, ngay_tra_phong, chi_so_dien_tra, chi_so_nuoc_tra, doi_dong_ho?, giam_tru?, thu_khac?, dich_vu?,
 *            tru_coc? (mặc định true: trừ tiền cọc vào khoản khách còn nợ), hinh_thuc?, ly_do?, xem_truoc? }
 */
function apiHopDongThanhLy_(ctx, p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const dl = taiDuLieu_(ctx);
    const hd = dl.hdById[chuan_(p.id)];
    if (!hd) throw khongTimThay_('hợp đồng');
    if (hd.trang_thai !== 'hieu_luc') throw loi_('HD_KHONG_HIEU_LUC', 'Hợp đồng này đã thanh lý.');
    const phong = dl.phongById[hd.phong_id], coSo = dl.coSoById[phong.co_so_id];
    const t = tinhTatToan_(ctx, dl, hd, p);
    const qr = t.khach_phai_tra > 0 ? taoQR_(dl.caiDat, coSo, phong, t.ky, t.khach_phai_tra) : null;
    if (laTrue_(p.xem_truoc)) return { xem_truoc: true, tat_toan: t, qr: qr };

    const hinhThuc = chonTrong_(p.hinh_thuc, ['tien_mat', 'chuyen_khoan'], 'Hình thức', 'tien_mat');
    const ngayThu = ngayHopLe_(p.ngay_thu, 'Ngày thu') || homNay_();
    const x = t.tinh;
    const phieuId = themDong_(ctx, 'PhieuThu', {
      hop_dong_id: hd.id, phong_id: phong.id, co_so_id: coSo.id, ky: t.ky, loai_phieu: 'tra_phong', ngay_thu: ngayThu,
      tu_ngay: x.tu_ngay, den_ngay: x.den_ngay, so_ngay_o: x.so_ngay_o, tien_phong: x.tien_phong,
      dien_dau: t.dien.dau, dien_cuoi: t.dien.cuoi, so_dien: x.so_dien, don_gia_dien: x.don_gia_dien, tien_dien: x.tien_dien,
      nuoc_dau: t.nuoc ? t.nuoc.dau : '', nuoc_cuoi: t.nuoc ? t.nuoc.cuoi : '', so_nuoc: x.so_nuoc, don_gia_nuoc: x.don_gia_nuoc, tien_nuoc: x.tien_nuoc,
      dich_vu: x.dich_vu, thu_khac: x.thu_khac, giam_tru: x.giam_tru, tru_coc: x.tru_coc, tong_thu: x.tong_thu,
      hinh_thuc: hinhThuc, nguoi_thu: ctx.user.username,
      ghi_chu: 'Tất toán trả phòng' + (t.da_thu_ca_ky ? ' (đã thu tiền phòng cả kỳ)' : '') + (t.gop_ky_truoc && t.ky_chua_lap.length ? ' (gồm tiền phòng kỳ ' + t.ky_chua_lap.map(function (k) { return k.ky; }).join(', ') + ')' : '')
    }, 'PT', true);
    themDong_(ctx, 'ChiSoDienNuoc', dongChiSo_(phong, hd, t.ky, 'dien', t.dien.dau, t.dien.cuoi, t.dien.doi, t.ngay_tra, 'tra_phong', phieuId, 'Trả phòng'), 'CN', true);
    if (t.nuoc) themDong_(ctx, 'ChiSoDienNuoc', dongChiSo_(phong, hd, t.ky, 'nuoc', t.nuoc.dau, t.nuoc.cuoi, t.nuoc.doi, t.ngay_tra, 'tra_phong', phieuId, 'Trả phòng'), 'CN', true);
    suaDong_(ctx, 'HopDong', hd.id, {
      trang_thai: 'thanh_ly', ngay_tra_phong: t.ngay_tra, chi_so_dien_tra: t.dien.cuoi, chi_so_nuoc_tra: t.nuoc ? t.nuoc.cuoi : '',
      tien_coc_hoan: t.hoan_tra_tong, ly_do_thanh_ly: tuyChon_(p.ly_do, 'Lý do', 300)
    }, true);
    dl.thanhVien.forEach(function (tv) {
      if (tv.hop_dong_id === hd.id && !tv.ngay_ra) suaDong_(ctx, 'HopDong_ThanhVien', tv.id, { ngay_ra: t.ngay_tra }, true);
    });
    return { xem_truoc: false, phieu_id: phieuId, tat_toan: t, qr: qr };
  } finally { lock.releaseLock(); }
}

/** Xoá hợp đồng lập nhầm: chỉ khi chưa có phiếu thu nào. */
function apiHopDongXoa_(ctx, p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const dl = taiDuLieu_(ctx);
    const hd = dl.hdById[chuan_(p.id)];
    if (!hd) throw khongTimThay_('hợp đồng');
    if (dl.phieuThu.some(function (x) { return x.hop_dong_id === hd.id; })) {
      throw loi_('RANG_BUOC', 'Hợp đồng đã có phiếu thu nên không xoá được. Hãy dùng chức năng thanh lý.');
    }
    dl.thanhVien.forEach(function (t) { if (t.hop_dong_id === hd.id) xoaMem_(ctx, 'HopDong_ThanhVien', t.id, true); });
    dl.chiSo.forEach(function (c) { if (c.hop_dong_id === hd.id) xoaMem_(ctx, 'ChiSoDienNuoc', c.id, true); });
    xoaMem_(ctx, 'HopDong', hd.id, true);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ============================== IN HỢP ĐỒNG ============================== */

const CSS_IN_A4 = '@page{size:A4 portrait;margin:22mm 17mm 22mm 32mm}' +
  'body{font-family:"Times New Roman",Times,serif;font-size:13pt;color:#000;line-height:1.45}' +
  'table{border-collapse:collapse}';

function textCachTinhNuoc_(v) {
  return v === 'dau_nguoi' ? 'tính theo số người ở' : (v === 'khoan' ? 'khoán cố định theo phòng' : 'tính theo số m³ tiêu thụ (chỉ số cuối kỳ trừ chỉ số đầu kỳ)');
}

/** payload: { id, mau_id? } → { html, css, ten_mau }. Frontend hiển thị trong iframe sandbox (không cho chạy script). */
function apiHopDongIn_(ctx, p) {
  const ss = ctx.ss();
  const dl = taiDuLieu_(ctx);
  const hd = dl.hdById[chuan_(p.id)];
  if (!hd) throw khongTimThay_('hợp đồng');
  const phong = dl.phongById[hd.phong_id], cs = dl.coSoById[phong.co_so_id], cd = dl.caiDat;
  const dd = dl.khachAllById[hd.dai_dien_khach_id] || {};
  const mau = docBang_(ss, 'MauHopDong');
  const mauId = chuan_(p.mau_id) || chuan_(hd.mau_hop_dong_id);
  const m = mau.filter(function (x) { return x.id === mauId; })[0] || mau.filter(function (x) { return laTrue_(x.mac_dinh); })[0] || mau[0];
  if (!m) throw loi_('KHONG_TIM_THAY', 'Chưa có mẫu hợp đồng.');

  const ngayLap = String(hd.created_at || '').substring(0, 10) || homNay_();
  const nl = ngayLap.split('-');
  const tv = dl.thanhVien.filter(function (t) { return t.hop_dong_id === hd.id; });
  const bang = '<table style="width:100%;border-collapse:collapse" border="1" cellpadding="5"><tr><th>STT</th><th>Họ và tên</th><th>CCCD số</th><th>Điện thoại</th><th>Ngày vào ở</th></tr>' +
    tv.map(function (t, i) {
      const k = dl.khachAllById[t.khach_id] || {};
      return '<tr><td style="text-align:center">' + (i + 1) + '</td><td>' + escHtml_(k.ho_ten) + (laTrue_(t.la_dai_dien) ? ' (đại diện)' : '') + '</td><td>' +
        escHtml_(k.cccd) + '</td><td>' + escHtml_(k.sdt) + '</td><td>' + escHtml_(ngayVN_(t.ngay_vao)) + '</td></tr>';
    }).join('') + '</table>';

  const raw = {
    dia_danh: cd.dia_danh_ky, ngay: nl[2], thang: nl[1], nam: nl[0], so_hd: hd.so_hd,
    hkd_ten: cd.hkd_ten || cd.ten_don_vi, chu_tro_ten: cd.hkd_nguoi_dai_dien, chu_tro_cccd: cd.chu_tro_cccd,
    chu_tro_ngay_cap: /^\d{4}-\d{2}-\d{2}/.test(cd.chu_tro_ngay_cap || '') ? ngayVN_(cd.chu_tro_ngay_cap) : cd.chu_tro_ngay_cap,
    chu_tro_noi_cap: cd.chu_tro_noi_cap, hkd_dia_chi: cd.hkd_dia_chi || cd.dia_chi, dien_thoai: cd.dien_thoai, email_chu_tro: cd.email_chu_tro,
    khach_ho_ten: dd.ho_ten, khach_ngay_sinh: ngayVN_(dd.ngay_sinh), khach_cccd: dd.cccd, khach_ngay_cap: ngayVN_(dd.ngay_cap),
    khach_noi_cap: dd.noi_cap, khach_thuong_tru: dd.thuong_tru, khach_sdt: dd.sdt, khach_email: dd.email,
    phong_ten: phong.ten_phong, phong_goi: goiPhong_(phong.ten_phong, false), phong_goi_hoa: goiPhong_(phong.ten_phong, true), tang: phong.tang, co_so_ten: cs.ten, co_so_dia_chi: cs.dia_chi,
    phong_dien_tich: phong.dien_tich, toi_da: phong.toi_da, so_nguoi: hd.so_nguoi,
    ngay_bat_dau: ngayVN_(hd.ngay_bat_dau), ngay_ket_thuc: ngayVN_(hd.ngay_ket_thuc),
    so_thang: soThang_(ngayParse_(hd.ngay_bat_dau), ngayParse_(hd.ngay_ket_thuc)),
    gia_thue: fmtTien_(hd.gia_thue), gia_thue_chu: docSoTien_(hd.gia_thue).toLowerCase(),
    tien_coc: fmtTien_(hd.tien_coc), tien_coc_chu: docSoTien_(hd.tien_coc).toLowerCase(),
    ky_thanh_toan: hd.ky_thanh_toan_thang, han_thanh_toan_ngay: cd.han_thanh_toan_ngay,
    gia_dien: fmtTien_(cs.gia_dien), gia_nuoc: fmtTien_(cs.gia_nuoc), cach_tinh_nuoc: textCachTinhNuoc_(cs.cach_tinh_nuoc),
    phi_dich_vu: fmtTien_(cs.phi_dich_vu), ngan_hang: tenNganHang_(cs.ma_ngan_hang), so_tai_khoan: cs.so_tai_khoan, ten_tai_khoan: cs.ten_tai_khoan,
    chi_so_dien_nhan: hd.chi_so_dien_nhan, chi_so_nuoc_nhan: hd.chi_so_nuoc_nhan,
    hd_bao_truoc_ngay: cd.hd_bao_truoc_ngay, hd_gio_yen_tinh: cd.hd_gio_yen_tinh, hd_phat_cham_tra: cd.hd_phat_cham_tra
  };
  const html = String(m.noi_dung).replace(/\{\{(\w+)\}\}/g, function (_, k) {
    if (k === 'danh_sach_thanh_vien') return bang;
    const v = raw[k];
    return (v === undefined || v === null || String(v) === '') ? '.........' : escHtml_(v);
  });
  return { html: lamSachHtml_(html), css: CSS_IN_A4, ten_mau: m.ten_mau, so_hd: hd.so_hd };
}
