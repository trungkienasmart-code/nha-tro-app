/* tong-quan.js — trang Tổng quan (dữ liệu từ API tongQuan, nạp ở store.taiThongKe) */
(function (NT) {
  const { ref, computed, onMounted } = Vue;
  const U = NT.util;
  NT.pages = NT.pages || {};

  const MAU = { teal: '#1aa59a', red: '#ef6b6f', yellow: '#eeb21c', blue: '#3b82f6', green: '#1f9d63', orange: '#ee8a2b', gray: '#9aa5b1', xam: '#e7ecf0' };
  const tien = function (v) { return U.fmtTien(v) + 'đ'; };
  const truc = function () { return { grid: { color: '#eef1f4' }, border: { display: false }, ticks: { color: '#7b8794', font: { size: 11 } } }; };

  NT.pages.TongQuan = {
    setup() {
      const S = NT.store, st = S.state;
      const loi = ref(''), dang = ref(false);
      async function tai() {
        loi.value = ''; dang.value = true;
        try { await S.taiThongKe(); } catch (e) { loi.value = e.message; } finally { dang.value = false; }
      }
      onMounted(function () { if (!st.stats) tai(); });

      const d = computed(function () { return st.stats; });
      const ky = computed(function () { return d.value ? U.fmtKy(d.value.ky) : ''; });
      const nhac = computed(function () { return S.caiDat('ngay_nhac_het_han') || '30'; });
      const heroStyle = computed(function () {
        const u = S.caiDat('banner_url');
        return /^https:\/\/[^\s"'<>\\)]+$/.test(u) ? { backgroundImage: 'url("' + u + '")' } : {};
      });
      const tenNguoi = computed(function () { return st.session ? st.session.user.ho_ten : ''; });

      const kpis = computed(function () {
        const t = d.value && d.value.the;
        if (!t) return [];
        const thu12 = d.value.thu_chi_12_thang.map(function (x) { return x.thu; });
        const ln12 = d.value.thu_chi_12_thang.map(function (x) { return x.loi_nhuan; });
        let so = '';
        let soCls = '';
        if (t.so_voi_ky_truoc_pct !== null && t.so_voi_ky_truoc_pct !== undefined) {
          const p = t.so_voi_ky_truoc_pct;
          so = (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '% so kỳ trước · ';
          soCls = p >= 0 ? 'up' : 'down';
        }
        return [
          { lb: 'Tổng phòng', vl: t.tong_phong, sb: t.so_co_so + ' cơ sở · ' + t.bao_tri + ' bảo trì', tone: 'teal', icon: 'building-2' },
          { lb: 'Đang thuê', vl: t.dang_thue, sb: 'Lấp đầy ' + t.lap_day + '% · ' + t.so_khach_o + ' khách', tone: 'green', icon: 'house', prog: t.lap_day },
          { lb: 'Phòng trống', vl: t.phong_trong, sb: 'Sẵn sàng cho thuê', tone: 'blue', icon: 'door-open' },
          { lb: 'HĐ sắp hết hạn', vl: t.hd_sap_het, sb: (t.hd_qua_han ? t.hd_qua_han + ' HĐ quá hạn' : 'Không có HĐ quá hạn') + ' · ' + nhac.value + ' ngày tới', tone: 'orange', icon: 'hourglass' },
          { lb: 'Đã thu kỳ ' + ky.value, vl: U.fmtTr(t.da_thu_ky), sb: so + t.phong_chua_thu + ' phòng chưa thu', subCls: soCls, tone: 'yellow', icon: 'wallet', spark: thu12, sparkColor: '#ee8a2b' },
          { lb: 'Lợi nhuận ' + ky.value, vl: U.fmtTr(t.loi_nhuan), sb: 'Thu ' + U.fmtTr(t.thu_thang) + ' · chi ' + U.fmtTr(t.chi_thang), tone: 'green', icon: 'trending-up', spark: ln12, sparkColor: '#1f9d63' }
        ];
      });

      const trangThai = computed(function () {
        const t = d.value && d.value.trang_thai_phong;
        if (!t) return null;
        const nhan = [['trong', 'Trống', MAU.blue], ['dang_thue', 'Đang thuê', MAU.green], ['sap_het', 'Sắp hết hạn', MAU.yellow], ['qua_han', 'Quá hạn', MAU.red], ['bao_tri', 'Bảo trì', MAU.gray]];
        return {
          nhan: nhan,
          data: { labels: nhan.map(function (x) { return x[1]; }), datasets: [{ data: nhan.map(function (x) { return t[x[0]]; }), backgroundColor: nhan.map(function (x) { return x[2]; }), borderWidth: 2, borderColor: '#fff' }] }
        };
      });
      const donutOpt = { cutout: '68%', plugins: { legend: { display: false } } };

      const thuTien = computed(function () {
        const t = d.value && d.value.thu_tien_ky;
        if (!t) return null;
        return { t: t, data: { labels: ['Đã thu', 'Chưa thu'], datasets: [{ data: [t.da_thu, Math.max(t.tong - t.da_thu, 0)], backgroundColor: [MAU.yellow, MAU.xam], borderWidth: 0 }] } };
      });

      const hoSo = computed(function () {
        const h = d.value && d.value.ho_so_khach;
        if (!h) return null;
        const cc = h.cccd, tt = h.tam_tru;
        const tongCc = (cc.du + cc.thieu + cc.chua_co) || 1, tongTt = (tt.da + tt.chua) || 1;
        return {
          cccd: [{ ten: 'Đầy đủ', so: cc.du, mau: MAU.green, pct: cc.du / tongCc * 100 }, { ten: 'Thiếu 1 mặt', so: cc.thieu, mau: MAU.yellow, pct: cc.thieu / tongCc * 100 }, { ten: 'Chưa có', so: cc.chua_co, mau: MAU.red, pct: cc.chua_co / tongCc * 100 }],
          tamtru: [{ ten: 'Đã đăng ký', so: tt.da, mau: MAU.green, pct: tt.da / tongTt * 100 }, { ten: 'Chưa đăng ký', so: tt.chua, mau: MAU.red, pct: tt.chua / tongTt * 100 }]
        };
      });

      const thuChi = computed(function () {
        const a = d.value && d.value.thu_chi_12_thang;
        if (!a) return null;
        return {
          labels: a.map(function (x) { return U.fmtKy(x.thang); }),
          datasets: [
            { type: 'line', label: 'Lợi nhuận', data: a.map(function (x) { return x.loi_nhuan; }), borderColor: MAU.yellow, backgroundColor: MAU.yellow, borderWidth: 2, pointRadius: 3, tension: 0.3, order: 0 },
            { type: 'bar', label: 'Thu', data: a.map(function (x) { return x.thu; }), backgroundColor: MAU.teal, borderRadius: 3, order: 1 },
            { type: 'bar', label: 'Chi', data: a.map(function (x) { return x.chi; }), backgroundColor: MAU.red, borderRadius: 3, order: 1 }
          ]
        };
      });
      /* Trục tung: khi chưa có số liệu vẫn có thang 0–1 triệu (không bị lặp số 0, 1) và chỉ hiện số tròn */
      const thuChiOpt = computed(function () {
        const a = d.value && d.value.thu_chi_12_thang || [];
        const mx = Math.max.apply(null, a.map(function (x) { return Math.max(x.thu, x.chi, x.loi_nhuan); }).concat([0]));
        return thuChiTuyChon(mx > 0 ? undefined : 1000000);
      });
      function thuChiTuyChon(suggestedMax) { return {
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: true, position: 'bottom', labels: { boxWidth: 9, boxHeight: 9, usePointStyle: true, font: { size: 11 } } }, tooltip: { callbacks: { label: function (c) { return c.dataset.label + ': ' + tien(c.parsed.y); } } } },
        scales: { x: { grid: { display: false }, ticks: { font: { size: 10.5 }, color: '#7b8794' } }, y: Object.assign(truc(), { suggestedMax: suggestedMax, ticks: { color: '#7b8794', font: { size: 11 }, callback: function (v) { return Number.isInteger(v) ? U.fmtTr(v) : ''; } } }) }
      }; }

      const chiPhi = computed(function () {
        const c = d.value && d.value.chi_phi_3_thang;
        if (!c) return null;
        const mx = Math.max.apply(null, c.muc.map(function (x) { return x.so_tien; }).concat([1]));
        return { tb: c.tb_thang, muc: c.muc.map(function (x) { return { ten: x.danh_muc, so: x.so_tien, pct: x.so_tien / mx * 100 }; }) };
      });

      const hetHan = computed(function () {
        const a = d.value && d.value.hd_het_han_6_thang;
        if (!a) return null;
        return {
          labels: a.map(function (x) { return U.fmtKy(x.thang); }),
          datasets: [{ data: a.map(function (x) { return x.so_luong; }), backgroundColor: a.map(function (x, i) { return i === 0 && x.qua_han_trong_do > 0 ? '#d9622b' : '#4f8ff0'; }), borderRadius: 4 }]
        };
      });
      const hetHanOpt = {
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return c.parsed.y + ' hợp đồng'; } } } },
        scales: { x: { grid: { display: false }, ticks: { font: { size: 10.5 }, color: '#7b8794' } }, y: { beginAtZero: true, grid: { color: '#eef1f4' }, border: { display: false }, ticks: { precision: 0, color: '#7b8794', font: { size: 11 } } } }
      };

      const nutNhanh = computed(function () {
        return [
          { ten: 'Thêm khách', icon: 'user-plus', di: 'khach', q: { them: '1' }, quyen: 'khach_ghi' },
          { ten: 'Lập hợp đồng', icon: 'file-plus', di: 'hop-dong', q: { lap: '1' }, quyen: 'hop_dong_ghi' },
          { ten: 'Thu tiền', icon: 'hand-coins', di: 'thu-tien', q: { lap: '1' }, quyen: 'phieu_thu_lap' },
          { ten: 'Sơ đồ phòng', icon: 'layout-grid', di: 'so-do', q: null, quyen: '' }
        ].filter(function (n) { return !n.quyen || S.coTheGhi(n.quyen); });
      });

      return { st, d, loi, dang, tai, ky, kpis, trangThai, donutOpt, thuTien, hoSo, thuChi, thuChiOpt, chiPhi, hetHan, hetHanOpt, heroStyle, tenNguoi, nutNhanh, U, loiChao: U.loiChao, go: function (a, b) { NT.go(a, b); } };
    },
    template: `
      <div class="page">
        <div v-if="loi" class="card"><div class="empty"><nt-icon name="triangle-alert" :size="32" /><div>{{ loi }}</div><button class="btn mt-12" @click="tai">Thử lại</button></div></div>
        <div v-else-if="!d" class="loading"><span class="spin"></span> Đang tải số liệu...</div>
        <template v-else>
          <div class="hero">
            <div class="hero-img" :style="heroStyle"></div>
            <div class="hero-txt">
              <small>{{ loiChao() }},</small>
              <h2>{{ tenNguoi }}</h2>
              <div>Hôm nay có <b>{{ d.loi_chao.hd_sap_het }} hợp đồng sắp hết hạn</b>, <b>{{ d.loi_chao.phong_chua_thu }} phòng chưa thu</b> kỳ {{ ky }} và <b>{{ d.loi_chao.khach_thieu_cccd }} khách thiếu CCCD</b>.</div>
            </div>
            <div class="hero-act">
              <button v-for="n in nutNhanh" :key="n.ten" class="btn" @click="go(n.di, n.q)"><nt-icon :name="n.icon" :size="16" /> {{ n.ten }}</button>
            </div>
          </div>

          <div class="kpis">
            <div v-for="k in kpis" :key="k.lb" class="kpi" :class="['t-' + k.tone, { 'has-spark': k.spark }]">
              <div class="lb">{{ k.lb }}</div>
              <div class="vl">{{ k.vl }}</div>
              <div class="sb"><span :class="k.subCls">{{ k.sb }}</span></div>
              <div v-if="k.prog !== undefined" class="prog"><i :style="{ width: k.prog + '%' }"></i></div>
              <nt-spark v-if="k.spark" :values="k.spark" :color="k.sparkColor" />
              <div class="ic"><nt-icon :name="k.icon" :size="17" /></div>
            </div>
          </div>

          <div class="grid4">
            <div class="card">
              <div class="card-h">Trạng thái phòng <span class="aside">{{ d.the.tong_phong }} phòng</span></div>
              <div class="card-b" v-if="trangThai">
                <div class="donut-wrap"><nt-chart type="doughnut" :data="trangThai.data" :options="donutOpt" :height="170" />
                  <div class="donut-mid"><span>Phòng</span><b>{{ d.the.tong_phong }}</b></div></div>
                <div class="legend"><span v-for="x in trangThai.nhan" :key="x[0]"><i :style="{ background: x[2] }"></i>{{ x[1] }}</span></div>
              </div>
            </div>
            <div class="card">
              <div class="card-h">Lấp đầy theo cơ sở <span class="aside">Đang thuê / tổng</span></div>
              <div class="card-b">
                <div v-if="!d.lap_day_theo_co_so.length" class="muted">Chưa có cơ sở nào.</div>
                <div v-for="c in d.lap_day_theo_co_so" :key="c.ma" class="hbar">
                  <span class="ellipsis" :title="c.ten"><b>{{ c.ma }}</b></span>
                  <div class="tr"><div class="fl" :style="{ width: Math.max(c.ty_le, 4) + '%' }">{{ c.ty_le }}% {{ c.dang_thue }}/{{ c.tong }}</div></div>
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-h">Thu tiền kỳ {{ ky }} <span class="aside" v-if="thuTien">Còn {{ U.fmtTr(thuTien.t.con_phai_thu_uoc_tinh) }}</span></div>
              <div class="card-b" v-if="thuTien">
                <div class="donut-wrap"><nt-chart type="doughnut" :data="thuTien.data" :options="donutOpt" :height="170" />
                  <div class="donut-mid"><b>{{ thuTien.t.ty_le }}%</b><span>Đã thu {{ thuTien.t.da_thu }}/{{ thuTien.t.tong }} phòng</span></div></div>
              </div>
            </div>
            <div class="card">
              <div class="card-h">Hồ sơ khách đang ở <span class="aside">{{ d.the.so_khach_o }} khách</span></div>
              <div class="card-b" v-if="hoSo">
                <div class="lbl">CCCD 2 mặt</div>
                <div class="stack"><i v-for="x in hoSo.cccd" :key="x.ten" v-show="x.so > 0" :style="{ width: x.pct + '%', background: x.mau }">{{ x.so }}</i></div>
                <div class="lbl mt-12">Tạm trú</div>
                <div class="stack"><i v-for="x in hoSo.tamtru" :key="x.ten" v-show="x.so > 0" :style="{ width: x.pct + '%', background: x.mau }">{{ x.so }}</i></div>
                <div class="legend" style="margin-top:12px"><span v-for="x in hoSo.cccd" :key="x.ten"><i :style="{ background: x.mau }"></i>{{ x.ten }}</span></div>
              </div>
            </div>
          </div>

          <div class="grid3">
            <div class="card">
              <div class="card-h">Thu – chi – lợi nhuận 12 tháng <span class="aside">Tháng {{ ky }} đang thu dở</span></div>
              <div class="card-b"><nt-chart v-if="thuChi" type="bar" :data="thuChi" :options="thuChiOpt" :height="230" /></div>
            </div>
            <div class="card">
              <div class="card-h">Chi phí 3 tháng <span class="aside" v-if="chiPhi">TB {{ U.fmtTr(chiPhi.tb) }}/th</span></div>
              <div class="card-b" v-if="chiPhi">
                <div v-if="!chiPhi.muc.length" class="muted">Chưa có khoản chi nào.</div>
                <div v-for="m in chiPhi.muc" :key="m.ten" class="hbar red"><span class="ellipsis" :title="m.ten">{{ m.ten }}</span><div class="tr"><div class="fl" :style="{ width: Math.max(m.pct, 3) + '%' }"></div></div><span class="vl">{{ U.fmtTr(m.so) }}</span></div>
              </div>
            </div>
            <div class="card">
              <div class="card-h">HĐ hết hạn 6 tháng tới</div>
              <div class="card-b"><nt-chart v-if="hetHan" type="bar" :data="hetHan" :options="hetHanOpt" :height="230" /></div>
            </div>
          </div>
        </template>
      </div>`
  };
})(window.NT = window.NT || {});
