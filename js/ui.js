/* ui.js — thành phần giao diện dùng chung (đăng ký toàn cục trong app.js) */
(function (NT) {
  const { h, ref, computed, watch, onMounted, onBeforeUnmount, nextTick } = Vue;
  const C = {};

  /* Biểu tượng: <nt-icon name="users" :size="18" /> */
  C.NtIcon = {
    props: { name: String, size: { type: Number, default: 18 }, stroke: { type: Number, default: 2 } },
    render() {
      return h('svg', {
        class: 'ico', width: this.size, height: this.size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        'stroke-width': this.stroke, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
        innerHTML: NT.icons[this.name] || ''
      });
    }
  };

  /* Cửa sổ: persistent = không đóng khi bấm ra ngoài (dùng cho form đang nhập dở) */
  C.NtModal = {
    props: { title: String, icon: String, width: { type: Number, default: 560 }, persistent: Boolean },
    emits: ['close'],
    setup(props, ctx) {
      const onKey = function (e) { if (e.key === 'Escape' && !props.persistent) ctx.emit('close'); };
      onMounted(function () { document.addEventListener('keydown', onKey); });
      onBeforeUnmount(function () { document.removeEventListener('keydown', onKey); });
    },
    template: `
      <teleport to="body">
        <div class="modal-ov" @mousedown.self="!persistent && $emit('close')">
          <div class="modal" :style="{ width: width + 'px' }" role="dialog" aria-modal="true">
            <header class="modal-h">
              <nt-icon v-if="icon" :name="icon" />
              <h3>{{ title }}</h3>
              <button class="icon-btn" type="button" aria-label="Đóng" @click="$emit('close')"><nt-icon name="x" /></button>
            </header>
            <div class="modal-b"><slot /></div>
            <footer class="modal-f" v-if="$slots.footer"><slot name="footer" /></footer>
          </div>
        </div>
      </teleport>`
  };

  /* Biểu đồ Chart.js. Không có canvas (ví dụ môi trường thử nghiệm) thì bỏ qua êm. */
  C.NtChart = {
    props: { type: String, data: Object, options: Object, height: { type: Number, default: 200 } },
    setup(props) {
      const cv = ref(null);
      let ch = null;
      function dung() {
        if (!cv.value || !window.Chart || !props.data) return;
        let ctx = null;
        try { ctx = cv.value.getContext('2d'); } catch (e) { ctx = null; }
        if (!ctx) return;
        if (ch) ch.destroy();
        ch = new window.Chart(cv.value, {
          type: props.type, data: NT.util.clone(props.data),
          options: Object.assign({ responsive: true, maintainAspectRatio: false, animation: { duration: 350 }, plugins: { legend: { display: false } } }, props.options || {})
        });
      }
      onMounted(dung);
      watch(function () { return props.data; }, dung, { deep: true });
      onBeforeUnmount(function () { if (ch) ch.destroy(); });
      return { cv };
    },
    template: `<div class="chart-box" :style="{ height: height + 'px' }"><canvas ref="cv"></canvas></div>`
  };

  /* Ô nhập tiền: hiện 2.800.000, giá trị bên trong là số. v-model */
  C.NtMoney = {
    props: { modelValue: [Number, String], placeholder: String, disabled: Boolean, invalid: Boolean },
    emits: ['update:modelValue'],
    computed: { hien() { return this.modelValue === '' || this.modelValue === null || this.modelValue === undefined ? '' : NT.util.fmtTien(this.modelValue); } },
    methods: {
      onInput(e) {
        const d = e.target.value.replace(/\D/g, '');
        const v = d === '' ? '' : Number(d);
        this.$emit('update:modelValue', v);
        const el = e.target;
        this.$nextTick(function () { el.value = v === '' ? '' : NT.util.fmtTien(v); });
      }
    },
    template: `<input class="inp num" :class="{ err: invalid }" inputmode="numeric" autocomplete="off" :value="hien" :placeholder="placeholder" :disabled="disabled" @input="onInput">`
  };

  /* Đường mini (sparkline) trong thẻ KPI */
  C.NtSpark = {
    props: { values: Array, color: { type: String, default: '#ee8a2b' } },
    computed: {
      pts() {
        const v = (this.values || []).map(Number);
        if (v.length < 2) return '';
        const mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), r = mx - mn || 1;
        return v.map(function (y, i) { return (i / (v.length - 1) * 100).toFixed(1) + ',' + (22 - (y - mn) / r * 18).toFixed(1); }).join(' ');
      }
    },
    template: `<svg class="spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><polyline v-if="pts" :points="pts" fill="none" :stroke="color" stroke-width="1.6" vector-effect="non-scaling-stroke" /></svg>`
  };

  /* Thông báo nổi + hộp xác nhận (đặt 1 lần ở app.js) */
  C.NtToasts = {
    setup() { return { st: NT.store.state }; },
    template: `<div class="toasts"><div v-for="t in st.toasts" :key="t.id" class="toast" :class="t.kieu"><nt-icon :name="t.kieu === 'ok' ? 'circle-check' : 'triangle-alert'" /><span>{{ t.msg }}</span></div></div>`
  };
  C.NtConfirm = {
    setup() {
      const st = NT.store.state;
      function dong(v) { const d = st.dialog; st.dialog = null; if (d) d.resolve(v); }
      return { st, dong };
    },
    template: `
      <nt-modal v-if="st.dialog" :title="st.dialog.tieuDe" icon="triangle-alert" :width="440" persistent @close="dong(false)">
        <p style="margin:0;line-height:1.6">{{ st.dialog.noiDung }}</p>
        <template #footer>
          <button class="btn" @click="dong(false)">Huỷ</button>
          <button class="btn" :class="st.dialog.nguyHiem ? 'btn-danger' : 'btn-primary'" @click="dong(true)">{{ st.dialog.nutOk }}</button>
        </template>
      </nt-modal>`
  };

  /* Form đổi mật khẩu (dùng ở trang bắt buộc đổi lần đầu và trong menu người dùng) */
  C.NtDoiMatKhau = {
    props: { batBuoc: Boolean },
    emits: ['xong'],
    setup(props, ctx) {
      const f = Vue.reactive({ cu: '', moi: '', lai: '' });
      const loi = ref(''), dang = ref(false), hien = ref(false);
      async function luu() {
        loi.value = '';
        if (!f.cu) { loi.value = 'Vui lòng nhập mật khẩu hiện tại.'; return; }
        if (f.moi.length < 8 || !/[A-Za-z]/.test(f.moi) || !/[0-9]/.test(f.moi)) { loi.value = 'Mật khẩu mới phải từ 8 ký tự và có cả chữ lẫn số.'; return; }
        if (f.moi !== f.lai) { loi.value = 'Hai mật khẩu mới chưa trùng nhau.'; return; }
        dang.value = true;
        try {
          const d = await NT.api.call('doiMatKhau', { matKhauCu: f.cu, matKhauMoi: f.moi });
          NT.store.datPhien(d);
          NT.store.toast('Đã đổi mật khẩu.');
          ctx.emit('xong');
        } catch (e) { loi.value = e.message; } finally { dang.value = false; }
      }
      return { f, loi, dang, hien, luu };
    },
    template: `
      <form @submit.prevent="luu" autocomplete="off">
        <p v-if="batBuoc" class="muted" style="margin-top:0">Đây là lần đăng nhập đầu tiên (hoặc mật khẩu vừa được đặt lại). Hãy đặt mật khẩu mới của riêng bạn để tiếp tục.</p>
        <div class="field"><label>Mật khẩu hiện tại</label><input class="inp" :type="hien ? 'text' : 'password'" v-model="f.cu" autocomplete="current-password"></div>
        <div class="field mt-12"><label>Mật khẩu mới</label><input class="inp" :type="hien ? 'text' : 'password'" v-model="f.moi" autocomplete="new-password"><div class="hint">Từ 8 ký tự, có cả chữ và số, không chứa tên tài khoản.</div></div>
        <div class="field mt-12"><label>Nhập lại mật khẩu mới</label><input class="inp" :type="hien ? 'text' : 'password'" v-model="f.lai" autocomplete="new-password"></div>
        <label class="check mt-12"><input type="checkbox" v-model="hien"> Hiện mật khẩu</label>
        <div v-if="loi" class="err-text">{{ loi }}</div>
        <div class="mt-16 row" style="justify-content:flex-end"><slot name="phu" /><button class="btn btn-primary" :disabled="dang">{{ dang ? 'Đang lưu...' : 'Đổi mật khẩu' }}</button></div>
      </form>`
  };

  NT.components = C;
})(window.NT = window.NT || {});
