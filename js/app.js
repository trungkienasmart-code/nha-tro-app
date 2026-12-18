/* app.js — khung ứng dụng (thanh bên, thanh trên), điều hướng theo hash và khởi động */
(function (NT) {
  const { createApp, ref, reactive, computed, watch, onMounted, onBeforeUnmount } = Vue;
  const S = NT.store, U = NT.util, st = S.state;

  /* ---------------- Điều hướng: #/ten-trang?khoa=giatri ---------------- */
  NT.route = reactive({ name: 'tong-quan', query: {} });
  function docHash() {
    const p = U.parseHash(location.hash);
    NT.route.name = p.name || 'tong-quan';
    NT.route.query = p.query;
  }
  NT.go = function (name, query) {
    const q = query ? '?' + Object.keys(query).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(query[k]); }).join('&') : '';
    location.hash = '#/' + name + q;
  };

  /* Danh sách trang. comp = tên component trong NT.pages. Trang chưa làm dùng SapCo. */
  const TRANG = {
    'tong-quan': { tieu: 'Tổng quan', nhom: 'Tổng quan', comp: 'TongQuan' },
    'so-do': { tieu: 'Sơ đồ phòng', nhom: 'Tổng quan', comp: 'SoDo' },
    'khach': { tieu: 'Khách thuê', nhom: 'Nghiệp vụ', comp: 'Khach' },
    'hop-dong': { tieu: 'Hợp đồng', nhom: 'Nghiệp vụ', comp: 'HopDong' },
    'thu-tien': { tieu: 'Thu tiền', nhom: 'Nghiệp vụ', comp: 'ThuTien' },
    'thu-chi': { tieu: 'Thu chi', nhom: 'Nghiệp vụ', comp: 'SapCo' },
    'co-so': { tieu: 'Cơ sở & phòng', nhom: 'Danh mục', comp: 'CoSoPhong' },
    'bao-cao': { tieu: 'Báo cáo', nhom: 'Danh mục', comp: 'SapCo' },
    'nguoi-dung': { tieu: 'Người dùng', nhom: 'Hệ thống', comp: 'SapCo', quyen: 'nguoi_dung' },
    'cai-dat': { tieu: 'Cài đặt', nhom: 'Hệ thống', comp: 'SapCo', quyen: 'cai_dat' },
    'huong-dan': { tieu: 'Hướng dẫn', nhom: 'Hệ thống', comp: 'SapCo' }
  };
  const MENU = [
    { nhom: 'Tổng quan', muc: [['tong-quan', 'gauge'], ['so-do', 'layout-grid']] },
    { nhom: 'Nghiệp vụ', muc: [['khach', 'users', 'khach'], ['hop-dong', 'file-text', 'hd'], ['thu-tien', 'hand-coins', 'thu'], ['thu-chi', 'scale']] },
    { nhom: 'Danh mục', muc: [['co-so', 'building-2'], ['bao-cao', 'chart-column']] },
    { nhom: 'Hệ thống', muc: [['nguoi-dung', 'user-cog'], ['cai-dat', 'settings'], ['huong-dan', 'circle-help']] }
  ];

  /* ---------------- Khung sau đăng nhập ---------------- */
  const Khung = {
    setup() {
      const q = ref(''), kq = ref(null), moTim = ref(false), moBell = ref(false), moUser = ref(false), moMk = ref(false);
      const inpTim = ref(null);
      const route = NT.route;
      const trang = computed(function () { return TRANG[route.name] || TRANG['tong-quan']; });
      const thieuQuyen = computed(function () { return !!trang.value.quyen && !S.quyen(trang.value.quyen); });
      const menu = computed(function () {
        return MENU.map(function (g) {
          return { nhom: g.nhom, muc: g.muc.filter(function (m) { const t = TRANG[m[0]]; return !t.quyen || S.quyen(t.quyen); }) };
        }).filter(function (g) { return g.muc.length; });
      });
      const nhoTen = computed(function () { return TRANG; });
      const huyHieu = computed(function () {
        const s = st.stats && st.stats.the;
        if (!s) return {};
        return { khach: s.so_khach_o, hd: s.hd_sap_het + s.hd_qua_han, thu: s.phong_chua_thu };
      });
      const han = computed(function () {
        const h = st.session && st.session.han;
        if (!h || !h.canhBao) return null;
        return { text: h.canhBao, kieu: h.trangThai === 'CHI_DOC' ? 'bad' : (h.trangThai === 'AN_HAN' ? 'warn' : 'ok') };
      });
      const nguoi = computed(function () { return st.session ? st.session.user : { ho_ten: '', vai_tro: '' }; });
      const soTb = computed(function () { return st.thongBao ? st.thongBao.tong : 0; });
      const dsTb = computed(function () { return st.thongBao ? st.thongBao.thongBao : []; });
      const dsKq = computed(function () {
        if (!kq.value) return [];
        const r = [];
        if (kq.value.khach.length) r.push({ nhom: 'Khách thuê', muc: kq.value.khach.map(function (k) { return { id: k.id, icon: 'user', ten: k.ho_ten, phu: k.phong, di: ['khach', { q: k.ho_ten }] }; }) });
        if (kq.value.phong.length) r.push({ nhom: 'Phòng', muc: kq.value.phong.map(function (p) { return { id: p.id, icon: 'door-open', ten: p.ten_phong, phu: p.co_so_ma, di: ['so-do', { q: p.ten_phong }] }; }) });
        if (kq.value.hopDong.length) r.push({ nhom: 'Hợp đồng', muc: kq.value.hopDong.map(function (h) { return { id: h.id, icon: 'file-text', ten: h.so_hd, phu: h.dai_dien_ten + ' · ' + h.phong, di: ['hop-dong', { id: h.id }] }; }) });
        return r;
      });

      watch(function () { return route.name; }, function () { document.title = trang.value.tieu + ' · ' + (st.session ? st.session.tenant.ten : ''); }, { immediate: true });

      const tim = U.debounce(async function () {
        const t = q.value.trim();
        if (t.length < 2) { kq.value = null; return; }
        try { kq.value = await NT.api.call('timKiem', { q: t }); } catch (e) { kq.value = null; }
      }, 300);
      watch(q, tim);

      function chonKq(m) { moTim.value = false; q.value = ''; kq.value = null; NT.go(m.di[0], m.di[1]); }
      function chonTb(t) {
        moBell.value = false;
        const di = { hd_qua_han: 'hop-dong', hd_sap_het: 'hop-dong', chua_thu: 'thu-tien', thieu_cccd: 'khach', chua_tam_tru: 'khach' }[t.loai];
        if (di) NT.go(di);
      }
      async function lamMoi() { try { await S.lamMoi(); S.toast('Đã cập nhật dữ liệu mới nhất.'); } catch (e) { S.loi(e); } }
      function thoat() { moUser.value = false; S.thoat(''); }

      const dongTatCa = function (e) { if (!e.target.closest('.search, .bell-wrap, .user-wrap')) { moTim.value = false; moBell.value = false; moUser.value = false; } };
      const phim = function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (inpTim.value) { inpTim.value.focus(); moTim.value = true; } } };
      onMounted(function () { document.addEventListener('click', dongTatCa); document.addEventListener('keydown', phim); });
      onBeforeUnmount(function () { document.removeEventListener('click', dongTatCa); document.removeEventListener('keydown', phim); });

      return { st, S, U, route, trang, thieuQuyen, menu, TRANG, huyHieu, han, nguoi, soTb, dsTb, dsKq, q, kq, moTim, moBell, moUser, moMk, inpTim, chonKq, chonTb, lamMoi, thoat };
    },
    template: `
      <div class="shell" :class="{ collapsed: st.thuGon }">
        <aside class="sidebar">
          <div class="brand">
            <img v-if="S.caiDat('logo_url')" class="brand-logo" :src="S.caiDat('logo_url')" alt="Logo" referrerpolicy="no-referrer">
            <div v-else class="brand-logo"><nt-icon name="building-2" :size="19" /></div>
            <div><b>{{ S.caiDat('ten_sidebar') || st.session.tenant.ten }}</b><span>{{ S.caiDat('khau_hieu') }}</span></div>
          </div>
          <nav class="nav" aria-label="Menu chính">
            <template v-for="g in menu" :key="g.nhom">
              <div class="nav-group">{{ g.nhom }}</div>
              <a v-for="m in g.muc" :key="m[0]" class="nav-item" :class="{ active: route.name === m[0] }" :href="'#/' + m[0]" :title="TRANG[m[0]].tieu">
                <nt-icon :name="m[1]" :size="17" /><span class="nav-label">{{ TRANG[m[0]].tieu }}</span>
                <span v-if="m[2] && huyHieu[m[2]]" class="badge-n" :class="{ warn: m[2] === 'hd' }">{{ huyHieu[m[2]] }}</span>
              </a>
            </template>
          </nav>
          <div class="side-foot"><b>{{ S.caiDat('ten_don_vi') || st.session.tenant.ten }}</b>{{ S.caiDat('dia_chi') }}</div>
        </aside>

        <div class="main">
          <header class="topbar">
            <button class="icon-btn" aria-label="Thu gọn menu" @click="st.thuGon = !st.thuGon"><nt-icon name="menu" :size="19" /></button>
            <div class="crumb"><small>{{ trang.nhom }}</small><b>{{ trang.tieu }}</b></div>
            <div class="search">
              <nt-icon name="search" :size="16" />
              <input ref="inpTim" class="inp" v-model="q" placeholder="Tìm khách, phòng, hợp đồng..." aria-label="Tìm kiếm" @focus="moTim = true">
              <kbd>Ctrl K</kbd>
              <div v-if="moTim && q.trim().length >= 2" class="dropdown" style="left:0;right:0">
                <div v-if="!kq" class="loading" style="padding:16px"><span class="spin"></span></div>
                <div v-else-if="!dsKq.length" class="empty" style="padding:18px">Không tìm thấy kết quả.</div>
                <template v-else v-for="g in dsKq" :key="g.nhom">
                  <div class="dd-group">{{ g.nhom }}</div>
                  <div v-for="m in g.muc" :key="m.id" class="dd-item" @click="chonKq(m)"><nt-icon :name="m.icon" :size="16" /><div class="grow"><b>{{ m.ten }}</b><div class="muted sm">{{ m.phu }}</div></div></div>
                </template>
              </div>
            </div>
            <button class="icon-btn" aria-label="Làm mới dữ liệu" title="Làm mới dữ liệu" :disabled="st.dangTai" @click="lamMoi"><nt-icon name="refresh-cw" :size="18" /></button>
            <div class="bell-wrap" style="position:relative">
              <button class="icon-btn bell" aria-label="Thông báo" @click="moBell = !moBell"><nt-icon name="bell" :size="19" /><span v-if="soTb" class="dot">{{ soTb > 99 ? '99+' : soTb }}</span></button>
              <div v-if="moBell" class="dropdown" style="right:0;width:340px">
                <div class="dd-group">Thông báo</div>
                <div v-if="!dsTb.length" class="empty" style="padding:22px">Không có thông báo nào.</div>
                <div v-for="t in dsTb" :key="t.loai" class="dd-item" @click="chonTb(t)">
                  <nt-icon :name="t.muc === 'cao' ? 'triangle-alert' : 'info'" :size="17" :style="{ color: t.muc === 'cao' ? 'var(--red)' : (t.muc === 'trung_binh' ? 'var(--orange)' : 'var(--muted)') }" /><span>{{ t.noi_dung }}</span>
                </div>
              </div>
            </div>
            <div class="user-wrap" style="position:relative">
              <div class="user-chip" role="button" tabindex="0" @click="moUser = !moUser" @keydown.enter="moUser = !moUser">
                <span class="avatar" :style="{ background: U.mauAvatar(nguoi.ho_ten) }">{{ U.chuVietTat(nguoi.ho_ten) }}</span>
                <div><b>{{ nguoi.ho_ten }}</b><small>{{ U.tenVaiTro(nguoi.vai_tro) }}</small></div><nt-icon name="chevron-down" :size="14" />
              </div>
              <div v-if="moUser" class="menu-pop" style="right:0;top:calc(100% + 6px)">
                <button @click="moUser = false; moMk = true"><nt-icon name="key-round" :size="15" /> Đổi mật khẩu</button>
                <button @click="thoat"><nt-icon name="log-out" :size="15" /> Đăng xuất</button>
              </div>
            </div>
          </header>
          <div v-if="han" class="banner-han" :class="han.kieu"><nt-icon name="info" :size="16" /> {{ han.text }}</div>
          <component v-if="!thieuQuyen" :is="trang.comp" :ten="trang.tieu" :key="route.name" />
          <sap-co v-else :khong-quyen="true" />
        </div>

        <nt-modal v-if="moMk" title="Đổi mật khẩu" icon="key-round" :width="440" persistent @close="moMk = false">
          <nt-doi-mat-khau @xong="moMk = false"><template #phu><button type="button" class="btn" @click="moMk = false">Huỷ</button></template></nt-doi-mat-khau>
        </nt-modal>
      </div>`
  };

  /* ---------------- Gốc ứng dụng ---------------- */
  const App = {
    components: { Khung: Khung, DangNhap: NT.pages.DangNhap },
    setup() {
      const loiBoot = ref(''), dangBoot = ref(false);
      async function khoiDong() {
        if (!st.session || st.session.doiMatKhau) return;
        loiBoot.value = ''; dangBoot.value = true;
        try { await S.taiBoot(); S.taiThongKe().catch(function () {}); }
        catch (e) { loiBoot.value = e.message; } finally { dangBoot.value = false; }
      }
      onMounted(khoiDong);
      watch(function () { return st.session && st.session.token; }, function (v) { if (v) khoiDong(); });
      return { st, loiBoot, dangBoot, khoiDong, thoat: function () { S.thoat(''); }, taiLai: function () { location.reload(); } };
    },
    template: `
      <nt-toasts /><nt-confirm />
      <div v-if="st.phienBanCu" class="login-wrap"><div class="card card-b center" style="max-width:420px"><nt-icon name="refresh-cw" :size="30" /><h2 class="mt-12">Đã có phiên bản mới</h2><p class="muted">Hãy tải lại trang để tiếp tục sử dụng.</p><button class="btn btn-primary" @click="taiLai">Tải lại trang</button></div></div>
      <dang-nhap v-else-if="!st.session" />
      <div v-else-if="st.session.doiMatKhau" class="login-wrap">
        <div class="card card-b" style="width:460px"><h2 style="margin-bottom:12px"><nt-icon name="key-round" :size="20" /> Đặt mật khẩu mới</h2>
          <nt-doi-mat-khau :bat-buoc="true" @xong="khoiDong"><template #phu><button type="button" class="btn" @click="thoat">Đăng xuất</button></template></nt-doi-mat-khau></div>
      </div>
      <khung v-else-if="st.boot" />
      <div v-else class="login-wrap">
        <div v-if="loiBoot" class="card card-b center" style="max-width:440px"><nt-icon name="triangle-alert" :size="30" /><h3 class="mt-12">Không tải được dữ liệu</h3><p class="muted">{{ loiBoot }}</p>
          <div class="row" style="justify-content:center"><button class="btn" @click="thoat">Đăng xuất</button><button class="btn btn-primary" @click="khoiDong">Thử lại</button></div></div>
        <div v-else class="loading"><span class="spin"></span> Đang tải dữ liệu...</div>
      </div>`
  };

  /* ---------------- Khởi động ---------------- */
  NT.api.onAuthError = function (err) { S.thoat(err.message); };
  NT.api.onOldVersion = function () { st.phienBanCu = true; };
  S.khoiTao();
  docHash();
  window.addEventListener('hashchange', docHash);

  const app = createApp(App);
  const C = NT.components;
  app.component('nt-icon', C.NtIcon).component('nt-modal', C.NtModal).component('nt-chart', C.NtChart).component('nt-money', C.NtMoney)
     .component('nt-spark', C.NtSpark).component('nt-toasts', C.NtToasts).component('nt-confirm', C.NtConfirm).component('nt-doi-mat-khau', C.NtDoiMatKhau);
  /* Các trang phải đăng ký toàn cục để <component :is="..."> trong khung tìm thấy được */
  app.component('TongQuan', NT.pages.TongQuan).component('SoDo', NT.pages.SoDo).component('CoSoPhong', NT.pages.CoSoPhong).component('Khach', NT.pages.Khach).component('HopDong', NT.pages.HopDong).component('ThuTien', NT.pages.ThuTien).component('SapCo', NT.pages.SapCo);
  app.config.errorHandler = function (err) { console.error(err); S.toast('Có lỗi hiển thị: ' + (err && err.message ? err.message : err), 'err'); };
  app.mount('#app');
})(window.NT = window.NT || {});
