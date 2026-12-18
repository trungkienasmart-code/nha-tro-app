/* thu-tien.js — Thu tiền: phiếu thu theo kỳ, danh sách chưa thu, lập phiếu (tính tiền trực tiếp + mã QR), sửa/xoá/in */
(function (NT) {
  const { ref, reactive, computed, watch, onMounted } = Vue;
  const U = NT.util;
  NT.pages = NT.pages || {};
  const PAGE = 15;
  const so = function (v) { return v === '' || v === null || v === undefined ? NaN : Number(v); };
  const HT_MAU = { tien_mat: '#ee8a2b', chuyen_khoan: '#3b82f6' };

  NT.pages.ThuTien = {
    setup() {
      const S = NT.store, st = S.state, route = NT.route;
      const dsP = ref(null), tong = ref(null), hdList = ref(null), loi = ref(''), dang = ref(false);
      const ky = ref(U.thangHienTai()), locCs = ref(''), locHt = ref(''), tim = ref(''), tab = ref('da_thu'), trang = ref(1);
      const f = ref(null), pr = ref(null), frame = ref(null);
      let seq = 0;

      const ghi = computed(function () { return S.coTheGhi('phieu_thu_lap'); });
      const sua = computed(function () { return S.coTheGhi('phieu_thu_sua'); });
      const kyOpts = computed(function () { return U.dsKy(12); });
      const coSoList = computed(function () { return st.boot ? st.boot.coSo : []; });
      const tatCaKy = computed(function () { return ky.value === 'ALL'; });

      async function tai() {
        loi.value = ''; dang.value = !dsP.value;
        try {
          const q = tatCaKy.value ? { tu: '2000-01-01', den: '2099-12-31' } : { ky: ky.value };
          const r = await Promise.all([NT.api.call('phieuThu.ds', q), NT.api.call('hopDong.ds')]);
          dsP.value = r[0].phieuThu; tong.value = r[0].tong; hdList.value = r[1].hopDong;
        } catch (e) { loi.value = e.message; } finally { dang.value = false; }
      }
      async function sauKhiDoi() { await tai(); S.taiThongKe().catch(function () {}); }

      function xuLyLienKet() {
        const q = route.query;
        if (q.hd && ghi.value) moThu(q.hd, '');
        else if (q.lap === '1' && ghi.value) moThu('', '');
        if (q.hd || q.lap) { try { history.replaceState(null, '', '#/thu-tien'); } catch (e) {} route.query = {}; }
      }
      onMounted(function () { tai().then(xuLyLienKet); });
      watch(function () { return st.refreshKey; }, tai);
      watch(ky, function () { trang.value = 1; tai(); });
      watch([locCs, locHt, tim, tab], function () { trang.value = 1; });
      watch(function () { return route.query.hd + '|' + route.query.lap; }, function () { if (dsP.value) xuLyLienKet(); });

      /* ------------------------ danh sách đã thu ------------------------ */
      const khop = function (qn, arr) { return !qn || U.boDau(arr.join(' ')).indexOf(qn) >= 0; };
      const daThu = computed(function () {
        const qn = U.boDau(tim.value.trim());
        return (dsP.value || []).filter(function (x) {
          if (locCs.value && x.co_so_id !== locCs.value) return false;
          if (locHt.value && x.hinh_thuc !== locHt.value) return false;
          return khop(qn, [x.so_hd, x.phong_ten, x.co_so_ma, x.dai_dien_ten, x.nguoi_thu]);
        });
      });
      const tongLoc = computed(function () {
        const t = { phong: 0, dien: 0, nuoc: 0, dv: 0, gt: 0, tong: 0 };
        daThu.value.forEach(function (x) { t.phong += Number(x.tien_phong) || 0; t.dien += Number(x.tien_dien) || 0; t.nuoc += Number(x.tien_nuoc) || 0; t.dv += (Number(x.dich_vu) || 0) + (Number(x.thu_khac) || 0); t.gt += Number(x.giam_tru) || 0; t.tong += Number(x.tong_thu) || 0; });
        return t;
      });
      /* ------------------------ danh sách chưa thu ------------------------ */
      const chuaThu = computed(function () {
        if (tatCaKy.value || !hdList.value || !dsP.value) return [];
        const cuoi = U.cuoiThang(ky.value), da = {}, qn = U.boDau(tim.value.trim());
        dsP.value.forEach(function (x) { if (x.loai_phieu === 'thang') da[x.hop_dong_id] = true; });
        const ngayHan = Math.min(parseInt(S.caiDat('han_thanh_toan_ngay'), 10) || 5, +cuoi.slice(8, 10));
        const han = ky.value + '-' + U.pad2(ngayHan);
        return hdList.value.filter(function (h) {
          return h.trang_thai === 'hieu_luc' && String(h.ngay_nhan_phong).slice(0, 10) <= cuoi && !da[h.id] && (!locCs.value || h.co_so_id === locCs.value) && khop(qn, [h.so_hd, h.phong_ten, h.co_so_ma, h.dai_dien_ten]);
        }).map(function (h) { return Object.assign({}, h, { han: han, quaHan: U.homNay() > han }); }).sort(function (a, b) { return String(a.phong_ten).localeCompare(String(b.phong_ten), 'vi', { numeric: true }); });
      });
      const dsHienThi = computed(function () { return tab.value === 'chua_thu' ? chuaThu.value : daThu.value; });
      const soTrang = computed(function () { return Math.max(1, Math.ceil(dsHienThi.value.length / PAGE)); });
      const hang = computed(function () { const t = Math.min(trang.value, soTrang.value); return dsHienThi.value.slice((t - 1) * PAGE, t * PAGE); });
      const cacTrang = computed(function () { const n = soTrang.value, t = Math.min(trang.value, n), r = []; for (let i = Math.max(1, t - 2); i <= Math.min(n, t + 2); i++) r.push(i); return r; });

      /* ------------------------ form lập phiếu ------------------------ */
      const hdChon = computed(function () {
        const g = {};
        (hdList.value || []).filter(function (h) { return h.trang_thai === 'hieu_luc'; }).forEach(function (h) { (g[h.co_so_ten] = g[h.co_so_ten] || []).push(h); });
        return Object.keys(g).map(function (k) { return { cs: k, ds: g[k].sort(function (a, b) { return String(a.phong_ten).localeCompare(String(b.phong_ten), 'vi', { numeric: true }); }) }; });
      });

      function bieuMau(o) {
        return reactive(Object.assign({ mode: 'moi', id: '', hop_dong_id: '', ky: '', kt: null, dien_cuoi: '', nuoc_cuoi: '', doi: false, d_cu: '', d_moi: '', n_cu: '', n_moi: '',
          dich_vu: '', thu_khac: '', giam_tru: '', ngay_thu: U.homNay(), hinh_thuc: 'tien_mat', ghi_chu: '', tinh: null, qr: null, canh_bao: [], loiTinh: '', dangTinh: false, dang: false, loi: '' }, o || {}));
      }
      async function moThu(hdId, kyMacDinh) {
        f.value = bieuMau({ ky: kyMacDinh || '' });
        if (!hdList.value) await tai();
        if (hdId) await chonHd(hdId, kyMacDinh);
      }
      async function chonHd(id, kyYeuCau) {
        const x = f.value;
        x.hop_dong_id = id; x.kt = null; x.tinh = null; x.qr = null; x.loiTinh = ''; x.canh_bao = []; x.loi = '';
        if (!id) return;
        try {
          const r = await NT.api.call('phieuThu.moi', { hop_dong_id: id, ky: kyYeuCau || undefined });
          if (f.value !== x) return;
          x.kt = r; x.ky = r.ky; x.dich_vu = r.dich_vu_mac_dinh;
          baoTrangThaiKy(x);
        } catch (e) { x.loiTinh = e.message; }
      }
      function baoTrangThaiKy(x) {
        x.loiTinh = x.kt.da_co_phieu ? 'Hợp đồng này đã có phiếu thu kỳ ' + U.fmtKy(x.kt.ky) + '. Hãy chọn kỳ khác hoặc sửa phiếu đã lập.' : (x.kt.ngoai_thoi_han ? 'Kỳ ' + U.fmtKy(x.kt.ky) + ' nằm ngoài thời gian thuê của hợp đồng.' : '');
      }
      async function doiKy() {
        const x = f.value;
        if (!x.hop_dong_id || x.mode !== 'moi' || !/^\d{4}-\d{2}$/.test(x.ky)) return;
        x.tinh = null; x.qr = null;
        try { const r = await NT.api.call('phieuThu.moi', { hop_dong_id: x.hop_dong_id, ky: x.ky }); if (f.value !== x) return; x.kt = r; baoTrangThaiKy(x); } catch (e) { x.loiTinh = e.message; }
      }

      function moSua(x) {
        const cs = coSoList.value.filter(function (c) { return c.id === x.co_so_id; })[0] || {};
        const cach = cs.cach_tinh_nuoc || 'm3';
        f.value = bieuMau({
          mode: 'sua', id: x.id, hop_dong_id: x.hop_dong_id, ky: x.ky,
          kt: { hop_dong: { so_hd: x.so_hd, phong_ten: x.phong_ten, co_so_ten: x.co_so_ten, co_so_ma: x.co_so_ma, dai_dien_ten: x.dai_dien_ten }, ky: x.ky, da_co_phieu: false, ngoai_thoi_han: false, tien_phong: {},
            dien_dau: Number(x.dien_dau), nuoc_dau: cach === 'm3' ? Number(x.nuoc_dau) : null, cach_tinh_nuoc: cach, don_gia_dien: Number(x.don_gia_dien), don_gia_nuoc: Number(x.don_gia_nuoc), co_qr: !!(cs.ma_ngan_hang && cs.so_tai_khoan) },
          dien_cuoi: Number(x.dien_cuoi), nuoc_cuoi: cach === 'm3' ? Number(x.nuoc_cuoi) : '', dich_vu: Number(x.dich_vu) || 0, thu_khac: Number(x.thu_khac) || '', giam_tru: Number(x.giam_tru) || '',
          ngay_thu: String(x.ngay_thu).slice(0, 10), hinh_thuc: x.hinh_thuc || 'tien_mat', ghi_chu: x.ghi_chu || ''
        });
      }

      function sanSang(x) {
        return !!(x && x.kt && !x.kt.da_co_phieu && !x.kt.ngoai_thoi_han && !isNaN(so(x.dien_cuoi)) && (x.kt.cach_tinh_nuoc !== 'm3' || !isNaN(so(x.nuoc_cuoi))));
      }
      function payloadTinh(x) {
        if (!sanSang(x)) return null;
        const p = { hop_dong_id: x.hop_dong_id, ky: x.ky, dien_cuoi: so(x.dien_cuoi) };
        if (x.kt.cach_tinh_nuoc === 'm3') p.nuoc_cuoi = so(x.nuoc_cuoi);
        if (so(x.dich_vu) >= 0) p.dich_vu = Number(x.dich_vu);
        if (so(x.thu_khac) >= 0) p.thu_khac = Number(x.thu_khac);
        if (so(x.giam_tru) >= 0) p.giam_tru = Number(x.giam_tru);
        if (x.doi) {
          p.doi_dong_ho = { dien: { chi_so_cuoi_cu: so(x.d_cu), chi_so_dau_moi: so(x.d_moi) } };
          if (x.kt.cach_tinh_nuoc === 'm3') p.doi_dong_ho.nuoc = { chi_so_cuoi_cu: so(x.n_cu), chi_so_dau_moi: so(x.n_moi) };
        }
        if (x.id) p.phieu_id = x.id;
        return p;
      }
      async function tinhLai() {
        const x = f.value;
        if (!x) return;
        const p = payloadTinh(x);
        if (!p) { x.tinh = null; x.qr = null; x.canh_bao = []; return; }
        const my = ++seq;
        x.dangTinh = true;
        try {
          const r = await NT.api.call('phieuThu.tinh', p);
          if (my !== seq || f.value !== x) return;
          x.tinh = r.tinh; x.qr = r.qr; x.canh_bao = r.canh_bao || []; x.loiTinh = '';
        } catch (e) {
          if (my !== seq) return;
          x.tinh = null; x.qr = null; x.canh_bao = []; x.loiTinh = e.message;
        } finally { if (my === seq && f.value === x) x.dangTinh = false; }
      }
      const tinhTre = U.debounce(tinhLai, 350);
      watch(function () { return f.value ? JSON.stringify(payloadTinh(f.value)) : ''; }, function () { tinhTre(); });

      async function luu(inSau) {
        const x = f.value;
        if (!x.kt) { x.loi = 'Vui lòng chọn hợp đồng.'; return; }
        if (!sanSang(x)) { x.loi = x.loiTinh || 'Vui lòng nhập chỉ số điện' + (x.kt.cach_tinh_nuoc === 'm3' ? ' và chỉ số nước' : '') + ' cuối kỳ.'; return; }
        if (!x.tinh) { x.loi = x.loiTinh || 'Chưa tính được phiếu thu, hãy kiểm tra lại số liệu.'; return; }
        x.loi = ''; x.dang = true;
        try {
          const p = Object.assign(payloadTinh(x), { hinh_thuc: x.hinh_thuc, ngay_thu: x.ngay_thu, ghi_chu: x.ghi_chu });
          let r;
          if (x.id) { p.id = x.id; r = await NT.api.call('phieuThu.sua', p); } else { delete p.phieu_id; r = await NT.api.call('phieuThu.lap', p); }
          S.toast((x.id ? 'Đã cập nhật phiếu thu ' : 'Đã ghi nhận phiếu thu ') + U.fmtTien(r.tong_thu) + 'đ.');
          f.value = null;
          await sauKhiDoi();
          if (inSau && r.id) moIn(r.id);
        } catch (e) { x.loi = e.message; } finally { x.dang = false; }
      }

      /* ------------------------ gửi khách / in / xoá ------------------------ */
      function tenNH(ma) { const b = U.NGAN_HANG.filter(function (x) { return x[0] === String(ma); })[0]; return b ? b[1] : ma; }
      function tinNhan(x) {
        const t = x.tinh, h = x.kt.hop_dong, m3 = x.kt.cach_tinh_nuoc === 'm3', d = U.fmtTien, L = [];
        L.push(h.phong_ten + ' - ' + h.co_so_ten + ' - kỳ ' + U.fmtKy(x.ky));
        L.push('- Tiền phòng: ' + d(t.tien_phong) + 'đ' + (t.so_ngay_o && !t.nguyen_ky ? ' (' + t.so_ngay_o + ' ngày)' : ''));
        L.push('- Tiền điện: ' + t.so_dien + ' kWh (' + x.kt.dien_dau + ' → ' + x.dien_cuoi + ') = ' + d(t.tien_dien) + 'đ');
        L.push('- Tiền nước: ' + (m3 ? t.so_nuoc + ' m³ (' + x.kt.nuoc_dau + ' → ' + x.nuoc_cuoi + ') = ' : '') + d(t.tien_nuoc) + 'đ');
        L.push('- Phí dịch vụ: ' + d(t.dich_vu) + 'đ');
        if (t.thu_khac) L.push('- Thu khác: ' + d(t.thu_khac) + 'đ');
        if (t.giam_tru) L.push('- Giảm trừ: -' + d(t.giam_tru) + 'đ');
        L.push('TỔNG CỘNG: ' + d(t.tong_thu) + ' đồng');
        if (x.qr && x.qr.da_cau_hinh) {
          L.push('Chuyển khoản: ' + tenNH(x.qr.ngan_hang) + ' - STK ' + x.qr.so_tai_khoan + (x.qr.ten_tai_khoan ? ' - ' + x.qr.ten_tai_khoan : ''));
          L.push('Nội dung: ' + x.qr.noi_dung); L.push('Mã QR: ' + x.qr.url);
        }
        return L.join('\n');
      }
      async function chepTin() { const ok = await U.copy(tinNhan(f.value)); S.toast(ok ? 'Đã sao chép tin nhắn, dán vào Zalo gửi khách.' : 'Không sao chép được, hãy thử lại.', ok ? 'ok' : 'err'); }
      function moQr() { if (f.value.qr && f.value.qr.url) window.open(f.value.qr.url, '_blank', 'noopener,noreferrer'); }

      async function moIn(id) {
        try { const r = await NT.api.call('phieuThu.in', { id: id }); pr.value = { html: r.html, css: r.css, so_hd: r.so_hd }; } catch (e) { S.loi(e); }
      }
      const srcdoc = computed(function () {
        return pr.value ? '<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>' + pr.value.css + '@media screen{body{padding:14mm 12mm;background:#fff}}@media print{body{padding:0}}</style></head><body>' + pr.value.html + '</body></html>' : '';
      });
      function inRa() { const w = frame.value && frame.value.contentWindow; if (w) { w.focus(); w.print(); } }

      async function xoa(x) {
        const ok = await S.xacNhan({ tieuDe: 'Xoá phiếu thu', noiDung: 'Xoá phiếu thu kỳ ' + U.fmtKy(x.ky) + ' của ' + x.phong_ten + ' (' + U.fmtTien(x.tong_thu) + 'đ)? Chỉ số điện nước của phiếu cũng được huỷ, kỳ này sẽ trở lại trạng thái chưa thu.', nutOk: 'Xoá', nguyHiem: true });
        if (!ok) return;
        try { await NT.api.call('phieuThu.xoa', { id: x.id }); S.toast('Đã xoá phiếu thu.'); await sauKhiDoi(); } catch (e) { S.loi(e); }
      }
      const duocSua = function (x) { return sua.value && x.loai_phieu === 'thang' && x.moi_nhat; };

      return { st, S, U, dsP, tong, loi, dang, ky, kyOpts, locCs, locHt, tim, tab, trang, ghi, sua, coSoList, tatCaKy, daThu, chuaThu, tongLoc, dsHienThi, hang, soTrang, cacTrang, PAGE, tai,
        f, hdChon, moThu, chonHd, doiKy, moSua, sanSang, luu, chepTin, moQr, pr, srcdoc, frame, moIn, inRa, xoa, duocSua, HT_MAU, HT: U.HINH_THUC, go: function (a, b) { NT.go(a, b); } };
    },
    template: `
      <div class="page">
        <div class="page-head"><div><h1>Thu tiền</h1><p>Phiếu thu tiền phòng, điện, nước, dịch vụ theo từng kỳ hàng tháng.</p></div></div>
        <div class="toolbar">
          <select class="sel" style="width:150px" v-model="ky" aria-label="Chọn kỳ"><option value="ALL">Tất cả kỳ</option><option v-for="k in kyOpts" :key="k.v" :value="k.v">Kỳ {{ k.t }}</option></select>
          <select class="sel" style="width:170px" v-model="locCs" aria-label="Lọc cơ sở"><option value="">Tất cả cơ sở</option><option v-for="c in coSoList" :key="c.id" :value="c.id">{{ c.ten }}</option></select>
          <select class="sel" style="width:150px" v-model="locHt" aria-label="Lọc hình thức"><option value="">Mọi hình thức</option><option value="tien_mat">Tiền mặt</option><option value="chuyen_khoan">Chuyển khoản</option></select>
          <input class="inp" style="width:260px" v-model="tim" placeholder="Tìm số HĐ, phòng, người nộp..." aria-label="Tìm phiếu thu">
          <span class="grow"></span>
          <button v-if="ghi" class="btn btn-primary" @click="moThu('', '')"><nt-icon name="plus" :size="16" /> Thu tiền</button>
        </div>
        <div v-if="!tatCaKy" class="tabs">
          <button class="tab" :class="{ on: tab === 'da_thu' }" @click="tab = 'da_thu'">Đã thu ({{ daThu.length }})</button>
          <button class="tab" :class="{ on: tab === 'chua_thu' }" @click="tab = 'chua_thu'">Chưa thu ({{ chuaThu.length }})</button>
        </div>

        <div v-if="loi" class="card"><div class="empty"><nt-icon name="triangle-alert" :size="32" /><div>{{ loi }}</div><button class="btn mt-12" @click="tai">Thử lại</button></div></div>
        <div v-else-if="dang" class="loading"><span class="spin"></span> Đang tải phiếu thu...</div>
        <div v-else-if="tab === 'chua_thu' && !tatCaKy" class="card">
          <div class="card-h"><nt-icon name="hourglass" :size="17" /> Chưa thu kỳ {{ U.fmtKy(ky) }} <span class="aside">{{ chuaThu.length }} phòng · tiền phòng dự kiến {{ U.fmtTien(chuaThu.reduce((s, h) => s + Number(h.gia_thue), 0)) }}đ</span></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Phòng</th><th>Hợp đồng</th><th>Khách đại diện</th><th class="r">Giá thuê</th><th>Hạn nộp</th><th></th></tr></thead><tbody>
            <tr v-for="h in hang" :key="h.id"><td><b>{{ h.phong_ten }}</b><div class="muted sm">{{ h.co_so_ten }}</div></td><td>{{ h.so_hd }}</td><td>{{ h.dai_dien_ten }}</td><td class="r">{{ U.fmtTien(h.gia_thue) }}đ</td>
              <td class="nowrap">{{ U.fmtNgay(h.han) }} <span v-if="h.quaHan" class="badge b-red">Quá hạn nộp</span></td>
              <td class="r"><button v-if="ghi" class="btn btn-sm btn-primary" :aria-label="'Thu tiền ' + h.phong_ten" @click="moThu(h.id, ky)"><nt-icon name="hand-coins" :size="14" /> Thu tiền</button></td></tr>
            <tr v-if="!hang.length"><td colspan="6"><div class="empty"><nt-icon name="circle-check" :size="32" /><div>Tất cả phòng đã thu tiền kỳ {{ U.fmtKy(ky) }}.</div></div></td></tr>
          </tbody></table></div>
        </div>
        <div v-else class="card">
          <div class="card-h"><nt-icon name="hand-coins" :size="17" /> Phiếu thu <span class="aside">{{ daThu.length }} phiếu · tổng {{ U.fmtTien(tongLoc.tong) }}đ</span></div>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>Ngày thu</th><th>Kỳ</th><th>Phòng</th><th>Hợp đồng</th><th class="r">Tiền phòng</th><th class="r">Điện</th><th class="r">Nước</th><th class="r">Dịch vụ</th><th class="r">Giảm trừ</th><th class="r">Tổng thu</th><th>Hình thức</th><th>Người thu</th><th></th></tr></thead>
            <tbody>
              <tr v-for="x in hang" :key="x.id">
                <td class="nowrap">{{ U.fmtNgay(x.ngay_thu) }}</td><td><b>{{ U.fmtKy(x.ky) }}</b><span v-if="x.loai_phieu === 'tra_phong'" class="badge b-gray" style="margin-left:4px">Tất toán</span></td>
                <td><b>{{ x.phong_ten }}</b><div class="muted sm">{{ x.co_so_ten }}</div></td><td>{{ x.so_hd }}<div class="muted sm">{{ x.dai_dien_ten }}</div></td>
                <td class="r">{{ U.fmtTien(x.tien_phong) }}</td><td class="r">{{ U.fmtTien(x.tien_dien) }}<div class="muted sm">{{ x.so_dien }} kWh</div></td>
                <td class="r">{{ U.fmtTien(x.tien_nuoc) }}<div class="muted sm" v-if="x.nuoc_dau !== ''">{{ x.so_nuoc }} m³</div></td>
                <td class="r">{{ U.fmtTien((Number(x.dich_vu) || 0) + (Number(x.thu_khac) || 0)) }}</td><td class="r">{{ Number(x.giam_tru) ? '-' + U.fmtTien(x.giam_tru) : '' }}</td>
                <td class="r"><b>{{ U.fmtTien(x.tong_thu) }}</b></td>
                <td class="nowrap"><span class="ht-dot" :style="{ background: HT_MAU[x.hinh_thuc] || '#9aa5b1' }"></span>{{ HT[x.hinh_thuc] || '' }}</td><td>{{ x.nguoi_thu }}</td>
                <td class="nowrap" style="width:130px">
                  <button class="icon-btn" :aria-label="'In phiếu thu ' + x.phong_ten + ' kỳ ' + U.fmtKy(x.ky)" title="In phiếu thu" @click="moIn(x.id)"><nt-icon name="printer" :size="16" /></button>
                  <button class="icon-btn" :aria-label="'Xem hợp đồng ' + x.so_hd" title="Xem hợp đồng" @click="go('hop-dong', { id: x.hop_dong_id })"><nt-icon name="file-text" :size="16" /></button>
                  <template v-if="duocSua(x)"><button class="icon-btn" :aria-label="'Sửa phiếu thu ' + x.phong_ten" title="Sửa" @click="moSua(x)"><nt-icon name="pencil" :size="16" /></button><button class="icon-btn" :aria-label="'Xoá phiếu thu ' + x.phong_ten" title="Xoá" @click="xoa(x)"><nt-icon name="trash-2" :size="16" /></button></template>
                </td>
              </tr>
              <tr v-if="!hang.length"><td colspan="13"><div class="empty"><nt-icon name="hand-coins" :size="32" /><div>{{ dsP && dsP.length ? 'Không có phiếu nào khớp bộ lọc.' : 'Chưa có phiếu thu nào trong kỳ này.' }}</div></div></td></tr>
            </tbody>
            <tfoot v-if="daThu.length"><tr><td colspan="4">Tổng {{ daThu.length }} phiếu</td><td class="r">{{ U.fmtTien(tongLoc.phong) }}</td><td class="r">{{ U.fmtTien(tongLoc.dien) }}</td><td class="r">{{ U.fmtTien(tongLoc.nuoc) }}</td><td class="r">{{ U.fmtTien(tongLoc.dv) }}</td><td class="r">{{ tongLoc.gt ? '-' + U.fmtTien(tongLoc.gt) : '' }}</td><td class="r">{{ U.fmtTien(tongLoc.tong) }}</td><td colspan="3"></td></tr></tfoot>
          </table></div>
        </div>
        <div v-if="!loi && !dang" class="tbl-foot row" style="background:transparent;border:0">
          <span>Hiển thị {{ dsHienThi.length ? (Math.min(trang, soTrang) - 1) * PAGE + 1 : 0 }}–{{ Math.min(Math.min(trang, soTrang) * PAGE, dsHienThi.length) }} / {{ dsHienThi.length }}</span><span class="grow"></span>
          <button class="btn btn-sm" :disabled="trang <= 1" aria-label="Trang trước" @click="trang--"><nt-icon name="chevron-left" :size="14" /></button>
          <button v-for="p in cacTrang" :key="p" class="btn btn-sm" :class="{ 'btn-primary': p === Math.min(trang, soTrang) }" @click="trang = p">{{ p }}</button>
          <button class="btn btn-sm" :disabled="trang >= soTrang" aria-label="Trang sau" @click="trang++"><nt-icon name="chevron-right" :size="14" /></button>
        </div>

        <!-- Lập / sửa phiếu thu -->
        <nt-modal v-if="f" :title="f.mode === 'sua' ? 'Sửa phiếu thu' : 'Thu tiền'" icon="hand-coins" :width="920" persistent @close="f = null">
          <div class="form-grid" style="grid-template-columns:1.6fr 1fr">
            <div class="field"><label>Hợp đồng <span class="req">*</span></label>
              <select v-if="f.mode === 'moi'" class="sel" :value="f.hop_dong_id" aria-label="Chọn hợp đồng" @change="chonHd($event.target.value, '')"><option value="">— Chọn phòng / hợp đồng —</option>
                <optgroup v-for="g in hdChon" :key="g.cs" :label="g.cs"><option v-for="h in g.ds" :key="h.id" :value="h.id">{{ h.phong_ten }} · {{ h.dai_dien_ten }} · {{ h.so_hd }}</option></optgroup></select>
              <div v-else class="inp" style="display:flex;align-items:center;background:#f6f8fa"><b>{{ f.kt.hop_dong.phong_ten }}</b>&nbsp;· {{ f.kt.hop_dong.dai_dien_ten }} · {{ f.kt.hop_dong.so_hd }}</div></div>
            <div class="field"><label>Kỳ thu</label><input class="inp" type="month" v-model="f.ky" :disabled="f.mode === 'sua'" aria-label="Kỳ thu" @change="doiKy"></div>
          </div>
          <div v-if="f.loiTinh && !f.tinh" class="warn-box mt-12">{{ f.loiTinh }}</div>

          <template v-if="f.kt">
            <div class="grid3 mt-12" style="grid-template-columns:1fr 1fr">
              <div class="card card-b">
                <div class="sec-title" style="margin:0 0 8px"><nt-icon name="trending-up" :size="14" /> Chỉ số điện nước</div>
                <div class="form-grid" style="grid-template-columns:1fr 1fr;gap:8px 12px">
                  <div class="field"><label>Điện đầu kỳ (kWh)</label><input class="inp num" :value="f.kt.dien_dau" disabled aria-label="Điện đầu kỳ"></div>
                  <div class="field"><label>Điện cuối kỳ (kWh) <span class="req">*</span></label><input class="inp num" type="number" min="0" step="any" v-model="f.dien_cuoi" aria-label="Điện cuối kỳ"></div>
                  <template v-if="f.kt.cach_tinh_nuoc === 'm3'">
                    <div class="field"><label>Nước đầu kỳ (m³)</label><input class="inp num" :value="f.kt.nuoc_dau" disabled aria-label="Nước đầu kỳ"></div>
                    <div class="field"><label>Nước cuối kỳ (m³) <span class="req">*</span></label><input class="inp num" type="number" min="0" step="any" v-model="f.nuoc_cuoi" aria-label="Nước cuối kỳ"></div>
                  </template>
                  <div v-else class="muted sm span2">Cơ sở này tính nước {{ f.kt.cach_tinh_nuoc === 'khoan' ? 'khoán theo phòng' : 'theo số người ở' }}, không cần nhập chỉ số nước.</div>
                </div>
                <label class="check mt-8 sm"><input type="checkbox" v-model="f.doi"> Kỳ này có thay đồng hồ</label>
                <div v-if="f.doi" class="form-grid mt-8" style="grid-template-columns:1fr 1fr;gap:8px 12px">
                  <div class="field"><label>Điện: cuối đồng hồ cũ</label><input class="inp num" type="number" step="any" v-model="f.d_cu"></div><div class="field"><label>Điện: đầu đồng hồ mới</label><input class="inp num" type="number" step="any" v-model="f.d_moi"></div>
                  <template v-if="f.kt.cach_tinh_nuoc === 'm3'"><div class="field"><label>Nước: cuối đồng hồ cũ</label><input class="inp num" type="number" step="any" v-model="f.n_cu"></div><div class="field"><label>Nước: đầu đồng hồ mới</label><input class="inp num" type="number" step="any" v-model="f.n_moi"></div></template>
                </div>
                <div class="form-grid mt-12" style="grid-template-columns:1fr 1fr 1fr;gap:8px 12px">
                  <div class="field"><label>Phí dịch vụ</label><nt-money v-model="f.dich_vu" /></div><div class="field"><label>Thu khác</label><nt-money v-model="f.thu_khac" /></div><div class="field"><label>Giảm trừ</label><nt-money v-model="f.giam_tru" /></div>
                  <div class="field"><label>Ngày thu</label><input class="inp" type="date" v-model="f.ngay_thu" aria-label="Ngày thu"></div>
                  <div class="field"><label>Hình thức</label><select class="sel" v-model="f.hinh_thuc" aria-label="Hình thức thu"><option value="tien_mat">Tiền mặt</option><option value="chuyen_khoan">Chuyển khoản</option></select></div>
                  <div class="field"><label>Ghi chú</label><input class="inp" v-model="f.ghi_chu"></div>
                </div>
              </div>

              <div class="preview">
                <div class="sec-title" style="margin:0 0 8px"><nt-icon name="banknote" :size="14" /> Tiền phải thu <span v-if="f.dangTinh" class="spin" style="margin-left:6px"></span></div>
                <div v-if="!f.tinh" class="muted">{{ f.loiTinh || 'Nhập chỉ số cuối kỳ để xem số tiền.' }}</div>
                <template v-else>
                  <table class="tbl" style="font-size:12.5px"><tbody>
                    <tr><td>Tiền phòng <span class="muted sm" v-if="f.tinh.so_ngay_o && !f.tinh.nguyen_ky">({{ f.tinh.so_ngay_o }} ngày)</span></td><td class="r">{{ U.fmtTien(f.tinh.tien_phong) }}đ</td></tr>
                    <tr><td>Điện <span class="muted sm">({{ f.tinh.so_dien }} kWh × {{ U.fmtTien(f.tinh.don_gia_dien) }}đ)</span></td><td class="r">{{ U.fmtTien(f.tinh.tien_dien) }}đ</td></tr>
                    <tr><td>Nước <span class="muted sm" v-if="f.kt.cach_tinh_nuoc === 'm3'">({{ f.tinh.so_nuoc }} m³ × {{ U.fmtTien(f.tinh.don_gia_nuoc) }}đ)</span></td><td class="r">{{ U.fmtTien(f.tinh.tien_nuoc) }}đ</td></tr>
                    <tr><td>Dịch vụ</td><td class="r">{{ U.fmtTien(f.tinh.dich_vu) }}đ</td></tr>
                    <tr v-if="f.tinh.thu_khac"><td>Thu khác</td><td class="r">{{ U.fmtTien(f.tinh.thu_khac) }}đ</td></tr>
                    <tr v-if="f.tinh.giam_tru"><td>Giảm trừ</td><td class="r">-{{ U.fmtTien(f.tinh.giam_tru) }}đ</td></tr>
                  </tbody></table>
                  <div class="row mt-8" style="justify-content:space-between"><b>TỔNG CỘNG</b><span class="tot">{{ U.fmtTien(f.tinh.tong_thu) }}đ</span></div>
                  <div v-for="(c, i) in f.canh_bao" :key="i" class="warn-box mt-8" style="margin-bottom:0">⚠ {{ c }}</div>
                  <div v-if="f.qr && f.qr.da_cau_hinh" class="center mt-12">
                    <img :src="f.qr.url" alt="Mã QR thanh toán" style="width:170px"><div class="muted sm">Nội dung: {{ f.qr.noi_dung }}</div>
                    <div class="row mt-8" style="justify-content:center"><button class="btn btn-sm" type="button" @click="chepTin"><nt-icon name="copy" :size="14" /> Sao chép tin nhắn gửi khách</button><button class="btn btn-sm" type="button" @click="moQr"><nt-icon name="qr-code" :size="14" /> Mở ảnh QR</button></div>
                  </div>
                  <div v-else-if="f.tinh.tong_thu > 0" class="muted sm mt-12">Cơ sở chưa cấu hình ngân hàng và số tài khoản nên chưa có mã QR (cấu hình ở mục Cơ sở &amp; phòng).
                    <div class="mt-8"><button class="btn btn-sm" type="button" @click="chepTin"><nt-icon name="copy" :size="14" /> Sao chép tin nhắn gửi khách</button></div></div>
                </template>
              </div>
            </div>
          </template>
          <div v-if="f.loi" class="err-text">{{ f.loi }}</div>
          <template #footer>
            <button class="btn" type="button" @click="f = null">Huỷ</button>
            <button class="btn" type="button" :disabled="f.dang || !f.tinh" @click="luu(true)"><nt-icon name="printer" :size="15" /> Ghi nhận &amp; in</button>
            <button class="btn btn-primary" type="button" :disabled="f.dang || !f.tinh" @click="luu(false)"><nt-icon name="check" :size="15" /> {{ f.dang ? 'Đang lưu...' : (f.mode === 'sua' ? 'Lưu thay đổi' : 'Ghi nhận đã thu tiền') }}</button>
          </template>
        </nt-modal>

        <!-- In phiếu thu -->
        <nt-modal v-if="pr" :title="'Phiếu thu · ' + pr.so_hd" icon="printer" :width="760" @close="pr = null">
          <iframe ref="frame" class="print-frame" :srcdoc="srcdoc" sandbox="allow-same-origin allow-modals" title="Bản xem trước phiếu thu"></iframe>
          <template #footer><button class="btn" @click="pr = null">Đóng</button><button class="btn btn-primary" @click="inRa"><nt-icon name="printer" :size="15" /> In / Lưu PDF</button></template>
        </nt-modal>
      </div>`
  };
})(window.NT = window.NT || {});
