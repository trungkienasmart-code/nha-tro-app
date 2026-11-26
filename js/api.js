/* api.js — gọi máy chủ Google Apps Script.
 * Mọi yêu cầu là POST với Content-Type text/plain (tránh lỗi CORS preflight của Apps Script).
 * Frontend KHÔNG tin tưởng gì ở chính nó: quyền hạn thật được backend kiểm tra ở mỗi lần gọi. */
(function (NT) {
  function ApiError(code, message) { const e = new Error(message); e.name = 'ApiError'; e.code = code; return e; }
  const API = { onAuthError: null, onOldVersion: null };

  API.call = async function (action, payload, opts) {
    opts = opts || {};
    const cfg = window.NT_CONFIG || {};
    if (!cfg.API_URL || /DÁN_URL/.test(cfg.API_URL)) throw ApiError('CAU_HINH', 'Chưa cấu hình địa chỉ máy chủ. Hãy sửa API_URL trong file config.js.');
    const ctl = new AbortController();
    const timer = setTimeout(function () { ctl.abort(); }, opts.timeout || 60000);
    let res;
    try {
      res = await fetch(cfg.API_URL, {
        method: 'POST', redirect: 'follow', signal: ctl.signal,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: action, payload: payload || {}, token: opts.token !== undefined ? opts.token : (NT.store ? NT.store.token() : ''), v: cfg.VERSION })
      });
    } catch (e) {
      throw ApiError('MANG', e && e.name === 'AbortError' ? 'Máy chủ phản hồi quá lâu, vui lòng thử lại.' : 'Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.');
    } finally { clearTimeout(timer); }
    let data;
    try { data = await res.json(); } catch (e) { throw ApiError('PHAN_HOI', 'Máy chủ trả về dữ liệu không hợp lệ.'); }
    if (!data || !data.ok) {
      const err = ApiError(data && data.code, (data && data.message) || 'Có lỗi xảy ra.');
      if ((err.code === 'TOKEN' || err.code === 'HET_PHIEN') && API.onAuthError) API.onAuthError(err);
      if (err.code === 'PHIEN_BAN_CU' && API.onOldVersion) API.onOldVersion(err);
      throw err;
    }
    return data.data;
  };

  NT.api = API;
})(window.NT = window.NT || {});
