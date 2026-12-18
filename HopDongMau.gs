/**
 * =====================================================================
 * HopDongMau.gs — MẪU HỢP ĐỒNG THUÊ PHÒNG TRỌ (mặc định cho mọi khách mới)
 * =====================================================================
 * - Nội dung là HTML, có ký hiệu {{ten_truong}} — frontend sẽ thay bằng dữ liệu thật khi bấm "In hợp đồng".
 * - Mẫu được nạp vào bảng MauHopDong của sheet khách khi chạy "Dựng sheet mẫu".
 *   Chủ trọ có thể sửa/nhân bản mẫu ngay trong app (Cài đặt ▸ Thông số & hợp đồng).
 * - Khi in: khổ A4 dọc, Times New Roman 13, lề trên/dưới 20–25mm, trái 30–35mm, phải 15–20mm (frontend lo CSS).
 * - Muốn đổi nội dung mặc định: sửa chuỗi bên dưới, chạy lại "Dựng sheet mẫu" (khách cũ không bị đổi).
 *
 * DANH SÁCH KÝ HIỆU (frontend phải hỗ trợ):
 *  Ngày lập   : dia_danh, ngay, thang, nam, so_hd
 *  Bên A      : hkd_ten, chu_tro_ten, chu_tro_cccd, chu_tro_ngay_cap, chu_tro_noi_cap, hkd_dia_chi, dien_thoai, email_chu_tro
 *  Bên B      : khach_ho_ten, khach_ngay_sinh, khach_cccd, khach_ngay_cap, khach_noi_cap, khach_thuong_tru, khach_sdt, khach_email
 *  Phòng      : phong_ten, phong_goi ("phòng P101" / "Phòng 4"), phong_goi_hoa, tang, co_so_ten, co_so_dia_chi, phong_dien_tich, toi_da, so_nguoi
 *  Thời hạn   : ngay_bat_dau, ngay_ket_thuc, so_thang
 *  Tiền       : gia_thue, gia_thue_chu, tien_coc, tien_coc_chu, ky_thanh_toan, han_thanh_toan_ngay,
 *               gia_dien, gia_nuoc, cach_tinh_nuoc, phi_dich_vu, ngan_hang, so_tai_khoan, ten_tai_khoan
 *  Chỉ số     : chi_so_dien_nhan, chi_so_nuoc_nhan
 *  Cấu hình   : hd_bao_truoc_ngay, hd_gio_yen_tinh, hd_phat_cham_tra
 *  Khối bảng  : danh_sach_thanh_vien (bảng người ở cùng, frontend tự dựng)
 */

