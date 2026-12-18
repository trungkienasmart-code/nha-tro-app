/**
 * =====================================================================
 * Routes.gs — DANH SÁCH API NGHIỆP VỤ   (Bước 3b)
 * ---------------------------------------------------------------------
 * Mỗi dòng: 'tên.hành_động': { auth, quyen: <nhóm quyền trong QUYEN (Auth.gs)>, ghi: true nếu là thao tác ghi, fn }
 *  - quyen quyết định vai trò nào được gọi.
 *  - ghi: true  → bị chặn (mã CHI_DOC) khi gói đã quá ân hạn. Đọc/xuất dữ liệu vẫn dùng được.
 * Thêm API mới: viết hàm apiXxx_(ctx, payload) rồi thêm 1 dòng ở đây.
 * =====================================================================
 */
function hanhDongNghiepVu_() {
  return {
    // --- Tổng quan / sơ đồ
    'soDo':                  { auth: true, quyen: 'xem',          fn: apiSoDo_ },

    // --- Cơ sở & phòng
    'coSo.luu':              { auth: true, quyen: 'co_so_ghi',    ghi: true, fn: apiCoSoLuu_ },
    'coSo.xoa':              { auth: true, quyen: 'co_so_ghi',    ghi: true, fn: apiCoSoXoa_ },

    // --- Khách thuê
    'khach.ds':              { auth: true, quyen: 'xem',          fn: apiKhachDs_ },
    'khach.luu':             { auth: true, quyen: 'khach_ghi',    ghi: true, fn: apiKhachLuu_ },
    'khach.xoa':             { auth: true, quyen: 'hop_dong_ghi', ghi: true, fn: apiKhachXoa_ },

    // --- Hợp đồng
    'hopDong.ds':            { auth: true, quyen: 'xem',          fn: apiHopDongDs_ },
    'hopDong.chiTiet':       { auth: true, quyen: 'xem',          fn: apiHopDongChiTiet_ },
    'hopDong.lap':           { auth: true, quyen: 'hop_dong_ghi', ghi: true, fn: apiHopDongLap_ },
    'hopDong.sua':           { auth: true, quyen: 'hop_dong_ghi', ghi: true, fn: apiHopDongSua_ },
    'hopDong.giaHan':        { auth: true, quyen: 'hop_dong_ghi', ghi: true, fn: apiHopDongGiaHan_ },
    'hopDong.thanhLy':       { auth: true, quyen: 'hop_dong_ghi', ghi: true, fn: apiHopDongThanhLy_ },
    'hopDong.xoa':           { auth: true, quyen: 'hop_dong_ghi', ghi: true, fn: apiHopDongXoa_ },
    'hopDong.in':            { auth: true, quyen: 'xem',          fn: apiHopDongIn_ },

    // --- Thu tiền (phiếu thu)
    'phieuThu.ds':           { auth: true, quyen: 'xem',           fn: apiPhieuThuDs_ },
    'phieuThu.moi':          { auth: true, quyen: 'phieu_thu_lap', fn: apiPhieuThuMoi_ },
    'phieuThu.tinh':         { auth: true, quyen: 'phieu_thu_lap', fn: apiPhieuThuTinh_ },
    'phieuThu.lap':          { auth: true, quyen: 'phieu_thu_lap', ghi: true, fn: apiPhieuThuLap_ },
    'phieuThu.sua':          { auth: true, quyen: 'phieu_thu_sua', ghi: true, fn: apiPhieuThuSua_ },
    'phieuThu.xoa':          { auth: true, quyen: 'phieu_thu_sua', ghi: true, fn: apiPhieuThuXoa_ },
    'phieuThu.in':           { auth: true, quyen: 'xem',           fn: apiPhieuThuIn_ },

    // --- Thu chi
    'thuChi.ds':             { auth: true, quyen: 'xem',          fn: apiThuChiDs_ },
    'thuChi.them':           { auth: true, quyen: 'thu_chi_them', ghi: true, fn: apiThuChiThem_ },
    'thuChi.sua':            { auth: true, quyen: 'thu_chi_sua',  ghi: true, fn: apiThuChiSua_ },
    'thuChi.xoa':            { auth: true, quyen: 'thu_chi_sua',  ghi: true, fn: apiThuChiXoa_ },

    // --- Tổng quan, thông báo, báo cáo, S1a, tìm kiếm
    'tongQuan':              { auth: true, quyen: 'xem',          fn: apiTongQuan_ },
    'thongBao':              { auth: true, quyen: 'xem',          fn: apiThongBao_ },
    'baoCao':                { auth: true, quyen: 'xem',          fn: apiBaoCao_ },
    's1a.lay':               { auth: true, quyen: 's1a',          fn: apiS1aLay_ },
    'timKiem':               { auth: true, quyen: 'xem',          fn: apiTimKiem_ },

    // --- Tệp: ảnh CCCD, tệp hợp đồng, giấy tờ (tài khoản chỉ xem không dùng được)
    'tep.ds':                { auth: true, quyen: 'khach_ghi',    fn: apiTepDs_ },
    'tep.lay':               { auth: true, quyen: 'khach_ghi',    fn: apiTepLay_ },
    'tep.taiLen':            { auth: true, quyen: 'khach_ghi',    ghi: true, fn: apiTepTaiLen_ },
    'tep.themLink':          { auth: true, quyen: 'khach_ghi',    ghi: true, fn: apiTepThemLink_ },
    'tep.xoa':               { auth: true, quyen: 'khach_ghi',    ghi: true, fn: apiTepXoa_ },

    // --- Cài đặt, danh mục, mẫu hợp đồng
    'caiDat.luu':            { auth: true, quyen: 'cai_dat',      ghi: true, fn: apiCaiDatLuu_ },
    'danhMuc.luu':           { auth: true, quyen: 'cai_dat',      ghi: true, fn: apiDanhMucLuu_ },
    'mauHopDong.ds':         { auth: true, quyen: 'xem',          fn: apiMauHopDongDs_ },
    'mauHopDong.luu':        { auth: true, quyen: 'cai_dat',      ghi: true, fn: apiMauHopDongLuu_ },

    // --- Người dùng (ghi vào file master; vẫn dùng được khi gói ở chế độ chỉ đọc để khôi phục tài khoản)
    'nguoiDung.ds':          { auth: true, quyen: 'nguoi_dung',   fn: apiNguoiDungDs_ },
    'nguoiDung.luu':         { auth: true, quyen: 'nguoi_dung',   fn: apiNguoiDungLuu_ },
    'nguoiDung.datLaiMatKhau': { auth: true, quyen: 'nguoi_dung', fn: apiNguoiDungDatLaiMK_ }
  };
}
