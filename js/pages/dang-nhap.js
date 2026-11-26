/* dang-nhap.js — màn hình đăng nhập (có ô "Mã nhà trọ") */
(function (NT) {
  const { reactive, ref } = Vue;
  NT.pages = NT.pages || {};

  NT.pages.DangNhap = {
    emits: ['xong'],
    setup(props, ctx) {
      const S = NT.store;
      const f = reactive({ ma: S.maGanNhat(), username: '', password: '', ghiNho: false });
      const loi = ref(S.state.thongBaoLoi || ''), dang = ref(false), hien = ref(false);
      S.state.thongBaoLoi = '';
      const chips = ['d', '', 'd', 'y', '', 'd', '', 'o', '', 'd', '', 'y'];
      async function vao() {
        loi.value = '';
        if (!f.ma.trim() || !f.username.trim() || !f.password) { loi.value = 'Vui lòng nhập đủ mã nhà trọ, tài khoản và mật khẩu.'; return; }
        dang.value = true;
        try {
          await S.dangNhap(f.ma.trim(), f.username.trim(), f.password, f.ghiNho);
          f.password = '';
          ctx.emit('xong');
        } catch (e) { loi.value = e.message; } finally { dang.value = false; }
      }
      return { f, loi, dang, hien, vao, chips, ten: (window.NT_CONFIG || {}).TEN_SAN_PHAM || 'Quản lý nhà trọ', version: (window.NT_CONFIG || {}).VERSION };
    },
    template: `
      <div class="login-wrap">
        <div class="login-card">
          <div class="login-art">
            <div class="chips"><i v-for="(c, i) in chips" :key="i" :class="c"></i></div>
            <h2>Quản lý phòng trọ<br>nhiều cơ sở</h2>
            <p>Sơ đồ phòng theo thời gian thực · hợp đồng &amp; căn cước từng khách thuê · tệp lưu an toàn trên Google Drive.</p>
          </div>
          <form class="login-form" @submit.prevent="vao" autocomplete="on">
            <div class="logo"><nt-icon name="building-2" :size="22" /></div>
            <h1>{{ ten }}</h1>
            <div class="sub">Đăng nhập để tiếp tục</div>
            <div class="field"><label for="ma">Mã nhà trọ</label><input id="ma" class="inp" v-model="f.ma" autocomplete="organization" autocapitalize="characters" placeholder="Ví dụ: KIENLINH"></div>
            <div class="field mt-12"><label for="tk">Tài khoản</label><input id="tk" class="inp" v-model="f.username" autocomplete="username" autocapitalize="none"></div>
            <div class="field mt-12"><label for="mk">Mật khẩu</label>
              <div class="pw"><input id="mk" class="inp" :type="hien ? 'text' : 'password'" v-model="f.password" autocomplete="current-password">
                <button type="button" class="icon-btn" :aria-label="hien ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'" @click="hien = !hien"><nt-icon :name="hien ? 'eye-off' : 'eye'" /></button></div></div>
            <label class="check mt-12 sm"><input type="checkbox" v-model="f.ghiNho"> Ghi nhớ đăng nhập trên máy này</label>
            <div v-if="loi" class="err-text">{{ loi }}</div>
            <button class="btn btn-primary btn-block mt-12" :disabled="dang"><nt-icon name="log-in" :size="16" /> {{ dang ? 'Đang đăng nhập...' : 'Đăng nhập' }}</button>
            <div class="center muted sm mt-12">Version {{ version }}</div>
          </form>
        </div>
      </div>`
  };
})(window.NT = window.NT || {});