const MAU_HOP_DONG_THUE_PHONG = `
<div class="hd" style="font-family:'Times New Roman',serif;font-size:13pt;line-height:1.45;text-align:justify">

<div style="text-align:center">
  <b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br>
  <b>Độc lập – Tự do – Hạnh phúc</b><br>
  <span>———————</span>
</div>

<h2 style="text-align:center;font-size:15pt;margin:14px 0 2px">HỢP ĐỒNG THUÊ PHÒNG TRỌ</h2>
<p style="text-align:center;margin:0 0 10px">Số: {{so_hd}}</p>

<p><i>Căn cứ Bộ luật Dân sự năm 2015; Luật Nhà ở năm 2023; Luật Cư trú năm 2020; Luật Bảo vệ dữ liệu cá nhân năm 2025, Nghị định số 356/2025/NĐ-CP và các văn bản hướng dẫn thi hành;</i></p>
<p><i>Căn cứ nhu cầu và khả năng của hai bên.</i></p>
<p>Hôm nay, ngày {{ngay}} tháng {{thang}} năm {{nam}}, tại {{dia_danh}}, chúng tôi gồm:</p>

<p><b>BÊN CHO THUÊ (sau đây gọi là Bên A):</b></p>
<p>Hộ kinh doanh: <b>{{hkd_ten}}</b><br>
Người đại diện: <b>{{chu_tro_ten}}</b>, CCCD số: {{chu_tro_cccd}}, cấp ngày {{chu_tro_ngay_cap}}, nơi cấp: {{chu_tro_noi_cap}}<br>
Địa chỉ: {{hkd_dia_chi}}<br>
Điện thoại: {{dien_thoai}} – Email: {{email_chu_tro}}</p>

<p><b>BÊN THUÊ (sau đây gọi là Bên B):</b></p>
<p>Họ và tên: <b>{{khach_ho_ten}}</b>, sinh ngày: {{khach_ngay_sinh}}<br>
CCCD số: {{khach_cccd}}, cấp ngày {{khach_ngay_cap}}, nơi cấp: {{khach_noi_cap}}<br>
Nơi thường trú: {{khach_thuong_tru}}<br>
Điện thoại: {{khach_sdt}} – Email: {{khach_email}}</p>

<p>Hai bên thống nhất ký kết hợp đồng thuê phòng trọ với các điều khoản sau:</p>

<p><b>Điều 1. Đối tượng của hợp đồng</b></p>
<p>1.1. Bên A đồng ý cho Bên B thuê <b>{{phong_goi}}</b>, tầng {{tang}}, diện tích {{phong_dien_tich}} m², tại <b>{{co_so_ten}}</b>, địa chỉ: {{co_so_dia_chi}} (sau đây gọi là “Phòng”) để làm nơi ở.</p>
<p>1.2. Số người ở theo hợp đồng: <b>{{so_nguoi}}</b> người (tối đa {{toi_da}} người). Danh sách người ở cùng nêu tại Phụ lục 01.</p>
<p>1.3. Hiện trạng Phòng và tài sản kèm theo được ghi nhận trong biên bản bàn giao khi Bên B nhận phòng.</p>

<p><b>Điều 2. Thời hạn thuê</b></p>
<p>Thời hạn thuê là <b>{{so_thang}}</b> tháng, từ ngày <b>{{ngay_bat_dau}}</b> đến hết ngày <b>{{ngay_ket_thuc}}</b>. Hết thời hạn, nếu hai bên còn nhu cầu thì thỏa thuận gia hạn bằng văn bản hoặc ký hợp đồng mới.</p>

<p><b>Điều 3. Giá thuê, tiền cọc và thanh toán</b></p>
<p>3.1. Giá thuê phòng: <b>{{gia_thue}} đồng/tháng</b> (bằng chữ: {{gia_thue_chu}}).</p>
<p>3.2. Tiền điện: tính theo chỉ số công tơ, bằng (chỉ số cuối kỳ − chỉ số đầu kỳ) × đơn giá <b>{{gia_dien}} đồng/kWh</b>. Chỉ số điện khi nhận phòng: <b>{{chi_so_dien_nhan}}</b>.</p>
<p>3.3. Tiền nước: đơn giá <b>{{gia_nuoc}} đồng</b>, cách tính: {{cach_tinh_nuoc}}. Chỉ số nước khi nhận phòng: <b>{{chi_so_nuoc_nhan}}</b>.</p>
<p>3.4. Phí dịch vụ (rác, vệ sinh, internet và các dịch vụ chung khác): <b>{{phi_dich_vu}} đồng</b> theo kỳ thu.</p>
<p>3.5. Kỳ thanh toán: <b>{{ky_thanh_toan}}</b> tháng một lần, chậm nhất vào ngày <b>{{han_thanh_toan_ngay}}</b> của kỳ thu, bằng tiền mặt hoặc chuyển khoản vào tài khoản: <b>{{so_tai_khoan}}</b>, ngân hàng {{ngan_hang}}, chủ tài khoản {{ten_tai_khoan}}. Bên A lập phiếu thu và gửi cho Bên B mỗi kỳ.</p>
<p>3.6. Tiền đặt cọc: <b>{{tien_coc}} đồng</b> (bằng chữ: {{tien_coc_chu}}), Bên B nộp cho Bên A khi ký hợp đồng. Tiền cọc dùng để bảo đảm việc thực hiện hợp đồng và không được trừ vào tiền thuê các kỳ đang thuê, trừ khi hai bên có thỏa thuận khác.</p>
<p>3.7. Khi chấm dứt hợp đồng, Bên A hoàn trả tiền cọc cho Bên B trong vòng 07 ngày kể từ ngày hai bên bàn giao phòng và tất toán xong, sau khi trừ các khoản Bên B còn nợ (tiền thuê, điện, nước, dịch vụ) và chi phí khắc phục hư hỏng do lỗi của Bên B (nếu có), có chứng từ hoặc biên bản kèm theo.</p>
<p>3.8. Giá thuê chỉ được điều chỉnh khi hai bên thỏa thuận; Bên A phải thông báo trước ít nhất <b>{{hd_bao_truoc_ngay}}</b> ngày.</p>
<p>3.9. Thanh toán chậm: nếu Bên B chậm thanh toán so với thời hạn tại khoản 3.5, Bên B chịu {{hd_phat_cham_tra}}.</p>

<p><b>Điều 4. Quyền và nghĩa vụ của Bên A</b></p>
<p>4.1. Bàn giao phòng đúng thời hạn, đúng hiện trạng; bảo đảm Bên B sử dụng phòng ổn định trong suốt thời hạn thuê.</p>
<p>4.2. Bảo đảm cung cấp điện, nước và các dịch vụ đã thỏa thuận; bảo đảm an ninh trật tự và các điều kiện phòng cháy chữa cháy tại khu nhà trọ theo quy định.</p>
<p>4.3. Hỗ trợ Bên B và người ở cùng đăng ký tạm trú theo quy định của Luật Cư trú: cung cấp thông tin về chỗ ở, giấy tờ chứng minh chỗ ở hợp pháp và xác nhận cần thiết, trong vòng 03 ngày làm việc kể từ khi nhận được yêu cầu của Bên B.</p>
<p>4.4. Không tự ý vào phòng khi chưa báo trước, trừ trường hợp khẩn cấp (cháy, nổ, rò rỉ điện, nước, hoặc theo yêu cầu của cơ quan có thẩm quyền).</p>
<p>4.5. Kiểm tra, nhắc nhở và yêu cầu Bên B khắc phục khi vi phạm hợp đồng, nội quy; sửa chữa hư hỏng thuộc trách nhiệm của chủ nhà không do lỗi của Bên B.</p>
<p>4.6. Hoàn trả tiền cọc theo khoản 3.7 và bảo mật dữ liệu cá nhân của Bên B theo Điều 8.</p>

<p><b>Điều 5. Quyền và nghĩa vụ của Bên B</b></p>
<p>5.1. Thanh toán đầy đủ, đúng hạn tiền thuê, điện, nước, phí dịch vụ và các khoản khác theo hợp đồng.</p>
<p>5.2. Sử dụng phòng đúng mục đích để ở, đúng số người đã đăng ký; không cho thuê lại, nhượng lại phòng; không kinh doanh khi chưa được Bên A đồng ý bằng văn bản.</p>
<p>5.3. Cung cấp giấy tờ tùy thân đúng sự thật, thực hiện khai báo tạm trú cho mình và người ở cùng theo quy định.</p>
<p>5.4. Giữ gìn tài sản, vệ sinh chung; không tự ý sửa chữa, cải tạo, thay đổi kết cấu, ổ khóa, hệ thống điện nước; làm hư hỏng thì sửa chữa hoặc bồi thường theo giá thực tế.</p>
<p>5.5. Tuân thủ nội quy khu nhà trọ và quy định phòng cháy chữa cháy: không tàng trữ chất cháy nổ, chất cấm, vũ khí; không sử dụng thiết bị điện vượt công suất cho phép hoặc tự ý câu mắc điện; không để bếp, thiết bị đun nấu hoạt động khi không có người.</p>
<p>5.6. Giữ yên tĩnh trong khung giờ <b>{{hd_gio_yen_tinh}}</b>; không gây mất trật tự, ảnh hưởng người xung quanh; không nuôi vật nuôi khi chưa được Bên A đồng ý.</p>
<p>5.7. Báo ngay cho Bên A khi có sự cố điện, nước, cháy nổ, mất an ninh hoặc hư hỏng tài sản.</p>
<p>5.8. Khi trả phòng, bàn giao phòng đúng hiện trạng (trừ hao mòn tự nhiên), thanh toán đủ các khoản còn nợ.</p>
<p>5.9. <u>Thông báo lưu trú:</u> khi có bất kỳ người nào ngoài danh sách tại Phụ lục 01 ở lại Phòng qua đêm (kể cả người thân, bạn bè, khách), Bên B có trách nhiệm: (a) báo cho Bên A biết trước khi người đó ở lại, hoặc ngay khi người đó đến nếu phát sinh đột xuất; (b) tự thực hiện thông báo lưu trú với cơ quan đăng ký cư trú trên ứng dụng VNeID (hoặc hình thức khác theo quy định của pháp luật) trước 23 giờ của ngày bắt đầu lưu trú; trường hợp người đó đến sau 23 giờ thì thông báo trước 08 giờ sáng ngày hôm sau; (c) hiểu rằng thời gian lưu trú theo hình thức thông báo tối đa là 30 ngày; người ở từ 30 ngày trở lên phải được Bên B báo cho Bên A bằng văn bản để bổ sung vào danh sách người ở cùng và thực hiện đăng ký cư trú theo quy định.</p>
<p>5.10. Bên B chịu trách nhiệm trước pháp luật nếu không báo cho Bên A, không thông báo lưu trú, thông báo không đúng hạn hoặc không trung thực; đồng thời chịu trách nhiệm đối với mọi hành vi vi phạm pháp luật của người mà Bên B cho ở lại Phòng. Nếu vì lỗi này mà Bên A bị xử phạt hoặc phát sinh thiệt hại, Bên B phải hoàn trả, bồi thường cho Bên A.</p>
<p>5.11. <u>Đăng ký tạm trú:</u> Bên B và người ở cùng thuộc diện phải đăng ký tạm trú có trách nhiệm tự thực hiện đăng ký trong thời hạn theo quy định của Luật Cư trú; Bên A hỗ trợ theo khoản 4.3. Nếu hết thời hạn theo quy định mà Bên B hoặc người ở cùng chưa đăng ký tạm trú thành công thì Bên B chịu hoàn toàn trách nhiệm trước pháp luật và bồi thường thiệt hại cho Bên A (nếu có), trừ trường hợp việc chậm đăng ký do Bên A không cung cấp thông tin, giấy tờ mà Bên B đã yêu cầu hợp lệ theo khoản 4.3.</p>

<p><b>Điều 6. Chấm dứt hợp đồng và trả phòng</b></p>
<p>6.1. Hợp đồng chấm dứt khi: hết thời hạn mà không gia hạn; hai bên thỏa thuận chấm dứt; một bên đơn phương chấm dứt theo khoản 6.2, 6.3; hoặc các trường hợp khác theo quy định của pháp luật.</p>
<p>6.2. Mỗi bên có quyền đơn phương chấm dứt hợp đồng nếu báo trước cho bên kia ít nhất <b>{{hd_bao_truoc_ngay}}</b> ngày bằng văn bản hoặc tin nhắn có thể lưu giữ được. Nếu Bên B chấm dứt mà không báo trước đủ thời hạn, Bên B không được hoàn lại tiền cọc; nếu Bên A chấm dứt mà không báo trước đủ thời hạn (trừ trường hợp tại khoản 6.3), Bên A hoàn trả tiền cọc và bồi thường cho Bên B khoản tiền tương đương tiền cọc.</p>
<p>6.3. Bên A có quyền chấm dứt hợp đồng ngay, không phải bồi thường, nếu Bên B: (a) không thanh toán tiền thuê hoặc các khoản đã thỏa thuận mà đã được nhắc bằng văn bản hoặc tin nhắn nhưng không khắc phục trong 07 ngày; (b) sử dụng phòng sai mục đích, cho thuê lại; (c) vi phạm nghiêm trọng quy định về phòng cháy chữa cháy, an ninh trật tự hoặc gây thiệt hại nghiêm trọng đến tài sản, quyền lợi của Bên A và người khác; (d) vi phạm pháp luật tại phòng thuê; (e) không thực hiện thông báo lưu trú theo khoản 5.9 sau khi đã được Bên A nhắc nhở.</p>
<p>6.4. Khi chấm dứt, hai bên cùng chốt chỉ số điện, nước, lập biên bản bàn giao và tất toán trong ngày trả phòng.</p>

<p><b>Điều 7. Cam kết chung</b></p>
<p>7.1. Hai bên cam kết thực hiện đúng các điều khoản của hợp đồng; mọi sửa đổi, bổ sung phải bằng văn bản và có chữ ký của hai bên.</p>
<p>7.2. Tranh chấp phát sinh được giải quyết trước hết bằng thương lượng, hòa giải; nếu không thành, một trong hai bên có quyền khởi kiện tại Tòa án nhân dân có thẩm quyền nơi có Phòng cho thuê.</p>
<p>7.3. Hợp đồng có hiệu lực kể từ ngày ký, được lập thành 02 bản có giá trị pháp lý như nhau, mỗi bên giữ 01 bản. Phụ lục là một phần không tách rời của hợp đồng.</p>
<p>7.4. Mọi thông báo giữa hai bên được gửi qua số điện thoại (tin nhắn, ứng dụng nhắn tin) hoặc địa chỉ email nêu ở phần đầu hợp đồng và có giá trị như thông báo bằng văn bản. Thông báo được xem là đã nhận sau 24 giờ kể từ thời điểm gửi, nếu chưa có thông báo thay đổi thông tin liên hệ.</p>

<p><b>Điều 8. Bảo vệ dữ liệu cá nhân</b></p>
<p>8.1. <u>Dữ liệu được xử lý:</u> họ tên, ngày sinh, giới tính, số CCCD, ngày và nơi cấp, hình ảnh giấy tờ tùy thân (CCCD), số điện thoại, địa chỉ email, nơi thường trú, nghề nghiệp, biển số xe và thông tin của người ở cùng do Bên B cung cấp.</p>
<p>8.2. <u>Mục đích xử lý:</u> (a) lập, thực hiện và quản lý hợp đồng thuê; (b) quản lý lưu trú, hỗ trợ khai báo tạm trú theo Luật Cư trú; (c) lập phiếu thu, theo dõi thanh toán, liên hệ với Bên B; (d) thực hiện nghĩa vụ về kế toán, thuế và yêu cầu của cơ quan nhà nước có thẩm quyền. Bên A không sử dụng dữ liệu cho mục đích khác nếu chưa có sự đồng ý của Bên B.</p>
<p>8.3. <u>Cách thức xử lý và lưu trữ:</u> dữ liệu được nhập và lưu trên phần mềm quản lý nhà trọ của Bên A, sử dụng nền tảng điện toán đám mây của nhà cung cấp dịch vụ (có thể có máy chủ đặt ngoài lãnh thổ Việt Nam). Chỉ những người được Bên A phân quyền mới được truy cập, theo mức độ cần thiết cho công việc.</p>
<p>8.4. <u>Chia sẻ dữ liệu:</u> Bên A không bán, không chia sẻ dữ liệu cho bên thứ ba, trừ: (a) cơ quan nhà nước có thẩm quyền theo quy định của pháp luật; (b) đơn vị cung cấp phần mềm, hạ tầng lưu trữ tham gia với vai trò xử lý dữ liệu theo cam kết bảo mật.</p>
<p>8.5. <u>Thời gian lưu trữ:</u> trong thời hạn hợp đồng và sau khi chấm dứt trong khoảng thời gian cần thiết để thực hiện nghĩa vụ kế toán, thuế, giải quyết tranh chấp theo quy định của pháp luật; sau đó Bên A xóa hoặc ẩn danh dữ liệu.</p>
<p>8.6. <u>Quyền của Bên B</u> theo quy định của pháp luật về bảo vệ dữ liệu cá nhân, gồm quyền được biết, đồng ý hoặc không đồng ý, rút lại sự đồng ý, truy cập, chỉnh sửa, yêu cầu xóa, hạn chế xử lý, phản đối xử lý và khiếu nại. Bên B gửi yêu cầu cho Bên A qua số điện thoại hoặc email của Bên A tại phần đầu hợp đồng. Việc rút lại sự đồng ý không ảnh hưởng đến tính hợp pháp của việc xử lý đã thực hiện trước đó; Bên B hiểu rằng việc rút lại có thể ảnh hưởng đến khả năng tiếp tục thuê phòng và khai báo lưu trú.</p>
<p>8.7. <u>Cam kết của Bên A:</u> áp dụng biện pháp quản lý và kỹ thuật phù hợp (phân quyền, mật khẩu, hạn chế truy cập); thông báo cho Bên B khi xảy ra sự cố lộ, mất dữ liệu cá nhân gây ảnh hưởng đến Bên B theo quy định của pháp luật.</p>
<p>8.8. <u>Cam kết của Bên B:</u> cung cấp thông tin đúng sự thật và cập nhật khi có thay đổi; đã thông báo cho người ở cùng về việc cung cấp thông tin của họ. Đối với người chưa thành niên hoặc người cần được giám hộ, việc đồng ý do cha, mẹ hoặc người giám hộ hợp pháp thực hiện theo quy định.</p>
<p>8.9. Sự đồng ý xử lý dữ liệu cá nhân của Bên B và từng người ở cùng được lập riêng tại <b>Phụ lục 02</b>, tách biệt với việc ký hợp đồng này.</p>

<table style="width:100%;margin-top:18px;text-align:center;border:none">
<tr>
<td style="width:50%"><b>ĐẠI DIỆN BÊN A</b><br><i>(Ký, ghi rõ họ tên)</i><br><br><br><br><b>{{chu_tro_ten}}</b></td>
<td style="width:50%"><b>BÊN B</b><br><i>(Ký, ghi rõ họ tên)</i><br><br><br><br><b>{{khach_ho_ten}}</b></td>
</tr>
</table>

<div style="page-break-before:always"></div>
<p style="text-align:center"><b>PHỤ LỤC 01</b><br><b>DANH SÁCH NGƯỜI Ở CÙNG VÀ CHỈ SỐ KHI NHẬN PHÒNG</b><br><i>(Kèm theo Hợp đồng số {{so_hd}})</i></p>
<p>{{phong_goi_hoa}} – {{co_so_ten}}. Chỉ số điện khi nhận phòng: {{chi_so_dien_nhan}}; chỉ số nước: {{chi_so_nuoc_nhan}}.</p>
{{danh_sach_thanh_vien}}
<p>Hiện trạng tài sản khi bàn giao: ........................................................................................................<br>
.............................................................................................................................................</p>

<div style="page-break-before:always"></div>
<p style="text-align:center"><b>PHỤ LỤC 02</b><br><b>PHIẾU ĐỒNG Ý XỬ LÝ DỮ LIỆU CÁ NHÂN</b><br><i>(Kèm theo Hợp đồng số {{so_hd}})</i></p>
<p>Tôi đã đọc và hiểu nội dung Điều 8 của Hợp đồng về dữ liệu được xử lý, mục đích, cách thức, thời gian lưu trữ, đơn vị tham gia xử lý và các quyền của tôi. Tôi tự nguyện lựa chọn như sau:</p>
<p>☐ <b>Đồng ý</b> để <b>{{hkd_ten}}</b> xử lý dữ liệu cá nhân của tôi (kể cả hình ảnh CCCD) cho các mục đích tại khoản 8.2.<br>
☐ <b>Không đồng ý</b> (tôi hiểu có thể không đủ điều kiện để thuê phòng và khai báo lưu trú).</p>
<table style="width:100%;border-collapse:collapse" border="1" cellpadding="6">
<tr><th>Họ và tên</th><th>CCCD số</th><th>Ngày ký</th><th>Chữ ký</th></tr>
<tr><td>{{khach_ho_ten}}</td><td>{{khach_cccd}}</td><td>{{ngay}}/{{thang}}/{{nam}}</td><td><br><br></td></tr>
<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><br><br></td></tr>
<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><br><br></td></tr>
<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><br><br></td></tr>
</table>
<p style="font-size:11pt"><i>Mỗi người ở cùng ký riêng một dòng. Với người chưa thành niên: cha, mẹ hoặc người giám hộ ký thay và ghi rõ quan hệ.</i></p>

</div>
`;
