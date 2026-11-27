/**
 * CẤU HÌNH FRONTEND — file duy nhất bạn cần sửa khi đổi máy chủ.
 *  API_URL : địa chỉ Web App Google Apps Script (kết thúc bằng /exec).
 *  VERSION : phiên bản giao diện, gửi kèm mỗi lần gọi. Nếu bạn đặt "phien_ban_toi_thieu" ở sheet Config của master
 *            cao hơn số này, khách đang mở bản cũ sẽ được yêu cầu tải lại trang.
 * File này không chứa bí mật nào (địa chỉ API công khai là bình thường; an toàn nằm ở token và kiểm tra phía backend).
 */
window.NT_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbxHKf6w12gaIUqULf-s9JtZESoHWN3gLFS7dG446WAUknjsAd6jrIGzh_BFdbi_lMs/exec',
  VERSION: '1.2.0',
  TEN_SAN_PHAM: 'Quản lý nhà trọ'
};
