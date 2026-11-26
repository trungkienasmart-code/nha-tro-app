/* co-so-phong.js — Cơ sở & phòng: danh sách cơ sở; sửa 1 cơ sở cùng toàn bộ danh sách phòng của nó */
(function (NT) {
  const { ref, reactive, computed, watch, nextTick } = Vue;
  const U = NT.util;
  NT.pages = NT.pages || {};

  const COT = ['ten_phong', 'tang', 'gia_thue', 'dien_tich', 'toi_da', 'ghi_chu'];   // thứ tự cột để phím Enter nhảy xuống đúng ô
  const BIN = U.NGAN_HANG.map(function (x) { return x[0]; });

  function phongTrong(p) {
    return Object.assign({ _k: U.uid(), id: '', ten_phong: '', tang: '', gia_thue: '', dien_tich: '', toi_da: 2, bao_tri: false, ghi_chu: '', khoa: false }, p || {});
  }

  NT.pages.CoSoPhong = {
    setup() {
      const S = NT.store, st = S.state;
      const tim = ref(''), menuMo = ref(''), dangLuu = ref(false);
      const ed = ref(null), loiForm = ref(''), nhanh = ref(null);
      const conHD = ref({});   // phòng đã có hợp đồng → khoá, không xoá được

      const ds = computed(function () {
        const b = st.boot; if (!b) return [];
        const qn = U.boDau(tim.value.trim());
        return b.coSo.filter(function (c) { return !qn || U.boDau(c.ma + ' ' + c.ten + ' ' + c.dia_chi).indexOf(qn) >= 0; })
          .sort(function (a, c) { return String(a.ma).localeCompare(String(c.ma)); })
          .map(function (c) { return Object.assign({}, c, { so_phong: b.phong.filter(function (p) { return p.co_so_id === c.id; }).length }); });
      });
      const tongPhong = computed(function () { return ds.value.reduce(function (s, c) { return s + c.so_phong; }, 0); });
      const ghi = computed(function () { return S.coTheGhi('co_so_ghi'); });

      async function lamMoiDuLieu() { await S.taiBoot(); S.taiThongKe().catch(function () {}); st.refreshKey++; }

      async function mo(cs) {
        loiForm.value = ''; menuMo.value = '';
        try { const r = await NT.api.call('hopDong.ds', {}); const m = {}; r.hopDong.forEach(function (h) { m[h.phong_id] = true; }); conHD.value = m; } catch (e) { conHD.value = {}; }
        if (!cs) {
          ed.value = { id: '', ma: '', ten: '', quan_ly: '', dia_chi: '', sdt: '', gia_dien: 3500, gia_nuoc: 20000, phi_dich_vu: 0, cach_tinh_nuoc: 'm3', cach_tinh_dich_vu: 'phong',
            ngan_hang: '', ma_ngan_hang: '', so_tai_khoan: '', ten_tai_khoan: '', ghi_chu: '', phong: [phongTrong()] };
          return;
        }
        const ph = st.boot.phong.filter(function (p) { return p.co_so_id === cs.id; })
          .sort(function (a, b) { return String(a.tang).localeCompare(String(b.tang), 'vi', { numeric: true }) || String(a.ten_phong).localeCompare(String(b.ten_phong), 'vi', { numeric: true }); });
        ed.value = {
          id: cs.id, ma: cs.ma, ten: cs.ten, quan_ly: cs.quan_ly || '', dia_chi: cs.dia_chi || '', sdt: cs.sdt || '', gia_dien: Number(cs.gia_dien) || 0, gia_nuoc: Number(cs.gia_nuoc) || 0,
          phi_dich_vu: Number(cs.phi_dich_vu) || 0, cach_tinh_nuoc: cs.cach_tinh_nuoc || 'm3', cach_tinh_dich_vu: cs.cach_tinh_dich_vu || 'phong',
          ngan_hang: BIN.indexOf(String(cs.ma_ngan_hang)) >= 0 ? String(cs.ma_ngan_hang) : (cs.ma_ngan_hang ? 'KHAC' : ''),
          ma_ngan_hang: String(cs.ma_ngan_hang || ''), so_tai_khoan: String(cs.so_tai_khoan || ''), ten_tai_khoan: cs.ten_tai_khoan || '', ghi_chu: cs.ghi_chu || '',
          phong: ph.map(function (p) { return phongTrong({ id: p.id, ten_phong: p.ten_phong, tang: p.tang, gia_thue: Number(p.gia_thue) || 0, dien_tich: Number(p.dien_tich) || '', toi_da: Number(p.toi_da) || 2, bao_tri: p.bao_tri === true || String(p.bao_tri).toLowerCase() === 'true', ghi_chu: p.ghi_chu || '', khoa: !!conHD.value[p.id] }); })
        };
        if (!ed.value.phong.length) ed.value.phong.push(phongTrong());
      }
      function dong() { ed.value = null; nhanh.value = null; }

      function chonNganHang() {
        const e = ed.value;
        if (e.ngan_hang === '') e.ma_ngan_hang = '';
        else if (e.ngan_hang !== 'KHAC') e.ma_ngan_hang = e.ngan_hang;
        else if (BIN.indexOf(e.ma_ngan_hang) >= 0) e.ma_ngan_hang = '';
      }

      function themDong() {
        const ph = ed.value.phong, cuoi = ph[ph.length - 1];
        ph.push(phongTrong(cuoi ? { tang: cuoi.tang, gia_thue: cuoi.gia_thue, dien_tich: cuoi.dien_tich, toi_da: cuoi.toi_da } : {}));
        return ph.length - 1;
      }
      function boDong(i) { ed.value.phong.splice(i, 1); }

      /** Enter: nhảy xuống ô cùng cột ở dòng dưới; ở dòng cuối thì thêm dòng mới. */
      async function enterXuong(i, c) {
        let j = i + 1;
        if (j >= ed.value.phong.length) j = themDong();
        await nextTick();
        const el = document.querySelector('[data-r="' + j + '"][data-c="' + c + '"]');
        if (el) { el.focus(); if (el.select) el.select(); }
      }

      function moNhanh() { nhanh.value = { tienTo: 'P', tang: '1', tu: 1, den: 6, gia_thue: '', dien_tich: '', toi_da: 2 }; }
      function taoNhanh() {
        const n = nhanh.value, ph = ed.value.phong;
        const tu = Number(n.tu), den = Number(n.den);
        if (!(tu >= 1 && den >= tu && den - tu < 100)) { S.toast('Khoảng số phòng không hợp lệ (tối đa 100 phòng mỗi lần).', 'err'); return; }
        const co = {}; ph.forEach(function (p) { co[String(p.ten_phong).toLowerCase()] = true; });
        let them = 0;
        for (let i = tu; i <= den; i++) {
          const ten = String(n.tienTo).trim() + String(n.tang).trim() + (i < 10 ? '0' + i : String(i));
          if (co[ten.toLowerCase()]) continue;
          if (ph.length === 1 && !ph[0].ten_phong && !ph[0].id) ph.splice(0, 1);
          ph.push(phongTrong({ ten_phong: ten, tang: 'Tầng ' + String(n.tang).trim(), gia_thue: n.gia_thue, dien_tich: n.dien_tich, toi_da: n.toi_da }));
          them++;
        }
        nhanh.value = null;
        S.toast('Đã thêm ' + them + ' phòng. Hãy kiểm tra rồi bấm Lưu.');
      }

      function kiemTra() {
        const e = ed.value;
        if (!/^[A-Za-z0-9]{2,6}$/.test(e.ma.trim())) return 'Mã cơ sở gồm 2–6 chữ hoặc số, không dấu.';
        if (!e.ten.trim()) return 'Vui lòng nhập tên cơ sở.';
        if (e.so_tai_khoan && !/^\d{4,25}$/.test(e.so_tai_khoan.trim())) return 'Số tài khoản chỉ gồm chữ số (4–25 số).';
        if (e.ma_ngan_hang && !e.so_tai_khoan) return 'Đã chọn ngân hàng thì cần nhập số tài khoản (để tạo mã QR).';
        const ten = {};
        for (let i = 0; i < e.phong.length; i++) {
          const p = e.phong[i];
          if (!p.ten_phong.trim()) return 'Dòng phòng thứ ' + (i + 1) + ' chưa có tên.';
          const k = p.ten_phong.trim().toLowerCase();
          if (ten[k]) return 'Tên phòng "' + p.ten_phong.trim() + '" bị trùng.';
          ten[k] = true;
          if (p.gia_thue === '' || Number(p.gia_thue) < 0) return 'Phòng ' + p.ten_phong + ' chưa có giá thuê.';
        }
        return '';
      }

      async function luu() {
        loiForm.value = kiemTra();
        if (loiForm.value) return;
        const e = ed.value;
        dangLuu.value = true;
        try {
          const r = await NT.api.call('coSo.luu', {
            coSo: { id: e.id, ma: e.ma.trim().toUpperCase(), ten: e.ten.trim(), quan_ly: e.quan_ly, dia_chi: e.dia_chi, sdt: e.sdt, gia_dien: Number(e.gia_dien) || 0, gia_nuoc: Number(e.gia_nuoc) || 0,
              phi_dich_vu: Number(e.phi_dich_vu) || 0, cach_tinh_nuoc: e.cach_tinh_nuoc, cach_tinh_dich_vu: e.cach_tinh_dich_vu, ma_ngan_hang: e.ma_ngan_hang.trim(),
              so_tai_khoan: e.so_tai_khoan.trim(), ten_tai_khoan: e.ten_tai_khoan, ghi_chu: e.ghi_chu },
            phong: e.phong.map(function (p) { return { id: p.id, ten_phong: p.ten_phong.trim(), tang: p.tang, gia_thue: Number(p.gia_thue) || 0, dien_tich: p.dien_tich === '' ? 0 : Number(p.dien_tich), toi_da: Number(p.toi_da) || 2, bao_tri: !!p.bao_tri, ghi_chu: p.ghi_chu }; })
          });
          S.toast('Đã lưu cơ sở ' + e.ten.trim() + '.');
          if (r.phong_giu_lai && r.phong_giu_lai.length) S.toast('Phòng ' + r.phong_giu_lai.join(', ') + ' đã có hợp đồng nên được giữ lại.', 'warn');
          dong();
          await lamMoiDuLieu();
        } catch (err) { loiForm.value = err.message; } finally { dangLuu.value = false; }
      }

      async function xoa(cs) {
        menuMo.value = '';
        const ok = await S.xacNhan({ tieuDe: 'Xoá cơ sở', noiDung: 'Xoá cơ sở "' + cs.ten + '" cùng ' + cs.so_phong + ' phòng? Chỉ xoá được khi chưa có hợp đồng nào.', nutOk: 'Xoá', nguyHiem: true });
        if (!ok) return;
        try { await NT.api.call('coSo.xoa', { id: cs.id }); S.toast('Đã xoá cơ sở.'); await lamMoiDuLieu(); } catch (e) { S.loi(e); }
      }

      return { st, tim, ds, tongPhong, ghi, menuMo, ed, loiForm, dangLuu, nhanh, mo, dong, chonNganHang, themDong, boDong, enterXuong, moNhanh, taoNhanh, luu, xoa, U, NGAN_HANG: U.NGAN_HANG, COT };
    },
    template: `
      <div class="page" @click="menuMo = ''">
        <div class="page-head"><div><h1>Cơ sở &amp; phòng</h1><p>Danh sách cơ sở, giá điện nước, phí dịch vụ và danh sách phòng của từng cơ sở.</p></div></div>
        <div class="toolbar">
          <input class="inp" style="width:300px" v-model="tim" placeholder="Tìm mã, tên cơ sở, địa chỉ..." aria-label="Tìm cơ sở">
          <span class="grow"></span>
          <button v-if="ghi" class="btn btn-primary" @click.stop="mo(null)"><nt-icon name="plus" :size="16" /> Thêm cơ sở</button>
        </div>
        <div class="card">
          <div class="card-h"><nt-icon name="building-2" :size="17" /> Danh sách cơ sở <span class="aside">{{ ds.length }} cơ sở · {{ tongPhong }} phòng</span></div>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>Mã</th><th>Tên cơ sở</th><th>Quản lý</th><th class="r">Số phòng</th><th class="r">Giá điện (đ/kWh)</th><th class="r">Giá nước</th><th class="r">Phí dịch vụ</th><th>SĐT</th><th></th></tr></thead>
              <tbody>
                <tr v-for="c in ds" :key="c.id">
                  <td><b>{{ c.ma }}</b></td>
                  <td><b>{{ c.ten }}</b><div class="muted sm">{{ c.dia_chi }}</div></td>
                  <td>{{ c.quan_ly }}</td>
                  <td class="r">{{ c.so_phong }}</td>
                  <td class="r">{{ U.fmtTien(c.gia_dien) }}đ</td>
                  <td class="r">{{ U.fmtTien(c.gia_nuoc) }}đ{{ c.cach_tinh_nuoc === 'dau_nguoi' ? '/người' : (c.cach_tinh_nuoc === 'khoan' ? '/phòng' : '') }}</td>
                  <td class="r">{{ U.fmtTien(c.phi_dich_vu) }}đ</td>
                  <td>{{ c.sdt }}</td>
                  <td style="position:relative;width:44px">
                    <button v-if="ghi" class="icon-btn" aria-label="Thao tác" @click.stop="menuMo = menuMo === c.id ? '' : c.id"><nt-icon name="ellipsis-vertical" /></button>
                    <div v-if="menuMo === c.id" class="menu-pop" @click.stop>
                      <button @click="mo(c)"><nt-icon name="pencil" :size="15" /> Sửa</button>
                      <button class="danger" @click="xoa(c)"><nt-icon name="trash-2" :size="15" /> Xoá</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!ds.length"><td colspan="9"><div class="empty"><nt-icon name="building-2" :size="32" /><div>Chưa có cơ sở nào{{ tim ? ' khớp từ khoá' : '' }}.</div></div></td></tr>
              </tbody>
            </table>
          </div>
          <div class="tbl-foot">Hiển thị {{ ds.length }} cơ sở</div>
        </div>

        <nt-modal v-if="ed" :title="ed.id ? 'Sửa cơ sở ' + ed.ten : 'Thêm cơ sở'" icon="building-2" :width="860" persistent @close="dong">
          <div class="sec-title" style="margin-top:0"><nt-icon name="building-2" :size="14" /> Thông tin cơ sở</div>
          <div class="form-grid" style="grid-template-columns:120px 1fr 1fr">
            <div class="field"><label>Mã <span class="req">*</span></label><input class="inp" v-model="ed.ma" maxlength="6" style="text-transform:uppercase" placeholder="CG"></div>
            <div class="field"><label>Tên cơ sở <span class="req">*</span></label><input class="inp" v-model="ed.ten"></div>
            <div class="field"><label>Quản lý</label><input class="inp" v-model="ed.quan_ly"></div>
          </div>
          <div class="form-grid mt-12">
            <div class="field"><label>Địa chỉ</label><input class="inp" v-model="ed.dia_chi"></div>
            <div class="field"><label>SĐT</label><input class="inp" v-model="ed.sdt" inputmode="tel"></div>
          </div>
          <div class="form-grid g3 mt-12">
            <div class="field"><label>Giá điện (đ/kWh)</label><nt-money v-model="ed.gia_dien" /></div>
            <div class="field"><label>Giá nước (đ/m³ hoặc đ/người)</label><nt-money v-model="ed.gia_nuoc" /></div>
            <div class="field"><label>Phí dịch vụ (đ/phòng hoặc đ/người)</label><nt-money v-model="ed.phi_dich_vu" /><div class="hint">Rác, wifi, vệ sinh... tự điền khi thu tiền</div></div>
          </div>
          <div class="form-grid mt-12">
            <div class="field"><label>Cách tính nước</label><select class="sel" v-model="ed.cach_tinh_nuoc"><option value="m3">Theo chỉ số (m³ tiêu thụ)</option><option value="dau_nguoi">Theo số người ở</option><option value="khoan">Khoán cố định theo phòng</option></select></div>
            <div class="field"><label>Cách tính phí dịch vụ</label><select class="sel" v-model="ed.cach_tinh_dich_vu"><option value="phong">Theo phòng</option><option value="nguoi">Theo số người ở</option></select></div>
          </div>
          <div class="field mt-12"><label>Ghi chú</label><input class="inp" v-model="ed.ghi_chu"></div>

          <div class="sec-title"><nt-icon name="qr-code" :size="14" /> Nhận thanh toán (mã QR VietQR trên phiếu thu)</div>
          <div class="form-grid g3">
            <div class="field"><label>Ngân hàng</label>
              <select class="sel" v-model="ed.ngan_hang" @change="chonNganHang"><option value="">— Chưa cấu hình —</option><option v-for="b in NGAN_HANG" :key="b[0]" :value="b[0]">{{ b[1] }}</option><option value="KHAC">Khác (tự nhập mã)</option></select>
              <input v-if="ed.ngan_hang === 'KHAC'" class="inp mt-8" v-model="ed.ma_ngan_hang" placeholder="Mã ngân hàng hoặc mã BIN">
            </div>
            <div class="field"><label>Số tài khoản</label><input class="inp" v-model="ed.so_tai_khoan" inputmode="numeric"></div>
            <div class="field"><label>Tên chủ tài khoản</label><input class="inp" v-model="ed.ten_tai_khoan" placeholder="NGUYEN VAN A"></div>
          </div>

          <div class="sec-title"><nt-icon name="door-open" :size="14" /> Danh sách phòng
            <span style="margin-left:auto;font-weight:500;text-transform:none;letter-spacing:0;color:var(--muted)">{{ ed.phong.length }} phòng</span></div>
          <div class="row" style="margin-bottom:8px">
            <button class="btn btn-sm" type="button" @click="themDong"><nt-icon name="plus" :size="14" /> Thêm dòng</button>
            <button class="btn btn-sm" type="button" @click="moNhanh"><nt-icon name="layers" :size="14" /> Tạo nhanh phòng</button>
          </div>
          <div style="max-height:300px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:4px 6px">
            <table class="room-edit">
              <thead><tr><th>Tên phòng</th><th>Tầng</th><th>Giá thuê</th><th>m²</th><th>Tối đa</th><th>Bảo trì</th><th>Ghi chú</th><th></th></tr></thead>
              <tbody>
                <tr v-for="(p, i) in ed.phong" :key="p._k">
                  <td style="width:110px"><input class="inp" v-model="p.ten_phong" :data-r="i" data-c="ten_phong" @keydown.enter.prevent="enterXuong(i, 'ten_phong')"></td>
                  <td style="width:100px"><input class="inp" v-model="p.tang" :data-r="i" data-c="tang" @keydown.enter.prevent="enterXuong(i, 'tang')"></td>
                  <td style="width:120px"><nt-money v-model="p.gia_thue" :data-r="i" data-c="gia_thue" @keydown.enter.prevent="enterXuong(i, 'gia_thue')" /></td>
                  <td style="width:70px"><input class="inp num" v-model.number="p.dien_tich" inputmode="decimal" :data-r="i" data-c="dien_tich" @keydown.enter.prevent="enterXuong(i, 'dien_tich')"></td>
                  <td style="width:70px"><input class="inp num" v-model.number="p.toi_da" inputmode="numeric" :data-r="i" data-c="toi_da" @keydown.enter.prevent="enterXuong(i, 'toi_da')"></td>
                  <td class="center" style="width:56px"><input type="checkbox" v-model="p.bao_tri" style="width:16px;height:16px;accent-color:var(--teal-600)" :aria-label="'Bảo trì ' + p.ten_phong"></td>
                  <td><input class="inp" v-model="p.ghi_chu" :data-r="i" data-c="ghi_chu" @keydown.enter.prevent="enterXuong(i, 'ghi_chu')"></td>
                  <td class="center" style="width:38px">
                    <nt-icon v-if="p.khoa" name="lock" :size="15" style="color:var(--muted-2)" title="Phòng đã có hợp đồng, không xoá được" />
                    <button v-else class="icon-btn" type="button" aria-label="Xoá dòng" @click="boDong(i)"><nt-icon name="x" :size="15" /></button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="hint muted sm mt-8">Nhấn Enter để xuống ô cùng cột ở dòng dưới · phòng đã có hợp đồng (🔒) không xoá được, hãy tick Bảo trì nếu tạm ngưng cho thuê.</div>
          <div v-if="loiForm" class="err-text">{{ loiForm }}</div>
          <template #footer>
            <button class="btn" type="button" @click="dong">Huỷ</button>
            <button class="btn btn-primary" type="button" :disabled="dangLuu" @click="luu"><nt-icon name="save" :size="15" /> {{ dangLuu ? 'Đang lưu...' : 'Lưu' }}</button>
          </template>
        </nt-modal>

        <nt-modal v-if="nhanh" title="Tạo nhanh phòng" icon="layers" :width="440" persistent @close="nhanh = null">
          <p class="muted" style="margin-top:0">Tên phòng = tiền tố + số tầng + số thứ tự 2 chữ số. Ví dụ tiền tố P, tầng 1, từ 1 đến 6 → P101 … P106.</p>
          <div class="form-grid">
            <div class="field"><label>Tiền tố</label><input class="inp" v-model="nhanh.tienTo"></div>
            <div class="field"><label>Số tầng</label><input class="inp" v-model="nhanh.tang"></div>
            <div class="field"><label>Từ số</label><input class="inp num" type="number" min="1" v-model.number="nhanh.tu"></div>
            <div class="field"><label>Đến số</label><input class="inp num" type="number" min="1" v-model.number="nhanh.den"></div>
            <div class="field"><label>Giá thuê</label><nt-money v-model="nhanh.gia_thue" /></div>
            <div class="field"><label>Diện tích (m²)</label><input class="inp num" v-model.number="nhanh.dien_tich" inputmode="decimal"></div>
            <div class="field"><label>Số người tối đa</label><input class="inp num" type="number" min="1" v-model.number="nhanh.toi_da"></div>
          </div>
          <template #footer><button class="btn" @click="nhanh = null">Huỷ</button><button class="btn btn-primary" @click="taoNhanh">Tạo phòng</button></template>
        </nt-modal>
      </div>`
  };
})(window.NT = window.NT || {});
