/* khach.js — Khách thuê: danh sách + hồ sơ từng khách (thông tin, ảnh CCCD 2 mặt, giấy tờ khác) */
(function (NT) {
  const { ref, reactive, computed, watch, onMounted } = Vue;
  const U = NT.util;
  NT.pages = NT.pages || {};
  const PAGE = 15;

  function bieuMauTrong(k) {
    return Object.assign({ id: '', ho_ten: '', cccd: '', ngay_cap: '', noi_cap: '', sdt: '', email: '', ngay_sinh: '', gioi_tinh: '', nghe_nghiep: '', thuong_tru: '', bien_so_xe: '', tam_tru_dang_ky: false, ghi_chu: '' }, k || {});
  }
  const ngay = function (s) { return /^\d{4}-\d{2}-\d{2}/.test(s || '') ? String(s).slice(0, 10) : ''; };

  NT.pages.Khach = {
    setup() {
      const S = NT.store, st = S.state, route = NT.route;
      const ds = ref(null), loi = ref(''), dang = ref(false);
      const tim = ref(route.query.q || ''), loc = ref('tat_ca'), trang = ref(1);
      const fm = ref(null), loiForm = ref(''), dangLuu = ref(false);
      const ct = ref(null), dangCt = ref(false), anh = reactive({ truoc: null, sau: null }), tepKhac = ref([]), dangTep = ref('');
      const lk = ref(null), xem = ref(null);
      const fTruoc = ref(null), fSau = ref(null), fKhac = ref(null);

      const ghi = computed(function () { return S.coTheGhi('khach_ghi'); });
      const xoaDuoc = computed(function () { return S.coTheGhi('hop_dong_ghi'); });
      const xemAnh = computed(function () { return S.quyen('khach_ghi'); });   // tài khoản chỉ xem không xem được ảnh CCCD

      async function tai() {
        loi.value = ''; dang.value = !ds.value;
        try { ds.value = (await NT.api.call('khach.ds')).khach; } catch (e) { loi.value = e.message; } finally { dang.value = false; }
      }
      /* Liên kết ...#/khach?them=1 (nút "Thêm khách" ở Tổng quan) → mở sẵn form, rồi bỏ tham số để tải lại trang không mở lại */
      function xuLyThem() {
        if (route.query.them !== '1' || !ghi.value) return;
        moForm(null);
        try { history.replaceState(null, '', '#/khach'); } catch (e) {}
        route.query = {};
      }
      onMounted(function () { tai().then(xuLyThem); });
      watch(function () { return route.query.them; }, function () { if (ds.value) xuLyThem(); });
      watch(function () { return st.refreshKey; }, tai);
      watch(function () { return route.query.q; }, function (v) { if (v !== undefined) { tim.value = v; trang.value = 1; } });
      watch([tim, loc], function () { trang.value = 1; });

      const danhSach = computed(function () {
        const qn = U.boDau(tim.value.trim());
        return (ds.value || []).filter(function (k) {
          if (loc.value === 'dang_o' && !k.dang_o) return false;
          if (loc.value === 'chua_o' && k.dang_o) return false;
          if (loc.value === 'thieu_cccd' && !k.thieu_cccd) return false;
          if (!qn) return true;
          return U.boDau([k.ho_ten, k.cccd, k.sdt, k.phong, k.nghe_nghiep, k.bien_so_xe].join(' ')).indexOf(qn) >= 0;
        }).sort(function (a, b) { return String(a.ho_ten).localeCompare(String(b.ho_ten), 'vi'); });
      });
      const soTrang = computed(function () { return Math.max(1, Math.ceil(danhSach.value.length / PAGE)); });
      const hang = computed(function () { const t = Math.min(trang.value, soTrang.value); return danhSach.value.slice((t - 1) * PAGE, t * PAGE); });
      const thongKe = computed(function () {
        const a = ds.value || [];
        return { tong: a.length, dangO: a.filter(function (k) { return k.dang_o; }).length, thieu: a.filter(function (k) { return k.thieu_cccd; }).length };
      });
      const cacTrang = computed(function () {
        const n = soTrang.value, t = Math.min(trang.value, n), r = [];
        for (let i = Math.max(1, t - 2); i <= Math.min(n, t + 2); i++) r.push(i);
        return r;
      });

      /* ------------------------ thêm / sửa ------------------------ */
      function moForm(k) {
        loiForm.value = '';
        fm.value = k ? bieuMauTrong({ id: k.id, ho_ten: k.ho_ten, cccd: String(k.cccd || ''), ngay_cap: ngay(k.ngay_cap), noi_cap: k.noi_cap || '', sdt: String(k.sdt || ''), email: k.email || '',
          ngay_sinh: ngay(k.ngay_sinh), gioi_tinh: k.gioi_tinh || '', nghe_nghiep: k.nghe_nghiep || '', thuong_tru: k.thuong_tru || '', bien_so_xe: k.bien_so_xe || '',
          tam_tru_dang_ky: k.tam_tru_dang_ky === true || String(k.tam_tru_dang_ky).toLowerCase() === 'true', ghi_chu: k.ghi_chu || '' }) : bieuMauTrong();
      }
      function dongForm() { fm.value = null; }

      async function luu() {
        const f = fm.value;
        if (!f.ho_ten.trim()) { loiForm.value = 'Vui lòng nhập họ tên.'; return; }
        if (f.cccd.trim() && !/^(\d{9}|\d{12})$/.test(f.cccd.trim())) { loiForm.value = 'Số CCCD gồm 12 chữ số (hoặc CMND 9 số).'; return; }
        loiForm.value = ''; dangLuu.value = true;
        try {
          const r = await NT.api.call('khach.luu', Object.assign({}, f, { ho_ten: f.ho_ten.trim(), cccd: f.cccd.trim() }));
          const moi = !f.id;
          S.toast(moi ? 'Đã thêm khách thuê.' : 'Đã lưu thông tin khách.');
          fm.value = null;
          await tai();
          S.taiThongKe().catch(function () {});
          const k = (ds.value || []).filter(function (x) { return x.id === r.id; })[0];
          if (k && (moi || ct.value)) moChiTiet(k);   // thêm mới → mở hồ sơ để tải ảnh CCCD; đang xem hồ sơ → cập nhật lại
        } catch (e) { loiForm.value = e.message; } finally { dangLuu.value = false; }
      }

      async function xoa(k) {
        const ok = await S.xacNhan({ tieuDe: 'Xoá khách thuê', noiDung: 'Xoá khách "' + k.ho_ten + '"? Chỉ xoá được khi khách chưa từng đứng tên hoặc ở trong hợp đồng nào.', nutOk: 'Xoá', nguyHiem: true });
        if (!ok) return;
        try { await NT.api.call('khach.xoa', { id: k.id }); S.toast('Đã xoá khách.'); ct.value = null; await tai(); S.taiThongKe().catch(function () {}); } catch (e) { S.loi(e); }
      }

      /* ------------------------ hồ sơ khách ------------------------ */
      async function napChiTiet() {
        if (!ct.value) return;
        const k = (ds.value || []).filter(function (x) { return x.id === ct.value.id; })[0];
        if (k) ct.value = k;
        anh.truoc = null; anh.sau = null; tepKhac.value = [];
        if (!xemAnh.value) return;
        dangCt.value = true;
        try {
          const r = await NT.api.call('tep.ds', { doi_tuong: 'khach', doi_tuong_id: ct.value.id });
          tepKhac.value = r.tep;
          const mat = function (loai, kieu) {
            if (!kieu) return Promise.resolve(null);
            return NT.api.call('tep.lay', { khach_id: ct.value.id, loai: loai }).then(function (x) {
              return x.loai === 'link' ? { kieu: 'link', link: x.link } : { kieu: 'tep', url: 'data:' + x.mime + ';base64,' + x.du_lieu };
            }).catch(function () { return { kieu: 'loi' }; });
          };
          const kq = await Promise.all([mat('cccd_truoc', r.cccd.truoc), mat('cccd_sau', r.cccd.sau)]);
          anh.truoc = kq[0]; anh.sau = kq[1];
        } catch (e) { S.loi(e); } finally { dangCt.value = false; }
      }
      function moChiTiet(k) { ct.value = k; napChiTiet(); }
      function dongChiTiet() { ct.value = null; anh.truoc = null; anh.sau = null; tepKhac.value = []; }

      function chonAnh(loai) { (loai === 'cccd_truoc' ? fTruoc : (loai === 'cccd_sau' ? fSau : fKhac)).value.click(); }
      async function chonFile(ev, loai) {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!f) return;
        dangTep.value = loai;
        try {
          let du;
          if (f.type === 'application/pdf') {
            if (loai !== 'giay_to_khac') throw new Error('Ảnh CCCD phải là ảnh (JPG, PNG, WEBP).');
            if (f.size > 1.4 * 1024 * 1024) throw new Error('Tệp PDF quá lớn (tối đa 1,4 MB).');
            du = await U.docBase64(f);
          } else { du = (await U.nenAnh(f)).du_lieu; }
          await NT.api.call('tep.taiLen', { doi_tuong: 'khach', doi_tuong_id: ct.value.id, loai: loai, ten: f.name, du_lieu: du });
          S.toast('Đã tải lên.');
          await tai(); await napChiTiet(); S.taiThongKe().catch(function () {});
        } catch (e) { S.loi(e); } finally { dangTep.value = ''; }
      }

      function moLink(loai) { lk.value = { loai: loai, ten: '', link: '', loi: '' }; }
      async function luuLink() {
        const l = lk.value;
        if (!/^https:\/\/\S{4,}$/.test(l.link.trim())) { l.loi = 'Link phải bắt đầu bằng https://'; return; }
        dangTep.value = l.loai;
        try {
          await NT.api.call('tep.themLink', { doi_tuong: 'khach', doi_tuong_id: ct.value.id, loai: l.loai, ten: l.ten, link: l.link.trim() });
          lk.value = null; S.toast('Đã lưu liên kết.');
          await tai(); await napChiTiet();
        } catch (e) { l.loi = e.message; } finally { dangTep.value = ''; }
      }

      async function xoaAnh(loai) {
        const ok = await S.xacNhan({ tieuDe: 'Xoá ảnh', noiDung: 'Xoá ảnh ' + (loai === 'cccd_truoc' ? 'mặt trước' : 'mặt sau') + ' CCCD của "' + ct.value.ho_ten + '"?', nutOk: 'Xoá', nguyHiem: true });
        if (!ok) return;
        try { await NT.api.call('tep.xoa', { khach_id: ct.value.id, loai: loai }); S.toast('Đã xoá ảnh.'); await tai(); await napChiTiet(); S.taiThongKe().catch(function () {}); } catch (e) { S.loi(e); }
      }
      async function xoaTep(t) {
        const ok = await S.xacNhan({ tieuDe: 'Xoá giấy tờ', noiDung: 'Xoá "' + t.ten + '"?', nutOk: 'Xoá', nguyHiem: true });
        if (!ok) return;
        try { await NT.api.call('tep.xoa', { tep_id: t.id }); S.toast('Đã xoá.'); await napChiTiet(); } catch (e) { S.loi(e); }
      }
      async function moTep(t) {
        try {
          const x = await NT.api.call('tep.lay', { tep_id: t.id });
          if (x.loai === 'link') { window.open(x.link, '_blank', 'noopener,noreferrer'); return; }
          if (/^image\//.test(x.mime)) { xem.value = { ten: t.ten, url: 'data:' + x.mime + ';base64,' + x.du_lieu }; return; }
          const bin = atob(x.du_lieu), b = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([b], { type: x.mime })); a.download = t.ten || 'tep'; a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        } catch (e) { S.loi(e); }
      }
      function phongHT(k) { return k.dang_o ? k.phong : 'Chưa ở'; }

      return { st, S, U, ds, loi, dang, tim, loc, trang, hang, danhSach, soTrang, cacTrang, thongKe, PAGE, ghi, xoaDuoc, xemAnh, fm, loiForm, dangLuu, moForm, dongForm, luu, xoa,
        ct, dangCt, anh, tepKhac, dangTep, moChiTiet, dongChiTiet, chonAnh, chonFile, fTruoc, fSau, fKhac, lk, moLink, luuLink, xoaAnh, xoaTep, moTep, xem, tai, phongHT };
    },
    template: `
      <div class="page">
        <div class="page-head"><div><h1>Khách thuê</h1><p>Hồ sơ, căn cước (CCCD) 2 mặt và giấy tờ của khách thuê.</p></div></div>
        <div class="toolbar">
          <input class="inp" style="width:320px" v-model="tim" placeholder="Tìm tên, CCCD, SĐT, phòng..." aria-label="Tìm khách">
          <select class="sel" style="width:190px" v-model="loc" aria-label="Lọc khách"><option value="tat_ca">Tất cả khách</option><option value="dang_o">Đang ở</option><option value="chua_o">Chưa ở / đã trả phòng</option><option value="thieu_cccd">Thiếu ảnh CCCD</option></select>
          <span class="grow"></span>
          <button v-if="ghi" class="btn btn-primary" @click="moForm(null)"><nt-icon name="user-plus" :size="16" /> Thêm khách thuê</button>
        </div>

        <div v-if="loi" class="card"><div class="empty"><nt-icon name="triangle-alert" :size="32" /><div>{{ loi }}</div><button class="btn mt-12" @click="tai">Thử lại</button></div></div>
        <div v-else-if="dang" class="loading"><span class="spin"></span> Đang tải danh sách khách...</div>
        <div v-else class="card">
          <div class="card-h"><nt-icon name="users" :size="17" /> Danh sách khách thuê <span class="aside">{{ thongKe.tong }} người · {{ thongKe.dangO }} đang ở · {{ thongKe.thieu }} chưa đủ CCCD</span></div>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>Họ tên</th><th>CCCD</th><th>Điện thoại</th><th>Nghề nghiệp</th><th>Biển số xe</th><th>Phòng đang ở</th><th>Ảnh CCCD</th></tr></thead>
              <tbody>
                <tr v-for="k in hang" :key="k.id" style="cursor:pointer" @click="moChiTiet(k)">
                  <td><div class="row"><span class="avatar" style="width:28px;height:28px;font-size:10.5px" :style="{ background: U.mauAvatar(k.ho_ten) }">{{ U.chuVietTat(k.ho_ten) }}</span><b>{{ k.ho_ten }}</b></div></td>
                  <td>{{ k.cccd }}</td><td>{{ k.sdt }}</td><td>{{ k.nghe_nghiep }}</td><td>{{ k.bien_so_xe }}</td>
                  <td><span v-if="k.dang_o" class="badge b-green">{{ k.phong }}</span><span v-else class="muted">—</span></td>
                  <td><span class="badge" :class="k.thieu_cccd ? 'b-orange' : 'b-green'">{{ k.thieu_cccd ? ((k.cccd_truoc_co || k.cccd_sau_co) ? 'Thiếu 1 mặt' : 'Chưa có') : 'Đủ 2 mặt' }}</span></td>
                </tr>
                <tr v-if="!hang.length"><td colspan="7"><div class="empty"><nt-icon name="users" :size="32" /><div>{{ ds && ds.length ? 'Không có khách nào khớp bộ lọc.' : 'Chưa có khách thuê nào.' }}</div></div></td></tr>
              </tbody>
            </table>
          </div>
          <div class="tbl-foot row">
            <span>Hiển thị {{ danhSach.length ? (Math.min(trang, soTrang) - 1) * PAGE + 1 : 0 }}–{{ Math.min(Math.min(trang, soTrang) * PAGE, danhSach.length) }} / {{ danhSach.length }}</span>
            <span class="grow"></span>
            <button class="btn btn-sm" :disabled="trang <= 1" aria-label="Trang trước" @click="trang--"><nt-icon name="chevron-left" :size="14" /></button>
            <button v-for="p in cacTrang" :key="p" class="btn btn-sm" :class="{ 'btn-primary': p === Math.min(trang, soTrang) }" @click="trang = p">{{ p }}</button>
            <button class="btn btn-sm" :disabled="trang >= soTrang" aria-label="Trang sau" @click="trang++"><nt-icon name="chevron-right" :size="14" /></button>
          </div>
        </div>

        <!-- Hồ sơ khách -->
        <nt-modal v-if="ct" :title="ct.ho_ten" icon="user" :width="860" @close="dongChiTiet">
          <div class="row" style="gap:12px;margin-bottom:14px">
            <span class="avatar" style="width:44px;height:44px;font-size:15px" :style="{ background: U.mauAvatar(ct.ho_ten) }">{{ U.chuVietTat(ct.ho_ten) }}</span>
            <div><b style="font-size:16px">{{ ct.ho_ten }}</b>
              <div class="row mt-8" style="gap:6px"><span class="badge" :class="ct.dang_o ? 'b-green' : 'b-gray'">{{ ct.dang_o ? 'Đang ở' : 'Chưa ở' }}</span>
                <span class="badge" :class="ct.thieu_cccd ? 'b-orange' : 'b-green'">{{ ct.thieu_cccd ? 'Thiếu CCCD' : 'Đủ CCCD' }}</span>
                <span class="badge" :class="(ct.tam_tru_dang_ky === true || String(ct.tam_tru_dang_ky).toLowerCase() === 'true') ? 'b-teal' : 'b-yellow'">{{ (ct.tam_tru_dang_ky === true || String(ct.tam_tru_dang_ky).toLowerCase() === 'true') ? 'Đã đăng ký tạm trú' : 'Chưa đăng ký tạm trú' }}</span></div></div>
          </div>
          <div class="grid3" style="grid-template-columns:repeat(3,1fr);margin-bottom:6px">
            <div class="card card-b"><div class="sec-title" style="margin:0 0 8px"><nt-icon name="credit-card" :size="14" /> Căn cước</div>
              <dl class="kv" style="grid-template-columns:90px 1fr"><dt>Số CCCD</dt><dd>{{ ct.cccd || '—' }}</dd><dt>Ngày cấp</dt><dd>{{ U.fmtNgay(ct.ngay_cap) || '—' }}</dd><dt>Nơi cấp</dt><dd>{{ ct.noi_cap || '—' }}</dd></dl></div>
            <div class="card card-b"><div class="sec-title" style="margin:0 0 8px"><nt-icon name="user" :size="14" /> Cá nhân</div>
              <dl class="kv" style="grid-template-columns:90px 1fr"><dt>Điện thoại</dt><dd>{{ ct.sdt || '—' }}</dd><dt>Email</dt><dd class="ellipsis">{{ ct.email || '—' }}</dd><dt>Ngày sinh</dt><dd>{{ U.fmtNgay(ct.ngay_sinh) || '—' }}<span v-if="U.tuoi(ct.ngay_sinh) !== ''" class="muted"> ({{ U.tuoi(ct.ngay_sinh) }} tuổi)</span></dd><dt>Giới tính · Nghề</dt><dd>{{ [ct.gioi_tinh, ct.nghe_nghiep].filter(Boolean).join(' · ') || '—' }}</dd></dl></div>
            <div class="card card-b"><div class="sec-title" style="margin:0 0 8px"><nt-icon name="map-pin" :size="14" /> Nơi ở</div>
              <dl class="kv" style="grid-template-columns:90px 1fr"><dt>Phòng</dt><dd>{{ ct.dang_o ? ct.phong : '—' }}</dd><dt>Hợp đồng</dt><dd>{{ ct.so_hd || '—' }}</dd><dt>Thường trú</dt><dd>{{ ct.thuong_tru || '—' }}</dd><dt>Biển số xe</dt><dd>{{ ct.bien_so_xe || '—' }}</dd></dl></div>
          </div>
          <div v-if="ct.ghi_chu" class="muted sm" style="margin:6px 2px">Ghi chú: {{ ct.ghi_chu }}</div>

          <div class="sec-title"><nt-icon name="credit-card" :size="14" /> Căn cước công dân</div>
          <div v-if="!xemAnh" class="muted">Tài khoản "chỉ xem" không xem được ảnh CCCD.</div>
          <div v-else-if="dangCt && anh.truoc === null && anh.sau === null" class="loading" style="padding:20px"><span class="spin"></span></div>
          <div v-else class="form-grid">
            <div v-for="m in [{ loai: 'cccd_truoc', ten: 'Mặt trước', v: anh.truoc }, { loai: 'cccd_sau', ten: 'Mặt sau', v: anh.sau }]" :key="m.loai" class="cccd-box">
              <div class="row" style="margin-bottom:6px"><b>{{ m.ten }}</b><span class="grow"></span>
                <template v-if="ghi">
                  <button class="icon-btn" :title="m.v ? 'Thay ảnh' : 'Tải ảnh lên'" :aria-label="(m.v ? 'Thay ảnh ' : 'Tải ảnh ') + m.ten" :disabled="dangTep === m.loai" @click="chonAnh(m.loai)"><nt-icon :name="m.v ? 'rotate-ccw' : 'upload'" :size="16" /></button>
                  <button class="icon-btn" title="Dán link" :aria-label="'Dán link ' + m.ten" @click="moLink(m.loai)"><nt-icon name="link" :size="16" /></button>
                  <button v-if="m.v" class="icon-btn" title="Xoá ảnh" :aria-label="'Xoá ảnh ' + m.ten" @click="xoaAnh(m.loai)"><nt-icon name="trash-2" :size="16" /></button>
                </template></div>
              <div class="cccd-img" :class="{ rong: !m.v }">
                <span v-if="dangTep === m.loai" class="spin"></span>
                <img v-else-if="m.v && m.v.kieu === 'tep'" :src="m.v.url" :alt="'CCCD ' + m.ten" @click="xem = { ten: 'CCCD ' + m.ten, url: m.v.url }">
                <a v-else-if="m.v && m.v.kieu === 'link'" :href="m.v.link" target="_blank" rel="noopener noreferrer"><nt-icon name="link" :size="16" /> Mở liên kết ảnh</a>
                <span v-else-if="m.v && m.v.kieu === 'loi'" class="muted">Không tải được ảnh</span>
                <span v-else class="muted">Chưa có ảnh</span>
              </div>
            </div>
          </div>
          <input ref="fTruoc" type="file" accept="image/jpeg,image/png,image/webp" class="hide" @change="chonFile($event, 'cccd_truoc')">
          <input ref="fSau" type="file" accept="image/jpeg,image/png,image/webp" class="hide" @change="chonFile($event, 'cccd_sau')">

          <template v-if="xemAnh">
            <div class="sec-title"><nt-icon name="file-text" :size="14" /> Giấy tờ khác
              <span style="margin-left:auto;display:flex;gap:6px" v-if="ghi"><button class="btn btn-sm" @click="moLink('giay_to_khac')"><nt-icon name="link" :size="14" /> Dán link</button><button class="btn btn-sm" :disabled="dangTep === 'giay_to_khac'" @click="chonAnh('giay_to_khac')"><nt-icon name="upload" :size="14" /> Tải lên</button></span></div>
            <input ref="fKhac" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" class="hide" @change="chonFile($event, 'giay_to_khac')">
            <div v-if="!tepKhac.length" class="muted sm">Chưa có giấy tờ nào (hợp đồng thuê, giấy tạm trú...).</div>
            <div v-for="t in tepKhac" :key="t.id" class="row tep-row"><nt-icon :name="t.la_link ? 'link' : 'file-text'" :size="16" /><div class="grow"><b>{{ t.ten }}</b><div class="muted sm">{{ t.la_link ? 'Liên kết' : 'Tệp' }} · {{ t.nguoi_tai }} · {{ U.fmtNgay(t.ngay) }}</div></div>
              <button class="icon-btn" title="Xem" :aria-label="'Xem ' + t.ten" @click="moTep(t)"><nt-icon name="eye" :size="16" /></button>
              <button v-if="ghi" class="icon-btn" title="Xoá" :aria-label="'Xoá ' + t.ten" @click="xoaTep(t)"><nt-icon name="trash-2" :size="16" /></button></div>
          </template>

          <template #footer>
            <button v-if="xoaDuoc" class="btn" style="margin-right:auto" @click="xoa(ct)"><nt-icon name="trash-2" :size="15" /> Xoá</button>
            <button v-if="ghi" class="btn btn-primary" @click="moForm(ct)"><nt-icon name="pencil" :size="15" /> Sửa</button>
            <button class="btn" @click="dongChiTiet">Đóng</button>
          </template>
        </nt-modal>

        <!-- Thêm / sửa -->
        <nt-modal v-if="fm" :title="fm.id ? 'Sửa khách thuê' : 'Thêm khách thuê'" icon="user-plus" :width="680" persistent @close="dongForm">
          <div class="form-grid">
            <div class="field span2"><label>Họ và tên <span class="req">*</span></label><input class="inp" v-model="fm.ho_ten" aria-label="Họ và tên"></div>
            <div class="field"><label>Số CCCD</label><input class="inp" v-model="fm.cccd" inputmode="numeric" maxlength="12" placeholder="12 chữ số" aria-label="Số CCCD"></div>
            <div class="field"><label>Điện thoại</label><input class="inp" v-model="fm.sdt" inputmode="tel" aria-label="Điện thoại"></div>
            <div class="field"><label>Ngày cấp</label><input class="inp" type="date" v-model="fm.ngay_cap"></div>
            <div class="field"><label>Nơi cấp</label><input class="inp" v-model="fm.noi_cap" placeholder="Cục Cảnh sát QLHC về TTXH"></div>
            <div class="field"><label>Ngày sinh</label><input class="inp" type="date" v-model="fm.ngay_sinh"></div>
            <div class="field"><label>Giới tính</label><select class="sel" v-model="fm.gioi_tinh"><option value="">—</option><option>Nam</option><option>Nữ</option></select></div>
            <div class="field"><label>Email</label><input class="inp" v-model="fm.email" type="email"></div>
            <div class="field"><label>Nghề nghiệp</label><input class="inp" v-model="fm.nghe_nghiep"></div>
            <div class="field span2"><label>Nơi thường trú</label><input class="inp" v-model="fm.thuong_tru"></div>
            <div class="field"><label>Biển số xe</label><input class="inp" v-model="fm.bien_so_xe"></div>
            <div class="field" style="align-self:end"><label class="check"><input type="checkbox" v-model="fm.tam_tru_dang_ky"> Đã đăng ký tạm trú</label></div>
            <div class="field span2"><label>Ghi chú</label><input class="inp" v-model="fm.ghi_chu"></div>
          </div>
          <div v-if="loiForm" class="err-text">{{ loiForm }}</div>
          <template #footer><button class="btn" @click="dongForm">Huỷ</button><button class="btn btn-primary" :disabled="dangLuu" @click="luu"><nt-icon name="save" :size="15" /> {{ dangLuu ? 'Đang lưu...' : 'Lưu' }}</button></template>
        </nt-modal>

        <!-- Dán link -->
        <nt-modal v-if="lk" title="Dán liên kết" icon="link" :width="460" persistent @close="lk = null">
          <p class="muted" style="margin-top:0">Dán link ảnh hoặc tệp (ví dụ link chia sẻ Google Drive). Chỉ nhận link bắt đầu bằng https://</p>
          <div class="field"><label>Link</label><input class="inp" v-model="lk.link" placeholder="https://..." aria-label="Link"></div>
          <div v-if="lk.loai === 'giay_to_khac'" class="field mt-12"><label>Tên gọi</label><input class="inp" v-model="lk.ten" placeholder="Giấy tạm trú"></div>
          <div v-if="lk.loi" class="err-text">{{ lk.loi }}</div>
          <template #footer><button class="btn" @click="lk = null">Huỷ</button><button class="btn btn-primary" @click="luuLink">Lưu</button></template>
        </nt-modal>

        <!-- Xem ảnh lớn -->
        <nt-modal v-if="xem" :title="xem.ten" icon="camera" :width="900" @close="xem = null"><img :src="xem.url" :alt="xem.ten" style="max-width:100%;display:block;margin:0 auto;border-radius:8px"></nt-modal>
      </div>`
  };
})(window.NT = window.NT || {});
