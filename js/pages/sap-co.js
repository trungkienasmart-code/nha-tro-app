/* sap-co.js — trang giữ chỗ cho các màn hình sẽ làm ở bước tiếp theo, và trang "không có quyền" */
(function (NT) {
  NT.pages = NT.pages || {};
  NT.pages.SapCo = {
    props: { ten: String, khongQuyen: Boolean },
    template: `
      <div class="placeholder-page">
        <nt-icon :name="khongQuyen ? 'lock' : 'sparkles'" :size="38" />
        <h2 class="mt-12" style="color:var(--text)">{{ khongQuyen ? 'Bạn không có quyền xem mục này' : ten }}</h2>
        <p>{{ khongQuyen ? 'Hãy liên hệ quản trị viên nếu bạn cần dùng chức năng này.' : 'Màn hình này sẽ có ở bước tiếp theo. Dữ liệu và chức năng đã sẵn sàng ở máy chủ.' }}</p>
      </div>`
  };
})(window.NT = window.NT || {});
