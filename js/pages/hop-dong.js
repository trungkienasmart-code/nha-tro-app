/* hop-dong.js — Hợp đồng: danh sách, chi tiết, lập mới, sửa, gia hạn, thanh lý (xem trước tất toán), tệp scan, in */
(function (NT) {
  const { ref, reactive, computed, watch, onMounted } = Vue;
  const U = NT.util;
  NT.pages = NT.pages || {};
  const PAGE = 15;
  const so = function (v) { return v === '' || v === null || v === undefined ? NaN : Number(v); };

  /* Ô chọn khách có tìm kiếm + "Thêm khách mới" */
  const KhachPicker = {
    props: { options: Array, loaiTru: Array, placeholder: String },
    emits: ['chon', 'tao'],
    setup(props, ctx) {
      const q = ref(''), mo = ref(false);
      const kq = computed(function () {
        const qn = U.boDau(q.value.trim()), ex = props.loaiTru || [];
        return (props.options || []).filter(function (k) { return ex.indexOf(k.id) < 0 && (!qn || U.boDau(k.ho_ten + ' ' + k.cccd + ' ' + k.sdt).indexOf(qn) >= 0); }).slice(0, 8);
      });
      function chon(k) { ctx.emit('chon', k); q.value = ''; mo.value = false; }
      function tao() { const t = q.value; q.value = ''; mo.value = false; ctx.emit('tao', t); }
      return { q, mo, kq, chon, tao };
    },
    template: `
      <div class="picker">
        <input class="inp" v-model="q" :placeholder="placeholder || 'Tìm khách theo tên, CCCD, SĐT...'" autocomplete="off" @focus="mo = true" @input="mo = true" @blur="mo = false">
        <div v-if="mo" class="dropdown picker-dd">
          <div v-for="k in kq" :key="k.id" class="dd-item" @mousedown.prevent="chon(k)"><nt-icon name="user" :size="15" /><div class="grow"><b>{{ k.ho_ten }}</b><div class="muted sm">{{ k.cccd }} {{ k.sdt }}</div></div></div>
          <div v-if="!kq.length" class="muted sm" style="padding:10px 12px">Không có khách phù hợp (khách đang ở phòng khác không hiện ở đây).</div>
          <div class="dd-item" style="border-top:1px solid var(--line-2)" @mousedown.prevent="tao"><nt-icon name="user-plus" :size="15" /><b>Thêm khách mới</b></div>
        </div>
      </div>`
  };

  NT.pages.HopDong = {
    components: { KhachPicker: KhachPicker },
    setup() {
      const S = NT.store, st = S.state, route = NT.route;
      const ds = ref(null), loi = ref(''), dang = ref(false);
      const tim = ref(route.query.q || ''), locCs = ref(''), locTt = ref(''), trang = ref(1);
      const ct = ref(null), dangCt = ref(false), tepHd = ref([]), dangTep = ref(false), fTep = ref(null);
      const lap = ref(null), sua = ref(null), gh = ref(null), tl = ref(null), pr = ref(null), kn = ref(null), lk = ref(null), xemAnh = ref(null);
      const khachList = ref([]), soDo = ref(null), mauList = ref([]), frame = ref(null);

      const ghi = computed(function () { return S.coTheGhi('hop_dong_ghi'); });
      const xemTep = computed(function () { return S.quyen('khach_ghi'); });
      const coSoList = computed(function () { return st.boot ? st.boot.coSo : []; });

      async function tai() {
        loi.value = ''; dang.value = !ds.value;
        try { ds.value = (await NT.api.call('hopDong.ds')).hopDong; } catch (e) { loi.value = e.message; } finally { dang.value = false; }
      }
      async function lamMoiSauDoi() { await tai(); S.taiThongKe().catch(function () {}); }

      /* Liên kết: ?lap=1[&phong=ID] mở form lập; ?id=ID mở chi tiết; ?q=... điền ô tìm */
      function xuLyLienKet() {
        const q = route.query;
        if (q.lap === '1' && ghi.value) { moLap(q.phong || ''); } else if (q.id && ds.value) {
          const h = ds.value.filter(function (x) { return x.id === q.id; })[0];
          if (h) moChiTiet(h);
        }
        if (q.lap === '1' || q.id) { try { history.replaceState(null, '', '#/hop-dong'); } catch (e) {} route.query = {}; }
      }
      onMounted(function () { tai().then(xuLyLienKet); });
      watch(function () { return st.refreshKey; }, tai);
      watch(function () { return route.query.lap + '|' + route.query.id; }, function () { if (ds.value) xuLyLienKet(); });
      watch(function () { return route.query.q; }, function (v) { if (v !== undefined) { tim.value = v; trang.value = 1; } });
      watch([tim, locCs, locTt], function () { trang.value = 1; });

      const danhSach = computed(function () {
        const qn = U.boDau(tim.value.trim());
        return (ds.value || []).filter(function (h) {
          if (locCs.value && h.co_so_id !== locCs.value) return false;
          if (locTt.value && h.tt !== locTt.value) return false;
          return !qn || U.boDau([h.so_hd, h.phong_ten, h.co_so_ma, h.dai_dien_ten].join(' ')).indexOf(qn) >= 0;
        }).sort(function (a, b) { return String(b.so_hd).localeCompare(String(a.so_hd)); });
      });
      const soTrang = computed(function () { return Math.max(1, Math.ceil(danhSach.value.length / PAGE)); });
      const hang = computed(function () { const t = Math.min(trang.value, soTrang.value); return danhSach.value.slice((t - 1) * PAGE, t * PAGE); });
      const cacTrang = computed(function () { const n = soTrang.value, t = Math.min(trang.value, n), r = []; for (let i = Math.max(1, t - 2); i <= Math.min(n, t + 2); i++) r.push(i); return r; });
      const thongKe = computed(function () {
        const a = ds.value || [], hl = a.filter(function (h) { return h.trang_thai === 'hieu_luc'; });
        return { tong: a.length, hl: hl.length, coc: hl.reduce(function (s, h) { return s + (Number(h.tien_coc) || 0); }, 0) };
      });

      /* ------------------------ chi tiết ------------------------ */
      async function napCt(id) {
        dangCt.value = true; tepHd.value = [];
        try {
          ct.value = await NT.api.call('hopDong.chiTiet', { id: id });
          if (xemTep.value) tepHd.value = (await NT.api.call('tep.ds', { doi_tuong: 'hop_dong', doi_tuong_id: id })).tep;
        } catch (e) { S.loi(e); if (!ct.value) ct.value = null; } finally { dangCt.value = false; }
      }
      function moChiTiet(h) { ct.value = null; napCt(h.id); dangCt.value = true; }
      function dongCt() { ct.value = null; tepHd.value = []; }
      const hd = computed(function () { return ct.value ? ct.value.hopDong : null; });
      const tienDo = computed(function () {
        if (!hd.value) return { pct: 0, txt: '' };
        const tong = U.soNgay(hd.value.ngay_bat_dau, hd.value.ngay_ket_thuc), qua = U.soNgay(hd.value.ngay_bat_dau, U.homNay());
        const pct = tong > 0 ? Math.max(0, Math.min(100, Math.round(qua / tong * 100))) : 0;
        return { pct: pct, txt: 'Đã qua ' + pct + '% thời hạn' };
      });
      const daThu = computed(function () { return ct.value ? ct.value.phieuThu.reduce(function (s, x) { return s + (Number(x.tong_thu) || 0) + (Number(x.tru_coc) || 0); }, 0) : 0; });
      const thanhVienDangO = computed(function () { return ct.value ? ct.value.thanhVien.filter(function (t) { return !t.ngay_ra; }) : []; });
      const dangHieuLuc = computed(function () { return hd.value && hd.value.trang_thai === 'hieu_luc'; });
      const daiDienTen = computed(function () { const t = ct.value ? ct.value.thanhVien.filter(function (x) { return x.la_dai_dien; })[0] : null; return t ? t.ho_ten : ''; });

      /* ------------------------ dữ liệu cho các form ------------------------ */
      async function napDuLieuForm(canMau) {
        const [k, d, m] = await Promise.all([
          NT.api.call('khach.ds'), NT.api.call('soDo'), canMau ? NT.api.call('mauHopDong.ds') : Promise.resolve(null)
        ]);
        khachList.value = k.khach; soDo.value = d; if (m) mauList.value = m.mau;
      }
      const khachRanh = computed(function () { return khachList.value.filter(function (k) { return !k.dang_o; }); });
      const phongTrong = computed(function () {
        if (!soDo.value) return [];
        return soDo.value.coSo.map(function (c) { return { cs: c, phong: c.phong.filter(function (p) { return p.trang_thai === 'trong'; }) }; }).filter(function (g) { return g.phong.length; });
      });
      function timPhong(id) {
        if (!soDo.value) return null;
        for (let i = 0; i < soDo.value.coSo.length; i++) { const p = soDo.value.coSo[i].phong.filter(function (x) { return x.id === id; })[0]; if (p) return { p: p, cs: soDo.value.coSo[i] }; }
        return null;
      }
      function coSoCuaPhong(id) { const r = timPhong(id); return r ? coSoList.value.filter(function (c) { return c.id === r.cs.id; })[0] : null; }

      /* ------------------------ lập mới ------------------------ */
      async function moLap(phongId) {
        lap.value = { cho: true };
        try { await napDuLieuForm(true); } catch (e) { S.loi(e); lap.value = null; return; }
        const f = reactive({
          cho: false, phong_id: '', dai_dien: null, thanh_vien: [], ngay_bat_dau: U.homNay(), so_thang: 12, ngay_ket_thuc: '', ketTay: false, ngay_nhan: '',
          gia_thue: '', tien_coc: '', cocTay: false, ky_tt: parseInt(S.caiDat('ky_thanh_toan_mac_dinh'), 10) || 1, so_nguoi: '', dien_nhan: '', nuoc_nhan: '', doi_dong_ho: false,
          mau_id: (mauList.value.filter(function (m) { return m.mac_dinh === true || String(m.mac_dinh).toLowerCase() === 'true'; })[0] || mauList.value[0] || {}).id || '', loi: '', dang: false
        });
        f.ngay_ket_thuc = U.congNgay(U.congThang(f.ngay_bat_dau, f.so_thang), -1);
        lap.value = f;
        if (phongId && timPhong(phongId) && timPhong(phongId).p.trang_thai === 'trong') chonPhong(f, phongId);
      }
      function chonPhong(f, id) {
        f.phong_id = id;
        const r = timPhong(id);
        if (r) { f.gia_thue = Number(r.p.gia_thue) || ''; tinhCoc(f); }
      }
      function tinhCoc(f) { if (!f.cocTay && f.gia_thue !== '') f.tien_coc = Math.round(Number(f.gia_thue) * (parseInt(S.caiDat('tien_coc_so_thang'), 10) || 1)); }
      function tinhKetThuc(f) { if (!f.ketTay) f.ngay_ket_thuc = U.congNgay(U.congThang(f.ngay_bat_dau, Number(f.so_thang) || 0), -1); }
      function datThang(f, n) { f.so_thang = n; f.ketTay = false; tinhKetThuc(f); }
      const thangTu = function (f) { if (!f.ngay_bat_dau || !f.ngay_ket_thuc) return ''; const n = Math.round(U.soNgay(f.ngay_bat_dau, f.ngay_ket_thuc) / 30.4375); return n > 0 ? '≈ ' + n + ' tháng' : ''; };

      function themThanhVien(f, k) { if (!f.dai_dien) f.dai_dien = k; else if (f.thanh_vien.length < 29) f.thanh_vien.push(k); }
      function boThanhVien(f, i) { f.thanh_vien.splice(i, 1); }

      function moTaoKhach(target, ten) { kn.value = { target: target, ho_ten: ten || '', cccd: '', sdt: '', loi: '', dang: false }; }
      async function luuKhachMoi() {
        const k = kn.value;
        if (!k.ho_ten.trim()) { k.loi = 'Vui lòng nhập họ tên.'; return; }
        if (k.cccd.trim() && !/^(\d{9}|\d{12})$/.test(k.cccd.trim())) { k.loi = 'Số CCCD gồm 12 chữ số (hoặc CMND 9 số).'; return; }
        k.dang = true; k.loi = '';
        try {
          const r = await NT.api.call('khach.luu', { ho_ten: k.ho_ten.trim(), cccd: k.cccd.trim(), sdt: k.sdt.trim() });
          const moi = { id: r.id, ho_ten: k.ho_ten.trim(), cccd: k.cccd.trim(), sdt: k.sdt.trim(), dang_o: false };
          khachList.value.push(moi);
          if (k.target === 'sua') { if (sua.value) sua.value.them.push(moi); }
          else if (lap.value) { if (k.target === 'lap2' || lap.value.dai_dien) lap.value.thanh_vien.push(moi); else lap.value.dai_dien = moi; }
          kn.value = null; S.toast('Đã thêm khách ' + moi.ho_ten + '.');
        } catch (e) { k.loi = e.message; } finally { k.dang = false; }
      }

      async function luuLap() {
        const f = lap.value, r = timPhong(f.phong_id), cs = coSoCuaPhong(f.phong_id);
        if (!r) { f.loi = 'Vui lòng chọn phòng.'; return; }
        if (!f.dai_dien) { f.loi = 'Vui lòng chọn người đại diện.'; return; }
        if (!f.ngay_bat_dau || !f.ngay_ket_thuc) { f.loi = 'Vui lòng nhập ngày bắt đầu và ngày kết thúc.'; return; }
        if (U.soNgay(f.ngay_bat_dau, f.ngay_ket_thuc) <= 0) { f.loi = 'Ngày kết thúc phải sau ngày bắt đầu.'; return; }
        if (!(so(f.gia_thue) > 0)) { f.loi = 'Vui lòng nhập giá thuê.'; return; }
        if (isNaN(so(f.dien_nhan))) { f.loi = 'Vui lòng nhập chỉ số điện khi nhận phòng.'; return; }
        const cachNuoc = cs ? (cs.cach_tinh_nuoc || 'm3') : 'm3';
        if (cachNuoc === 'm3' && isNaN(so(f.nuoc_nhan))) { f.loi = 'Vui lòng nhập chỉ số nước khi nhận phòng.'; return; }
        const nguoi = 1 + f.thanh_vien.length, toiDa = Number(r.p.toi_da) || 1;
        if (nguoi > toiDa) { f.loi = 'Phòng ' + r.p.ten_phong + ' chỉ ở tối đa ' + toiDa + ' người.'; return; }
        f.loi = ''; f.dang = true;
        try {
          const res = await NT.api.call('hopDong.lap', {
            phong_id: f.phong_id, dai_dien_khach_id: f.dai_dien.id, thanh_vien_ids: f.thanh_vien.map(function (k) { return k.id; }),
            ngay_bat_dau: f.ngay_bat_dau, ngay_ket_thuc: f.ngay_ket_thuc, ngay_nhan_phong: f.ngay_nhan || f.ngay_bat_dau, gia_thue: Number(f.gia_thue), tien_coc: so(f.tien_coc) >= 0 ? Number(f.tien_coc) : 0,
            ky_thanh_toan_thang: Number(f.ky_tt) || 1, so_nguoi: so(f.so_nguoi) > 0 ? Number(f.so_nguoi) : nguoi, chi_so_dien_nhan: Number(f.dien_nhan),
            chi_so_nuoc_nhan: isNaN(so(f.nuoc_nhan)) ? 0 : Number(f.nuoc_nhan), doi_dong_ho: !!f.doi_dong_ho, mau_hop_dong_id: f.mau_id
          });
          S.toast('Đã lập hợp đồng ' + res.so_hd + '.');
          lap.value = null;
          await lamMoiSauDoi();
          napCt(res.id);
        } catch (e) { f.loi = e.message; } finally { f.dang = false; }
      }

      /* ------------------------ sửa ------------------------ */
      async function moSua() {
        const h = hd.value;
        try { await napDuLieuForm(true); } catch (e) { S.loi(e); return; }
        sua.value = reactive({
          id: h.id, so_hd: h.so_hd, gia_thue: Number(h.gia_thue), tien_coc: Number(h.tien_coc), ky_tt: Number(h.ky_thanh_toan_thang) || 1, ngay_ket_thuc: String(h.ngay_ket_thuc).slice(0, 10),
          so_nguoi: Number(h.so_nguoi) || 1, mau_id: h.mau_hop_dong_id || '', dai_dien_id: h.dai_dien_khach_id,
          dangO: thanhVienDangO.value.map(function (t) { return { id: t.khach_id, ho_ten: t.ho_ten }; }), them: [], loi: '', dang: false
        });
      }
      const idsSua = computed(function () { return sua.value ? sua.value.dangO.concat(sua.value.them).map(function (x) { return x.id; }) : []; });
      function boKhoiSua(i, ds_) { const f = sua.value; if (ds_[i].id === f.dai_dien_id) return; ds_.splice(i, 1); }
      async function luuSua() {
        const f = sua.value;
        if (!(so(f.gia_thue) > 0)) { f.loi = 'Giá thuê phải lớn hơn 0.'; return; }
        if (f.ngay_ket_thuc <= String(hd.value.ngay_bat_dau).slice(0, 10)) { f.loi = 'Ngày kết thúc phải sau ngày bắt đầu.'; return; }
        f.loi = ''; f.dang = true;
        try {
          await NT.api.call('hopDong.sua', {
            id: f.id, gia_thue: Number(f.gia_thue), tien_coc: Number(f.tien_coc) || 0, ky_thanh_toan_thang: Number(f.ky_tt) || 1, ngay_ket_thuc: f.ngay_ket_thuc,
            so_nguoi: Number(f.so_nguoi) || 1, mau_hop_dong_id: f.mau_id, dai_dien_khach_id: f.dai_dien_id, thanh_vien_ids: idsSua.value
          });
          S.toast('Đã lưu hợp đồng.'); sua.value = null;
          await lamMoiSauDoi(); napCt(f.id);
        } catch (e) { f.loi = e.message; } finally { f.dang = false; }
      }

      /* ------------------------ gia hạn ------------------------ */
      function moGiaHan() { const h = hd.value; const cu = String(h.ngay_ket_thuc).slice(0, 10); gh.value = reactive({ id: h.id, so_hd: h.so_hd, cu: cu, moi: U.congThang(cu, 12), gia_thue: '', loi: '', dang: false }); }
      async function luuGiaHan() {
        const f = gh.value;
        if (f.moi <= f.cu) { f.loi = 'Ngày kết thúc mới phải sau ngày hiện tại (' + U.fmtNgay(f.cu) + ').'; return; }
        f.loi = ''; f.dang = true;
        try {
          await NT.api.call('hopDong.giaHan', { id: f.id, ngay_ket_thuc: f.moi, gia_thue: so(f.gia_thue) > 0 ? Number(f.gia_thue) : undefined });
          S.toast('Đã gia hạn đến ' + U.fmtNgay(f.moi) + '.'); gh.value = null;
          await lamMoiSauDoi(); napCt(f.id);
        } catch (e) { f.loi = e.message; } finally { f.dang = false; }
      }

      /* ------------------------ thanh lý ------------------------ */
      function moThanhLy() {
        const h = hd.value, cs = coSoList.value.filter(function (c) { return c.id === ct.value.coSo.id; })[0];
        tl.value = reactive({ id: h.id, so_hd: h.so_hd, phong: ct.value.phong.ten_phong, cachNuoc: cs ? (cs.cach_tinh_nuoc || 'm3') : 'm3', tien_coc: Number(h.tien_coc),
          ngay_tra: U.homNay(), dien_tra: '', nuoc_tra: '', doi: false, d_cu: '', d_moi: '', n_cu: '', n_moi: '', giam_tru: '', thu_khac: '', dich_vu: '', tru_coc: true,
          hinh_thuc: 'tien_mat', ly_do: '', gop: true, xem: null, qr: null, snap: '', loi: '', dang: false });
      }
      function payloadTl(f, xemTruoc) {
        const p = { id: f.id, ngay_tra_phong: f.ngay_tra, chi_so_dien_tra: so(f.dien_tra), tru_coc: !!f.tru_coc, hinh_thuc: f.hinh_thuc, ly_do: f.ly_do, gop_ky_truoc: !!f.gop, xem_truoc: !!xemTruoc };
        if (f.cachNuoc === 'm3') p.chi_so_nuoc_tra = so(f.nuoc_tra);
        if (so(f.giam_tru) >= 0) p.giam_tru = Number(f.giam_tru);
        if (so(f.thu_khac) >= 0) p.thu_khac = Number(f.thu_khac);
        if (so(f.dich_vu) >= 0) p.dich_vu = Number(f.dich_vu);
        if (f.doi) { p.doi_dong_ho = { dien: { chi_so_cuoi_cu: so(f.d_cu), chi_so_dau_moi: so(f.d_moi) } }; if (f.cachNuoc === 'm3') p.doi_dong_ho.nuoc = { chi_so_cuoi_cu: so(f.n_cu), chi_so_dau_moi: so(f.n_moi) }; }
        return p;
      }
      function kiemTraTl(f) {
        if (!f.ngay_tra) return 'Vui lòng chọn ngày trả phòng.';
        if (isNaN(so(f.dien_tra))) return 'Vui lòng nhập chỉ số điện khi trả phòng.';
        if (f.cachNuoc === 'm3' && isNaN(so(f.nuoc_tra))) return 'Vui lòng nhập chỉ số nước khi trả phòng.';
        if (f.doi && (isNaN(so(f.d_cu)) || isNaN(so(f.d_moi)))) return 'Thay đồng hồ điện: nhập chỉ số cuối đồng hồ cũ và chỉ số đầu đồng hồ mới.';
        return '';
      }
      async function xemTruocTl() {
        const f = tl.value; f.loi = kiemTraTl(f); if (f.loi) return;
        f.dang = true;
        try { const p = payloadTl(f, true); const r = await NT.api.call('hopDong.thanhLy', p); f.xem = r.tat_toan; f.qr = r.qr; f.snap = JSON.stringify(payloadTl(f, false)); } catch (e) { f.loi = e.message; f.xem = null; } finally { f.dang = false; }
      }
      const tlDaDoi = computed(function () { return !!tl.value && !!tl.value.xem && tl.value.snap !== JSON.stringify(payloadTl(tl.value, false)); });
      async function xacNhanTl() {
        const f = tl.value;
        if (!f.xem || tlDaDoi.value) { f.loi = 'Số liệu đã thay đổi, hãy bấm "Xem trước tất toán" lại.'; return; }
        const ok = await S.xacNhan({ tieuDe: 'Thanh lý hợp đồng', noiDung: 'Thanh lý hợp đồng ' + f.so_hd + ' (phòng ' + f.phong + ') với ngày trả phòng ' + U.fmtNgay(f.ngay_tra) + '? Thao tác này không hoàn tác được.', nutOk: 'Thanh lý', nguyHiem: true });
        if (!ok) return;
        f.dang = true; f.loi = '';
        try {
          await NT.api.call('hopDong.thanhLy', payloadTl(f, false));
          S.toast('Đã thanh lý hợp đồng ' + f.so_hd + '.'); tl.value = null;
          await lamMoiSauDoi(); napCt(f.id);
        } catch (e) { f.loi = e.message; } finally { f.dang = false; }
      }

      /* ------------------------ xoá / in / tệp ------------------------ */
      async function xoa() {
        const h = hd.value;
        const ok = await S.xacNhan({ tieuDe: 'Xoá hợp đồng', noiDung: 'Xoá hợp đồng ' + h.so_hd + '? Chỉ xoá được khi chưa có phiếu thu nào (hợp đồng lập nhầm).', nutOk: 'Xoá', nguyHiem: true });
        if (!ok) return;
        try { await NT.api.call('hopDong.xoa', { id: h.id }); S.toast('Đã xoá hợp đồng.'); ct.value = null; await lamMoiSauDoi(); } catch (e) { S.loi(e); }
      }
      async function moIn(mauId) {
        try {
          if (!mauList.value.length) mauList.value = (await NT.api.call('mauHopDong.ds')).mau;
          const r = await NT.api.call('hopDong.in', { id: hd.value.id, mau_id: mauId || '' });
          pr.value = { html: r.html, css: r.css, ten_mau: r.ten_mau, so_hd: r.so_hd, mauId: mauId || '' };
        } catch (e) { S.loi(e); }
      }
      const srcdoc = computed(function () {
        if (!pr.value) return '';
        return '<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>' + pr.value.css +
          '@media screen{body{padding:22mm 17mm 22mm 32mm;background:#fff}}@media print{body{padding:0}}</style></head><body>' + pr.value.html + '</body></html>';
      });
      function inRa() { const w = frame.value && frame.value.contentWindow; if (w) { w.focus(); w.print(); } }

      function chonTepHd() { fTep.value.click(); }
      async function chonFile(ev) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!f) return;
        dangTep.value = true;
        try {
          let du;
          if (f.type === 'application/pdf') { if (f.size > 1.4 * 1024 * 1024) throw new Error('Tệp PDF quá lớn (tối đa 1,4 MB).'); du = await U.docBase64(f); }
          else du = (await U.nenAnh(f)).du_lieu;
          await NT.api.call('tep.taiLen', { doi_tuong: 'hop_dong', doi_tuong_id: hd.value.id, loai: 'hop_dong_scan', ten: f.name, du_lieu: du });
          S.toast('Đã tải lên.'); await napCt(hd.value.id);
        } catch (e) { S.loi(e); } finally { dangTep.value = false; }
      }
      function moLink() { lk.value = { link: '', ten: '', loi: '' }; }
      async function luuLink() {
        const l = lk.value;
        if (!/^https:\/\/\S{4,}$/.test(l.link.trim())) { l.loi = 'Link phải bắt đầu bằng https://'; return; }
        try { await NT.api.call('tep.themLink', { doi_tuong: 'hop_dong', doi_tuong_id: hd.value.id, loai: 'hop_dong_scan', ten: l.ten, link: l.link.trim() }); lk.value = null; S.toast('Đã lưu liên kết.'); await napCt(hd.value.id); } catch (e) { l.loi = e.message; }
      }
      async function xoaTep(t) {
        const ok = await S.xacNhan({ tieuDe: 'Xoá tệp', noiDung: 'Xoá "' + t.ten + '"?', nutOk: 'Xoá', nguyHiem: true });
        if (!ok) return;
        try { await NT.api.call('tep.xoa', { tep_id: t.id }); S.toast('Đã xoá.'); await napCt(hd.value.id); } catch (e) { S.loi(e); }
      }
      async function moTep(t) {
        try {
          const x = await NT.api.call('tep.lay', { tep_id: t.id });
          if (x.loai === 'link') { window.open(x.link, '_blank', 'noopener,noreferrer'); return; }
          if (/^image\//.test(x.mime)) { xemAnh.value = { ten: t.ten, url: 'data:' + x.mime + ';base64,' + x.du_lieu }; return; }
          const bin = atob(x.du_lieu), b = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
          const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: x.mime })); a.download = t.ten || 'tep'; a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        } catch (e) { S.loi(e); }
      }
      const tamThoi = computed(function () { return pr.value ? mauList.value : []; });

      return { st, S, U, ds, loi, dang, tim, locCs, locTt, trang, hang, danhSach, soTrang, cacTrang, thongKe, PAGE, ghi, xemTep, coSoList, tai,
        go: function (a, b) { NT.go(a, b); }, daiDienTen, ct, dangCt, hd, tienDo, daThu, thanhVienDangO, dangHieuLuc, tepHd, dangTep, fTep, moChiTiet, dongCt,
        lap, khachRanh, phongTrong, moLap, chonPhong, tinhCoc, tinhKetThuc, datThang, thangTu, themThanhVien, boThanhVien, moTaoKhach, kn, luuKhachMoi, luuLap, coSoCuaPhong, timPhong,
        sua, moSua, idsSua, boKhoiSua, luuSua, gh, moGiaHan, luuGiaHan, tl, moThanhLy, xemTruocTl, xacNhanTl, tlDaDoi, xoa,
        pr, moIn, srcdoc, inRa, frame, mauList, tamThoi, chonTepHd, chonFile, lk, moLink, luuLink, xoaTep, moTep, xemAnh, TT: U.TT_HOP_DONG, HT: U.HINH_THUC };
    },
    template: `
      <div class="page">
        <div class="page-head"><div><h1>Hợp đồng</h1><p>Theo dõi thời hạn, thanh lý, gia hạn và in hợp đồng thuê phòng.</p></div></div>
        <div class="toolbar">
          <select class="sel" style="width:180px" v-model="locCs" aria-label="Lọc cơ sở"><option value="">Tất cả cơ sở</option><option v-for="c in coSoList" :key="c.id" :value="c.id">{{ c.ten }}</option></select>
          <select class="sel" style="width:180px" v-model="locTt" aria-label="Lọc trạng thái"><option value="">Tất cả trạng thái</option><option value="hieu_luc">Hiệu lực</option><option value="sap_het">Sắp hết hạn</option><option value="qua_han">Quá hạn</option><option value="thanh_ly">Đã thanh lý</option></select>
          <input class="inp" style="width:300px" v-model="tim" placeholder="Tìm số HĐ, phòng, khách..." aria-label="Tìm hợp đồng">
          <span class="grow"></span>
          <button v-if="ghi" class="btn btn-primary" @click="moLap('')"><nt-icon name="file-plus" :size="16" /> Lập hợp đồng</button>
        </div>

        <div v-if="loi" class="card"><div class="empty"><nt-icon name="triangle-alert" :size="32" /><div>{{ loi }}</div><button class="btn mt-12" @click="tai">Thử lại</button></div></div>
        <div v-else-if="dang" class="loading"><span class="spin"></span> Đang tải hợp đồng...</div>
        <div v-else class="card">
          <div class="card-h"><nt-icon name="file-text" :size="17" /> Danh sách hợp đồng <span class="aside">{{ thongKe.tong }} hợp đồng · {{ thongKe.hl }} hiệu lực · tiền cọc đang giữ {{ U.fmtTien(thongKe.coc) }}đ</span></div>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>Số HĐ</th><th>Phòng</th><th>Đại diện</th><th class="r">Giá thuê</th><th class="r">Tiền cọc</th><th>Thời hạn</th><th>Còn lại</th><th>Trạng thái</th></tr></thead>
            <tbody>
              <tr v-for="h in hang" :key="h.id" style="cursor:pointer" @click="moChiTiet(h)">
                <td><b>{{ h.so_hd }}</b></td>
                <td><b>{{ h.phong_ten }}</b><div class="muted sm">{{ h.co_so_ten }}</div></td>
                <td>{{ h.dai_dien_ten }}<span class="muted sm"> · {{ h.so_tv }} người</span></td>
                <td class="r">{{ U.fmtTien(h.gia_thue) }}đ</td><td class="r">{{ U.fmtTien(h.tien_coc) }}đ</td>
                <td class="nowrap">{{ U.fmtNgay(h.ngay_bat_dau) }} → {{ U.fmtNgay(h.ngay_ket_thuc) }}</td>
                <td class="nowrap"><span v-if="h.con_lai_ngay !== null" :class="h.con_lai_ngay < 0 ? 'down' : ''">{{ h.con_lai_ngay >= 0 ? h.con_lai_ngay + ' ngày' : 'Quá ' + (-h.con_lai_ngay) + ' ngày' }}</span><span v-else class="muted">—</span></td>
                <td><span class="badge" :class="TT[h.tt][1]">{{ TT[h.tt][0] }}</span></td>
              </tr>
              <tr v-if="!hang.length"><td colspan="8"><div class="empty"><nt-icon name="file-text" :size="32" /><div>{{ ds && ds.length ? 'Không có hợp đồng nào khớp bộ lọc.' : 'Chưa có hợp đồng nào. Bấm "Lập hợp đồng" để bắt đầu.' }}</div></div></td></tr>
            </tbody>
          </table></div>
          <div class="tbl-foot row"><span>Hiển thị {{ danhSach.length ? (Math.min(trang, soTrang) - 1) * PAGE + 1 : 0 }}–{{ Math.min(Math.min(trang, soTrang) * PAGE, danhSach.length) }} / {{ danhSach.length }}</span><span class="grow"></span>
            <button class="btn btn-sm" :disabled="trang <= 1" aria-label="Trang trước" @click="trang--"><nt-icon name="chevron-left" :size="14" /></button>
            <button v-for="p in cacTrang" :key="p" class="btn btn-sm" :class="{ 'btn-primary': p === Math.min(trang, soTrang) }" @click="trang = p">{{ p }}</button>
            <button class="btn btn-sm" :disabled="trang >= soTrang" aria-label="Trang sau" @click="trang++"><nt-icon name="chevron-right" :size="14" /></button></div>
        </div>

        <!-- Chi tiết -->
        <nt-modal v-if="ct || dangCt" :title="hd ? hd.so_hd + ' · ' + ct.phong.ten_phong + ' · ' + ct.coSo.ten : 'Hợp đồng'" icon="file-text" :width="900" @close="ct = null; dangCt = false">
          <div v-if="!ct" class="loading"><span class="spin"></span></div>
          <template v-else>
            <div class="row" style="margin-bottom:12px"><span class="badge" :class="TT[hd.tt][1]">{{ TT[hd.tt][0] }}</span><span class="muted">Đại diện: <b style="color:var(--text)">{{ daiDienTen }}</b></span></div>
            <div class="grid3" style="grid-template-columns:repeat(3,1fr)">
              <div class="card card-b"><div class="sec-title" style="margin:0 0 8px"><nt-icon name="calendar-days" :size="14" /> Thời hạn</div>
                <dl class="kv" style="grid-template-columns:90px 1fr"><dt>Bắt đầu</dt><dd>{{ U.fmtNgay(hd.ngay_bat_dau) }}</dd><dt>Kết thúc</dt><dd>{{ U.fmtNgay(hd.ngay_ket_thuc) }}</dd><dt>Còn lại</dt><dd><span v-if="hd.con_lai_ngay !== null" :class="hd.con_lai_ngay < 0 ? 'down' : ''">{{ hd.con_lai_ngay >= 0 ? hd.con_lai_ngay + ' ngày' : 'Quá ' + (-hd.con_lai_ngay) + ' ngày' }}</span><span v-else>Đã thanh lý {{ U.fmtNgay(hd.ngay_tra_phong) }}</span></dd></dl>
                <div class="prog mt-8"><i :style="{ width: tienDo.pct + '%', background: tienDo.pct > 90 ? 'var(--orange)' : 'var(--green)' }"></i></div><div class="muted sm mt-8">{{ tienDo.txt }}</div></div>
              <div class="card card-b"><div class="sec-title" style="margin:0 0 8px"><nt-icon name="banknote" :size="14" /> Tiền</div>
                <dl class="kv" style="grid-template-columns:100px 1fr"><dt>Giá thuê</dt><dd>{{ U.fmtTien(hd.gia_thue) }}đ/tháng</dd><dt>Tiền cọc</dt><dd>{{ U.fmtTien(hd.tien_coc) }}đ</dd><dt>Kỳ thanh toán</dt><dd>{{ hd.ky_thanh_toan_thang }} tháng / lần</dd><dt>Đã thu</dt><dd>{{ U.fmtTien(daThu) }}đ · {{ ct.phieuThu.length }} phiếu</dd></dl></div>
              <div class="card card-b"><div class="sec-title" style="margin:0 0 8px"><nt-icon name="info" :size="14" /> Thông tin</div>
                <dl class="kv" style="grid-template-columns:90px 1fr"><dt>Số người</dt><dd>{{ hd.so_nguoi }} / {{ ct.phong.toi_da }}</dd><dt>Người lập</dt><dd>{{ hd.nguoi_lap }}</dd><dt>Ngày lập</dt><dd>{{ U.fmtNgay(hd.created_at) }}</dd><dt>Nhận phòng</dt><dd>{{ U.fmtNgay(hd.ngay_nhan_phong) }}</dd></dl></div>
            </div>

            <div class="sec-title"><nt-icon name="users" :size="14" /> Thành viên ({{ thanhVienDangO.length }})</div>
            <table class="tbl"><thead><tr><th>Họ tên</th><th>Số CCCD</th><th>SĐT</th><th>Giấy tờ</th><th>Tạm trú</th><th>Ngày vào</th></tr></thead><tbody>
              <tr v-for="t in ct.thanhVien" :key="t.khach_id + t.ngay_vao" :style="{ opacity: t.ngay_ra ? .55 : 1 }"><td><b>{{ t.ho_ten }}</b> <span v-if="t.la_dai_dien" class="badge b-teal">Đại diện</span> <span v-if="t.ngay_ra" class="badge b-gray">Đã ra {{ U.fmtNgay(t.ngay_ra) }}</span></td><td>{{ t.cccd }}</td><td>{{ t.sdt }}</td>
                <td><span class="badge" :class="t.thieu_cccd ? 'b-red' : 'b-green'">{{ t.thieu_cccd ? 'Chưa có CCCD' : 'Đủ CCCD' }}</span></td><td><span class="badge" :class="t.tam_tru_dang_ky ? 'b-green' : 'b-yellow'">{{ t.tam_tru_dang_ky ? 'Đã đăng ký' : 'Chưa đăng ký' }}</span></td><td>{{ U.fmtNgay(t.ngay_vao) }}</td></tr>
            </tbody></table>

            <template v-if="xemTep">
              <div class="sec-title"><nt-icon name="file-text" :size="14" /> Tệp hợp đồng
                <span v-if="ghi" style="margin-left:auto;display:flex;gap:6px"><button class="btn btn-sm" @click="moLink"><nt-icon name="link" :size="14" /> Dán link</button><button class="btn btn-sm" :disabled="dangTep" @click="chonTepHd"><nt-icon name="upload" :size="14" /> Tải lên</button></span></div>
              <input ref="fTep" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" class="hide" @change="chonFile">
              <div v-if="!tepHd.length" class="muted sm" style="text-align:center;padding:10px;border:1px dashed var(--line);border-radius:8px">Chưa có tệp (bản scan hợp đồng đã ký...)</div>
              <div v-for="t in tepHd" :key="t.id" class="row tep-row"><nt-icon :name="t.la_link ? 'link' : 'file-text'" :size="16" /><div class="grow"><b>{{ t.ten }}</b><div class="muted sm">{{ t.nguoi_tai }} · {{ U.fmtNgay(t.ngay) }}</div></div>
                <button class="icon-btn" :aria-label="'Xem ' + t.ten" @click="moTep(t)"><nt-icon name="eye" :size="16" /></button><button v-if="ghi" class="icon-btn" :aria-label="'Xoá ' + t.ten" @click="xoaTep(t)"><nt-icon name="trash-2" :size="16" /></button></div>
            </template>

            <div class="sec-title"><nt-icon name="hand-coins" :size="14" /> Phiếu thu</div>
            <div v-if="!ct.phieuThu.length" class="muted sm">Chưa có phiếu thu nào.</div>
            <div class="tbl-wrap" v-else style="max-height:230px;overflow:auto"><table class="tbl"><thead><tr><th>Kỳ</th><th>Ngày thu</th><th class="r">Tiền phòng</th><th class="r">Điện</th><th class="r">Nước</th><th class="r">Dịch vụ</th><th class="r">Tổng</th><th>Hình thức</th></tr></thead><tbody>
              <tr v-for="x in ct.phieuThu" :key="x.id"><td><b>{{ U.fmtKy(x.ky) }}</b> <span v-if="x.loai_phieu === 'tra_phong'" class="badge b-gray">Tất toán</span></td><td>{{ U.fmtNgay(x.ngay_thu) }}</td><td class="r">{{ U.fmtTien(x.tien_phong) }}</td><td class="r">{{ U.fmtTien(x.tien_dien) }}</td><td class="r">{{ U.fmtTien(x.tien_nuoc) }}</td><td class="r">{{ U.fmtTien(x.dich_vu) }}</td><td class="r"><b>{{ U.fmtTien(x.tong_thu) }}</b></td><td>{{ HT[x.hinh_thuc] || '' }}</td></tr>
            </tbody></table></div>
          </template>
          <template #footer v-if="ct">
            <button v-if="ghi" class="btn" style="margin-right:auto" @click="xoa"><nt-icon name="trash-2" :size="15" /> Xoá</button>
            <button class="btn" @click="moIn('')"><nt-icon name="printer" :size="15" /> In hợp đồng</button>
            <template v-if="ghi && dangHieuLuc"><button class="btn" @click="moThanhLy"><nt-icon name="door-open" :size="15" /> Thanh lý</button><button class="btn" @click="moGiaHan"><nt-icon name="calendar-days" :size="15" /> Gia hạn</button></template>
            <button v-if="dangHieuLuc && S.coTheGhi('phieu_thu_lap')" class="btn" @click="go('thu-tien', { hd: hd.id })"><nt-icon name="hand-coins" :size="15" /> Thu tiền</button>
            <button v-if="ghi && dangHieuLuc" class="btn btn-primary" @click="moSua"><nt-icon name="pencil" :size="15" /> Sửa</button>
            <button class="btn" @click="ct = null; dangCt = false">Đóng</button>
          </template>
        </nt-modal>

        <!-- Lập hợp đồng -->
        <nt-modal v-if="lap" title="Lập hợp đồng" icon="file-plus" :width="820" persistent @close="lap = null">
          <div v-if="lap.cho" class="loading"><span class="spin"></span> Đang tải dữ liệu...</div>
          <template v-else>
            <div class="sec-title" style="margin-top:0"><nt-icon name="door-open" :size="14" /> Phòng</div>
            <div v-if="!phongTrong.length" class="err-text" style="margin:0 0 8px">Hiện không có phòng trống. Hãy thanh lý hợp đồng cũ hoặc thêm phòng ở mục Cơ sở &amp; phòng.</div>
            <select class="sel" :value="lap.phong_id" aria-label="Chọn phòng" @change="chonPhong(lap, $event.target.value)"><option value="">— Chọn phòng trống —</option>
              <optgroup v-for="g in phongTrong" :key="g.cs.id" :label="g.cs.ten"><option v-for="p in g.phong" :key="p.id" :value="p.id">{{ p.ten_phong }} · {{ U.fmtTien(p.gia_thue) }}đ · tối đa {{ p.toi_da }} người</option></optgroup></select>

            <div class="sec-title"><nt-icon name="users" :size="14" /> Người thuê</div>
            <div class="form-grid">
              <div class="field"><label>Người đại diện hợp đồng <span class="req">*</span></label>
                <div v-if="lap.dai_dien" class="row" style="justify-content:space-between;border:1px solid var(--line);border-radius:8px;padding:6px 10px"><span><b>{{ lap.dai_dien.ho_ten }}</b> <span class="muted sm">{{ lap.dai_dien.cccd }}</span></span><button class="icon-btn" aria-label="Bỏ người đại diện" @click="lap.dai_dien = null"><nt-icon name="x" :size="15" /></button></div>
                <khach-picker v-else :options="khachRanh" :loai-tru="lap.thanh_vien.map(k => k.id)" @chon="k => lap.dai_dien = k" @tao="t => moTaoKhach('lap', t)" /></div>
              <div class="field"><label>Người ở cùng</label>
                <khach-picker :options="khachRanh" :loai-tru="lap.thanh_vien.map(k => k.id).concat(lap.dai_dien ? [lap.dai_dien.id] : [])" placeholder="Thêm người ở cùng..." @chon="k => lap.thanh_vien.push(k)" @tao="t => moTaoKhach('lap2', t)" />
                <div class="row mt-8" style="flex-wrap:wrap"><span v-for="(k, i) in lap.thanh_vien" :key="k.id" class="badge b-teal" style="padding:3px 8px">{{ k.ho_ten }} <button class="icon-btn" style="width:18px;height:18px;vertical-align:middle" :aria-label="'Bỏ ' + k.ho_ten" @click="boThanhVien(lap, i)"><nt-icon name="x" :size="12" /></button></span></div></div>
            </div>

            <div class="sec-title"><nt-icon name="calendar-days" :size="14" /> Thời hạn</div>
            <div class="form-grid g3">
              <div class="field"><label>Ngày bắt đầu <span class="req">*</span></label><input class="inp" type="date" v-model="lap.ngay_bat_dau" aria-label="Ngày bắt đầu" @change="lap.ketTay = false; tinhKetThuc(lap)"></div>
              <div class="field"><label>Thời hạn (tháng)</label><div class="row"><input class="inp num" type="number" min="1" max="120" style="width:80px" v-model.number="lap.so_thang" aria-label="Số tháng" @input="lap.ketTay = false; tinhKetThuc(lap)"><button v-for="n in [6, 12, 24]" :key="n" type="button" class="btn btn-sm" @click="datThang(lap, n)">{{ n }}</button></div></div>
              <div class="field"><label>Ngày kết thúc <span class="req">*</span></label><input class="inp" type="date" v-model="lap.ngay_ket_thuc" aria-label="Ngày kết thúc" @input="lap.ketTay = true"><div class="hint">{{ thangTu(lap) }}</div></div>
              <div class="field"><label>Ngày nhận phòng</label><input class="inp" type="date" v-model="lap.ngay_nhan" aria-label="Ngày nhận phòng"><div class="hint">Để trống = ngày bắt đầu. Nhận giữa tháng thì tháng đầu tính tiền ngày lẻ.</div></div>
            </div>

            <div class="sec-title"><nt-icon name="banknote" :size="14" /> Tiền</div>
            <div class="form-grid g3">
              <div class="field"><label>Giá thuê (đ/tháng) <span class="req">*</span></label><nt-money v-model="lap.gia_thue" @update:modelValue="tinhCoc(lap)" /></div>
              <div class="field"><label>Tiền cọc (đ)</label><nt-money v-model="lap.tien_coc" @update:modelValue="lap.cocTay = true" /><div class="hint">Mặc định {{ S.caiDat('tien_coc_so_thang') || 1 }} tháng tiền phòng.</div></div>
              <div class="field"><label>Kỳ thanh toán (tháng/lần)</label><input class="inp num" type="number" min="1" max="12" v-model.number="lap.ky_tt"></div>
            </div>

            <div class="sec-title"><nt-icon name="trending-up" :size="14" /> Chỉ số khi nhận phòng</div>
            <div class="form-grid g3">
              <div class="field"><label>Điện (kWh) <span class="req">*</span></label><input class="inp num" type="number" min="0" step="any" v-model="lap.dien_nhan" aria-label="Chỉ số điện nhận"></div>
              <div class="field"><label>Nước (m³) <span v-if="(coSoCuaPhong(lap.phong_id) || {}).cach_tinh_nuoc === undefined || (coSoCuaPhong(lap.phong_id) || {}).cach_tinh_nuoc === 'm3'" class="req">*</span></label><input class="inp num" type="number" min="0" step="any" v-model="lap.nuoc_nhan" aria-label="Chỉ số nước nhận"></div>
              <div class="field" style="align-self:end"><label class="check"><input type="checkbox" v-model="lap.doi_dong_ho"> Phòng đã thay đồng hồ</label></div>
            </div>
            <div class="field mt-12" v-if="mauList.length > 1"><label>Mẫu hợp đồng</label><select class="sel" v-model="lap.mau_id"><option v-for="m in mauList" :key="m.id" :value="m.id">{{ m.ten_mau }}</option></select></div>
            <div v-if="lap.loi" class="err-text">{{ lap.loi }}</div>
          </template>
          <template #footer><button class="btn" @click="lap = null">Huỷ</button><button v-if="!lap.cho" class="btn btn-primary" :disabled="lap.dang" @click="luuLap"><nt-icon name="check" :size="15" /> {{ lap.dang ? 'Đang lập...' : 'Lập hợp đồng' }}</button></template>
        </nt-modal>

        <!-- Thêm khách nhanh -->
        <nt-modal v-if="kn" title="Thêm khách mới" icon="user-plus" :width="440" persistent @close="kn = null">
          <div class="field"><label>Họ và tên <span class="req">*</span></label><input class="inp" v-model="kn.ho_ten" aria-label="Họ tên khách mới"></div>
          <div class="form-grid mt-12"><div class="field"><label>Số CCCD</label><input class="inp" v-model="kn.cccd" inputmode="numeric" maxlength="12" aria-label="CCCD khách mới"></div><div class="field"><label>Điện thoại</label><input class="inp" v-model="kn.sdt" inputmode="tel"></div></div>
          <div class="hint muted sm mt-8">Các thông tin còn lại và ảnh CCCD bổ sung sau ở mục Khách thuê.</div>
          <div v-if="kn.loi" class="err-text">{{ kn.loi }}</div>
          <template #footer><button class="btn" @click="kn = null">Huỷ</button><button class="btn btn-primary" :disabled="kn.dang" @click="luuKhachMoi">Lưu khách</button></template>
        </nt-modal>

        <!-- Sửa -->
        <nt-modal v-if="sua" :title="'Sửa hợp đồng ' + sua.so_hd" icon="pencil" :width="720" persistent @close="sua = null">
          <div class="form-grid g3">
            <div class="field"><label>Giá thuê (đ/tháng)</label><nt-money v-model="sua.gia_thue" /><div class="hint">Chỉ áp dụng cho phiếu thu lập sau này.</div></div>
            <div class="field"><label>Tiền cọc (đ)</label><nt-money v-model="sua.tien_coc" /></div>
            <div class="field"><label>Kỳ thanh toán (tháng/lần)</label><input class="inp num" type="number" min="1" max="12" v-model.number="sua.ky_tt"></div>
            <div class="field"><label>Ngày kết thúc</label><input class="inp" type="date" v-model="sua.ngay_ket_thuc" aria-label="Ngày kết thúc"></div>
            <div class="field"><label>Số người</label><input class="inp num" type="number" min="1" v-model.number="sua.so_nguoi"></div>
            <div class="field" v-if="mauList.length > 1"><label>Mẫu hợp đồng</label><select class="sel" v-model="sua.mau_id"><option v-for="m in mauList" :key="m.id" :value="m.id">{{ m.ten_mau }}</option></select></div>
          </div>
          <div class="sec-title"><nt-icon name="users" :size="14" /> Người ở</div>
          <div v-for="(k, i) in sua.dangO" :key="k.id" class="row tep-row"><nt-icon name="user" :size="15" /><span class="grow"><b>{{ k.ho_ten }}</b></span>
            <label class="check sm"><input type="radio" :value="k.id" v-model="sua.dai_dien_id" :aria-label="'Đại diện ' + k.ho_ten"> Đại diện</label>
            <button class="icon-btn" :disabled="k.id === sua.dai_dien_id" :aria-label="'Cho ' + k.ho_ten + ' ra khỏi hợp đồng'" title="Cho ra khỏi hợp đồng" @click="boKhoiSua(i, sua.dangO)"><nt-icon name="x" :size="15" /></button></div>
          <div v-for="(k, i) in sua.them" :key="k.id" class="row tep-row"><nt-icon name="user-plus" :size="15" /><span class="grow"><b>{{ k.ho_ten }}</b> <span class="badge b-green">Mới</span></span><label class="check sm"><input type="radio" :value="k.id" v-model="sua.dai_dien_id"> Đại diện</label><button class="icon-btn" :disabled="k.id === sua.dai_dien_id" aria-label="Bỏ" @click="boKhoiSua(i, sua.them)"><nt-icon name="x" :size="15" /></button></div>
          <div class="mt-12"><khach-picker :options="khachRanh" :loai-tru="idsSua" placeholder="Thêm người vào hợp đồng..." @chon="k => sua.them.push(k)" @tao="t => moTaoKhach('sua', t)" /></div>
          <div v-if="sua.loi" class="err-text">{{ sua.loi }}</div>
          <template #footer><button class="btn" @click="sua = null">Huỷ</button><button class="btn btn-primary" :disabled="sua.dang" @click="luuSua"><nt-icon name="save" :size="15" /> Lưu</button></template>
        </nt-modal>

        <!-- Gia hạn -->
        <nt-modal v-if="gh" :title="'Gia hạn hợp đồng ' + gh.so_hd" icon="calendar-days" :width="460" persistent @close="gh = null">
          <p style="margin-top:0">Ngày kết thúc hiện tại: <b>{{ U.fmtNgay(gh.cu) }}</b></p>
          <div class="field"><label>Ngày kết thúc mới</label><input class="inp" type="date" v-model="gh.moi" aria-label="Ngày kết thúc mới"></div>
          <div class="row mt-8"><button v-for="n in [3, 6, 12]" :key="n" class="btn btn-sm" type="button" @click="gh.moi = U.congThang(gh.cu, n)">+ {{ n }} tháng</button></div>
          <div class="field mt-12"><label>Giá thuê mới (tuỳ chọn)</label><nt-money v-model="gh.gia_thue" placeholder="Để trống nếu giữ nguyên giá" /></div>
          <div v-if="gh.loi" class="err-text">{{ gh.loi }}</div>
          <template #footer><button class="btn" @click="gh = null">Huỷ</button><button class="btn btn-primary" :disabled="gh.dang" @click="luuGiaHan">Gia hạn</button></template>
        </nt-modal>

        <!-- Thanh lý -->
        <nt-modal v-if="tl" :title="'Thanh lý hợp đồng ' + tl.so_hd + ' · ' + tl.phong" icon="door-open" :width="820" persistent @close="tl = null">
          <div class="form-grid g3">
            <div class="field"><label>Ngày trả phòng <span class="req">*</span></label><input class="inp" type="date" v-model="tl.ngay_tra" aria-label="Ngày trả phòng"></div>
            <div class="field"><label>Chỉ số điện khi trả (kWh) <span class="req">*</span></label><input class="inp num" type="number" min="0" step="any" v-model="tl.dien_tra" aria-label="Chỉ số điện trả"></div>
            <div class="field" v-if="tl.cachNuoc === 'm3'"><label>Chỉ số nước khi trả (m³) <span class="req">*</span></label><input class="inp num" type="number" min="0" step="any" v-model="tl.nuoc_tra" aria-label="Chỉ số nước trả"></div>
          </div>
          <label class="check mt-12"><input type="checkbox" v-model="tl.doi"> Trong kỳ có thay đồng hồ</label>
          <div v-if="tl.doi" class="form-grid g3 mt-8">
            <div class="field"><label>Điện: cuối đồng hồ cũ</label><input class="inp num" type="number" step="any" v-model="tl.d_cu"></div><div class="field"><label>Điện: đầu đồng hồ mới</label><input class="inp num" type="number" step="any" v-model="tl.d_moi"></div><span></span>
            <template v-if="tl.cachNuoc === 'm3'"><div class="field"><label>Nước: cuối đồng hồ cũ</label><input class="inp num" type="number" step="any" v-model="tl.n_cu"></div><div class="field"><label>Nước: đầu đồng hồ mới</label><input class="inp num" type="number" step="any" v-model="tl.n_moi"></div></template></div>
          <div class="form-grid g3 mt-12">
            <div class="field"><label>Giảm trừ (đ)</label><nt-money v-model="tl.giam_tru" /></div><div class="field"><label>Thu khác (đ)</label><nt-money v-model="tl.thu_khac" /></div><div class="field"><label>Phí dịch vụ (để trống = theo cơ sở)</label><nt-money v-model="tl.dich_vu" /></div>
          </div>
          <div class="form-grid mt-12"><div class="field"><label>Hình thức thanh toán</label><select class="sel" v-model="tl.hinh_thuc"><option value="tien_mat">Tiền mặt</option><option value="chuyen_khoan">Chuyển khoản</option></select></div><div class="field"><label>Lý do thanh lý</label><input class="inp" v-model="tl.ly_do" placeholder="Hết hạn, khách chuyển đi..."></div></div>
          <label class="check mt-12"><input type="checkbox" v-model="tl.tru_coc"> Trừ tiền cọc ({{ U.fmtTien(tl.tien_coc) }}đ) vào khoản khách còn nợ</label>
          <div class="mt-12"><button class="btn" :disabled="tl.dang" @click="xemTruocTl"><nt-icon name="search" :size="15" /> Xem trước tất toán</button></div>

          <div v-if="tl.xem" class="card card-b mt-12" :style="{ opacity: tlDaDoi ? .5 : 1 }">
            <div v-if="tlDaDoi" class="err-text" style="margin:0 0 8px">Số liệu đã thay đổi, hãy bấm "Xem trước tất toán" lại.</div>
            <div v-if="tl.xem.ky_chua_lap && tl.xem.ky_chua_lap.length" class="warn-box">
              <b>Còn {{ tl.xem.ky_chua_lap.length }} kỳ chưa lập phiếu thu</b> trước kỳ trả phòng: {{ tl.xem.ky_chua_lap.map(k => U.fmtKy(k.ky)).join(', ') }} (tiền phòng {{ U.fmtTien(tl.xem.ky_chua_lap.reduce((s, k) => s + k.tien, 0)) }}đ). Nếu không gộp, khoản này sẽ không được thu.
              <label class="check" style="margin-top:6px"><input type="checkbox" v-model="tl.gop"> Gộp tiền phòng các kỳ này vào phiếu tất toán</label>
            </div>
            <table class="tbl"><tbody>
              <tr v-if="tl.xem.tinh.tien_phong_ky_truoc"><td>Tiền phòng các kỳ chưa lập phiếu <span class="muted sm">({{ tl.xem.ky_chua_lap.map(k => U.fmtKy(k.ky)).join(', ') }})</span></td><td class="r">{{ U.fmtTien(tl.xem.tinh.tien_phong_ky_truoc) }}đ</td></tr>
              <tr><td>Tiền phòng <span class="muted sm" v-if="tl.xem.tinh.so_ngay_o">({{ tl.xem.tinh.so_ngay_o }} ngày: {{ U.fmtNgay(tl.xem.tinh.tu_ngay) }} → {{ U.fmtNgay(tl.xem.tinh.den_ngay) }})</span><span class="muted sm" v-if="tl.xem.da_thu_ca_ky">(kỳ {{ U.fmtKy(tl.xem.ky) }} đã thu đủ)</span></td><td class="r">{{ U.fmtTien(tl.xem.tinh.tien_phong - (tl.xem.tinh.tien_phong_ky_truoc || 0)) }}đ</td></tr>
              <tr><td>Tiền điện <span class="muted sm">({{ tl.xem.tinh.so_dien }} kWh × {{ U.fmtTien(tl.xem.tinh.don_gia_dien) }}đ)</span></td><td class="r">{{ U.fmtTien(tl.xem.tinh.tien_dien) }}đ</td></tr>
              <tr><td>Tiền nước <span class="muted sm" v-if="tl.cachNuoc === 'm3'">({{ tl.xem.tinh.so_nuoc }} m³ × {{ U.fmtTien(tl.xem.tinh.don_gia_nuoc) }}đ)</span></td><td class="r">{{ U.fmtTien(tl.xem.tinh.tien_nuoc) }}đ</td></tr>
              <tr><td>Phí dịch vụ</td><td class="r">{{ U.fmtTien(tl.xem.tinh.dich_vu) }}đ</td></tr>
              <tr v-if="tl.xem.tinh.thu_khac"><td>Thu khác</td><td class="r">{{ U.fmtTien(tl.xem.tinh.thu_khac) }}đ</td></tr>
              <tr v-if="tl.xem.tinh.giam_tru"><td>Giảm trừ</td><td class="r">-{{ U.fmtTien(tl.xem.tinh.giam_tru) }}đ</td></tr>
              <tr><td><b>Tổng cần thu</b></td><td class="r"><b>{{ U.fmtTien(tl.xem.tinh.can_thu) }}đ</b></td></tr>
              <tr v-if="tl.xem.tinh.tru_coc"><td>Trừ tiền cọc</td><td class="r">-{{ U.fmtTien(tl.xem.tinh.tru_coc) }}đ</td></tr>
              <tr><td><b>{{ tl.xem.khach_phai_tra > 0 ? 'Khách phải trả thêm' : 'Khách không phải trả thêm' }}</b></td><td class="r"><b :class="tl.xem.khach_phai_tra > 0 ? 'down' : ''">{{ U.fmtTien(tl.xem.khach_phai_tra) }}đ</b></td></tr>
              <tr><td><b>Hoàn lại cho khách</b> <span class="muted sm">(tiền cọc còn lại{{ tl.xem.tinh.tong_thu < 0 ? ' + hoàn tiền thừa' : '' }})</span></td><td class="r"><b class="up">{{ U.fmtTien(tl.xem.hoan_tra_tong) }}đ</b></td></tr>
            </tbody></table>
            <div v-if="tl.qr && tl.qr.url" class="center mt-12"><img :src="tl.qr.url" alt="Mã QR thanh toán" style="width:180px"><div class="muted sm">Quét để thanh toán · nội dung: {{ tl.qr.noi_dung }}</div></div>
          </div>
          <div v-if="tl.loi" class="err-text">{{ tl.loi }}</div>
          <template #footer><button class="btn" @click="tl = null">Huỷ</button><button class="btn btn-danger" :disabled="tl.dang || !tl.xem || tlDaDoi" @click="xacNhanTl"><nt-icon name="check" :size="15" /> Xác nhận thanh lý</button></template>
        </nt-modal>

        <!-- In hợp đồng -->
        <nt-modal v-if="pr" :title="'In hợp đồng ' + pr.so_hd" icon="printer" :width="900" @close="pr = null">
          <div class="row" style="margin-bottom:10px"><span class="muted">Mẫu:</span>
            <select class="sel" style="width:280px" :value="pr.mauId" aria-label="Chọn mẫu hợp đồng" @change="moIn($event.target.value)"><option value="">{{ pr.ten_mau }} (đang dùng)</option><option v-for="m in mauList" :key="m.id" :value="m.id">{{ m.ten_mau }}</option></select>
            <span class="grow"></span><span class="muted sm">Chỗ còn trống ghi tay bằng dấu chấm.</span></div>
          <iframe ref="frame" class="print-frame" :srcdoc="srcdoc" sandbox="allow-same-origin allow-modals" title="Bản xem trước hợp đồng"></iframe>
          <template #footer><button class="btn" @click="pr = null">Đóng</button><button class="btn btn-primary" @click="inRa"><nt-icon name="printer" :size="15" /> In / Lưu PDF</button></template>
        </nt-modal>

        <!-- Dán link / xem ảnh -->
        <nt-modal v-if="lk" title="Dán liên kết" icon="link" :width="460" persistent @close="lk = null">
          <div class="field"><label>Link (https://...)</label><input class="inp" v-model="lk.link" aria-label="Link tệp"></div><div class="field mt-12"><label>Tên gọi</label><input class="inp" v-model="lk.ten" placeholder="Hợp đồng đã ký"></div>
          <div v-if="lk.loi" class="err-text">{{ lk.loi }}</div>
          <template #footer><button class="btn" @click="lk = null">Huỷ</button><button class="btn btn-primary" @click="luuLink">Lưu</button></template>
        </nt-modal>
        <nt-modal v-if="xemAnh" :title="xemAnh.ten" icon="camera" :width="900" @close="xemAnh = null"><img :src="xemAnh.url" :alt="xemAnh.ten" style="max-width:100%;display:block;margin:0 auto"></nt-modal>
      </div>`
  };
})(window.NT = window.NT || {});
