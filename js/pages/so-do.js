/* so-do.js — Sơ đồ phòng: thẻ từng phòng theo cơ sở và tầng, lọc theo trạng thái, tìm theo phòng/khách */
(function (NT) {
  const { ref, computed, watch, onMounted } = Vue;
  const U = NT.util;
  NT.pages = NT.pages || {};

  const CHIPS = [
    ['tat_ca', 'Tất cả', '#0d6b63'], ['trong', 'Trống', '#3b82f6'], ['dang_thue', 'Đang thuê', '#1f9d63'], ['sap_het', 'Sắp hết hạn', '#eeb21c'],
    ['qua_han', 'Quá hạn', '#e5484d'], ['bao_tri', 'Bảo trì', '#9aa5b1'], ['chua_thu', 'Chưa thu', '#e5484d']
  ];

  NT.pages.SoDo = {
    setup() {
      const S = NT.store, st = S.state, route = NT.route;
      const du = ref(null), loi = ref(''), dang = ref(false);
      const csLoc = ref(''), q = ref(route.query.q || ''), chip = ref('tat_ca');
      const chon = ref(null), chiTiet = ref(null), dangCt = ref(false);

      async function tai() {
        loi.value = ''; dang.value = !du.value;
        try { du.value = await NT.api.call('soDo', {}); } catch (e) { loi.value = e.message; } finally { dang.value = false; }
      }
      onMounted(tai);
      watch(function () { return st.refreshKey; }, tai);
      watch(function () { return route.query.q; }, function (v) { if (v !== undefined) q.value = v; });

      const tong = computed(function () { return du.value ? du.value.tong : {}; });
      const chips = computed(function () {
        return CHIPS.map(function (c) { return { ma: c[0], ten: c[1], mau: c[2], so: c[0] === 'tat_ca' ? tong.value.tong : tong.value[c[0]] }; });
      });
      const dsCoSo = computed(function () { return du.value ? du.value.coSo : []; });
      const dangLoc = computed(function () { return chip.value !== 'tat_ca' || !!q.value.trim(); });

      /** Danh sách cơ sở → tầng → phòng sau khi lọc */
      const khoi = computed(function () {
        const qn = U.boDau(q.value.trim());
        return dsCoSo.value.filter(function (c) { return !csLoc.value || c.id === csLoc.value; }).map(function (c) {
          const ph = c.phong.filter(function (p) {
            if (chip.value === 'chua_thu' ? !p.chua_thu : (chip.value !== 'tat_ca' && p.trang_thai !== chip.value)) return false;
            if (!qn) return true;
            return U.boDau(p.ten_phong).indexOf(qn) >= 0 || (p.hop_dong && U.boDau(p.hop_dong.dai_dien_ten).indexOf(qn) >= 0);
          });
          const tang = {};
          ph.forEach(function (p) { (tang[p.tang || ''] = tang[p.tang || ''] || []).push(p); });
          const ds = Object.keys(tang).sort(function (a, b) { return a.localeCompare(b, 'vi', { numeric: true }); }).map(function (t) { return { ten: /^\d+$/.test(t) ? 'Tầng ' + t : (t || 'Tầng'), phong: tang[t] }; });
          return { cs: c, tang: ds, soPhong: ph.length, trong: c.phong.filter(function (p) { return p.trang_thai === 'trong'; }).length };
        }).filter(function (b) { return !dangLoc.value || b.soPhong > 0; });
      });

      function dongPhu(p) {
        if (p.trang_thai === 'bao_tri') return [['wrench', 'Đang bảo trì'], ['ruler', (p.dien_tich || 0) + ' m²']];
        if (p.trang_thai === 'trong') return [['key-round', 'Tối đa ' + p.toi_da + ' người'], ['ruler', (p.dien_tich || 0) + ' m²']];
        const h = p.hop_dong, con = h.con_lai_ngay;
        return [['users', h.so_nguoi + '/' + p.toi_da + ' · ' + (h.dai_dien_ten || '')], ['calendar-days', con >= 0 ? 'Còn ' + con + ' ngày' : 'Quá hạn ' + (-con) + ' ngày']];
      }
      const NHAN_TT = { dang_thue: 'Đang thuê', sap_het: 'Sắp hết hạn', qua_han: 'Quá hạn', trong: 'Trống', bao_tri: 'Bảo trì' };
      function goiY(p) { return p.chua_thu ? NHAN_TT[p.trang_thai] + ' - chưa thu kỳ ' + U.fmtKy(du.value.ky) : ''; }

      async function mo(p, cs) {
        chon.value = { p: p, cs: cs }; chiTiet.value = null;
        if (!p.hop_dong) return;
        dangCt.value = true;
        try { chiTiet.value = await NT.api.call('hopDong.chiTiet', { id: p.hop_dong.id }); } catch (e) { S.loi(e); } finally { dangCt.value = false; }
      }
      function dong() { chon.value = null; chiTiet.value = null; }
      function di(ten, qr) { dong(); NT.go(ten, qr); }

      return { st, du, loi, dang, csLoc, q, chip, chips, dsCoSo, khoi, dangLoc, chon, chiTiet, dangCt, mo, dong, di, dongPhu, goiY, U, S, tai, TT: U.TRANG_THAI_PHONG };
    },
    template: `
      <div class="page">
        <div class="toolbar">
          <select class="sel" style="width:200px" v-model="csLoc"><option value="">Tất cả cơ sở</option><option v-for="c in dsCoSo" :key="c.id" :value="c.id">{{ c.ten }}</option></select>
          <input class="inp" style="width:280px" v-model="q" placeholder="Tìm phòng, tên khách..." aria-label="Tìm phòng hoặc khách">
          <span class="grow"></span>
          <button v-if="S.coTheGhi('hop_dong_ghi')" class="btn btn-primary" @click="di('hop-dong', { lap: '1' })"><nt-icon name="file-plus" :size="16" /> Lập hợp đồng</button>
        </div>
        <div class="chips-f" style="margin-bottom:14px" v-if="du">
          <button v-for="c in chips" :key="c.ma" class="chip" :class="{ on: chip === c.ma }" @click="chip = c.ma"><i :style="{ background: c.mau }"></i>{{ c.ten }} <b>{{ c.so }}</b></button>
        </div>

        <div v-if="loi" class="card"><div class="empty"><nt-icon name="triangle-alert" :size="32" /><div>{{ loi }}</div><button class="btn mt-12" @click="tai">Thử lại</button></div></div>
        <div v-else-if="dang" class="loading"><span class="spin"></span> Đang tải sơ đồ...</div>
        <template v-else-if="du">
          <div v-if="!dsCoSo.length" class="card"><div class="empty"><nt-icon name="building-2" :size="34" /><div>Chưa có cơ sở nào. Hãy thêm cơ sở và phòng ở mục <b>Cơ sở &amp; phòng</b>.</div><button v-if="S.coTheGhi('co_so_ghi')" class="btn btn-primary mt-12" @click="di('co-so')">Đi tới Cơ sở &amp; phòng</button></div></div>
          <div v-else-if="!khoi.length" class="card"><div class="empty"><nt-icon name="search" :size="30" /><div>Không có phòng nào khớp bộ lọc.</div></div></div>
          <div v-for="b in khoi" :key="b.cs.id" class="card cs-block">
            <div class="cs-head">
              <nt-icon name="building-2" :size="17" style="color:var(--teal-600)" />
              <b>{{ b.cs.ten }}</b><span class="muted sm ellipsis" style="max-width:360px">{{ b.cs.dia_chi }}</span>
              <div class="stat"><span>{{ b.trong }} trống</span><span>{{ b.cs.dang_thue }} đang thuê</span>
                <span class="row">Lấp đầy <span class="bar"><i :style="{ width: b.cs.lap_day + '%' }"></i></span><span class="pct">{{ b.cs.lap_day }}%</span></span></div>
            </div>
            <div v-for="t in b.tang" :key="t.ten" class="tang">
              <b>{{ t.ten }}</b>
              <div class="rooms">
                <div v-for="p in t.phong" :key="p.id" class="room" :class="'s-' + p.trang_thai" :title="goiY(p)" tabindex="0" role="button" @click="mo(p, b.cs)" @keydown.enter="mo(p, b.cs)">
                  <span v-if="p.chua_thu" class="rd"></span>
                  <div class="h"><b>{{ p.ten_phong }}</b><span class="st">{{ TT[p.trang_thai].ten }}</span></div>
                  <div class="pr">{{ U.fmtTien(p.gia_thue) }}đ/tháng</div>
                  <div v-for="(l, i) in dongPhu(p)" :key="i" class="ln"><nt-icon :name="l[0]" :size="12" /><span>{{ l[1] }}</span></div>
                </div>
              </div>
            </div>
          </div>
        </template>

        <nt-modal v-if="chon" :title="chon.p.ten_phong + ' · ' + chon.cs.ten" icon="door-open" :width="620" @close="dong">
          <dl class="kv">
            <dt>Trạng thái</dt><dd><span class="badge" :class="{ 'b-green': chon.p.trang_thai === 'dang_thue', 'b-yellow': chon.p.trang_thai === 'sap_het', 'b-red': chon.p.trang_thai === 'qua_han', 'b-blue': chon.p.trang_thai === 'trong', 'b-gray': chon.p.trang_thai === 'bao_tri' }">{{ TT[chon.p.trang_thai].ten }}</span> <span v-if="chon.p.chua_thu" class="badge b-red">Chưa thu kỳ {{ U.fmtKy(du.ky) }}</span></dd>
            <dt>Giá thuê</dt><dd>{{ U.fmtTien(chon.p.gia_thue) }}đ/tháng</dd>
            <dt>Diện tích · Tối đa</dt><dd>{{ chon.p.dien_tich || 0 }} m² · {{ chon.p.toi_da }} người</dd>
            <dt v-if="chon.p.ghi_chu">Ghi chú</dt><dd v-if="chon.p.ghi_chu">{{ chon.p.ghi_chu }}</dd>
          </dl>
          <div v-if="chon.p.hop_dong" class="mt-16">
            <div class="sec-title"><nt-icon name="file-text" :size="14" /> Hợp đồng hiện tại</div>
            <div v-if="dangCt" class="loading" style="padding:18px"><span class="spin"></span></div>
            <template v-else-if="chiTiet">
              <dl class="kv">
                <dt>Số hợp đồng</dt><dd>{{ chiTiet.hopDong.so_hd }}</dd>
                <dt>Thời hạn</dt><dd>{{ U.fmtNgay(chiTiet.hopDong.ngay_bat_dau) }} → {{ U.fmtNgay(chiTiet.hopDong.ngay_ket_thuc) }} <span class="muted">({{ chiTiet.hopDong.con_lai_ngay >= 0 ? 'còn ' + chiTiet.hopDong.con_lai_ngay + ' ngày' : 'quá hạn ' + (-chiTiet.hopDong.con_lai_ngay) + ' ngày' }})</span></dd>
                <dt>Giá thuê · Tiền cọc</dt><dd>{{ U.fmtTien(chiTiet.hopDong.gia_thue) }}đ · {{ U.fmtTien(chiTiet.hopDong.tien_coc) }}đ</dd>
              </dl>
              <div class="lbl mt-12">Người ở</div>
              <div v-for="t in chiTiet.thanhVien.filter(x => !x.ngay_ra)" :key="t.khach_id" class="row" style="padding:3px 0">
                <nt-icon name="user" :size="14" /> <span>{{ t.ho_ten }}</span><span v-if="t.la_dai_dien" class="badge b-teal">Đại diện</span>
                <span v-if="t.thieu_cccd" class="badge b-orange">Thiếu CCCD</span>
              </div>
              <div class="lbl mt-12" v-if="chiTiet.phieuThu.length">Phiếu thu gần đây</div>
              <table class="tbl" v-if="chiTiet.phieuThu.length"><tbody>
                <tr v-for="x in chiTiet.phieuThu.slice(0, 4)" :key="x.id"><td>Kỳ {{ U.fmtKy(x.ky) }}</td><td>{{ U.fmtNgay(x.ngay_thu) }}</td><td class="r"><b>{{ U.fmtTien(x.tong_thu) }}đ</b></td></tr>
              </tbody></table>
            </template>
          </div>
          <template #footer>
            <button class="btn" @click="dong">Đóng</button>
            <button v-if="chon.p.hop_dong && chon.p.chua_thu && S.coTheGhi('phieu_thu_lap')" class="btn" @click="di('thu-tien', { hd: chon.p.hop_dong.id })"><nt-icon name="hand-coins" :size="15" /> Thu tiền</button>
            <button v-if="chon.p.hop_dong" class="btn btn-primary" @click="di('hop-dong', { id: chon.p.hop_dong.id })"><nt-icon name="file-text" :size="15" /> Xem hợp đồng</button>
            <button v-else-if="chon.p.trang_thai === 'trong' && S.coTheGhi('hop_dong_ghi')" class="btn btn-primary" @click="di('hop-dong', { lap: '1', phong: chon.p.id })"><nt-icon name="file-plus" :size="15" /> Lập hợp đồng</button>
          </template>
        </nt-modal>
      </div>`
  };
})(window.NT = window.NT || {});
