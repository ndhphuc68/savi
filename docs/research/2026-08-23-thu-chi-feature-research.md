# Savi — Nghiên cứu chức năng Thu–chi

Ngày: 2026-08-23  
Phạm vi: app quản lý tài chính cá nhân, mobile-first, offline-first ở giai đoạn đầu  
Đối tượng: người dùng muốn biết tiền đã đi đâu và còn bao nhiêu trong kỳ

## 1. Tóm tắt điều hành

Chức năng Thu–chi của Savi nên giải quyết 3 việc theo thứ tự:

1. Ghi một giao dịch trong vài giây, với ngày, tài khoản, loại giao dịch, danh mục và số tiền.
2. Cho người dùng kiểm tra lại giao dịch dễ dàng theo kỳ, tài khoản, danh mục và từ khóa.
3. Biến lịch sử thành phản hồi có ngữ cảnh: tổng thu, tổng chi, dòng tiền ròng, xu hướng và các khoản bất thường.

Khuyến nghị sản phẩm: bắt đầu bằng ghi thủ công nhanh, chưa phụ thuộc kết nối ngân hàng. Tách rõ **Thu**, **Chi** và **Chuyển khoản**; nếu chỉ có hai loại hiện tại, tiền chuyển giữa hai tài khoản sẽ làm sai tổng thu/chi. Savi nên dùng số nguyên ở đơn vị nhỏ nhất của tiền tệ, mã tiền tệ chuẩn ISO 4217, và cập nhật số dư cùng giao dịch trong cùng một transaction database.

## 2. Cơ sở nghiên cứu

### 2.1. Người dùng cần nhìn thấy hành vi chi tiêu trước khi lập ngân sách

CFPB khuyến nghị xem lịch sử tài khoản/thẻ trong vài tháng, ghi lại toàn bộ chi tiêu và phân loại để lập ngân sách phản ánh thực tế; các khoản không thường xuyên và tiết kiệm cũng cần được tính đến. [CFPB — Assess your spending](https://www.consumerfinance.gov/owning-a-home/prepare/assess-your-spending/)

Một nghiên cứu khác của CFPB ghi nhận người dùng quan tâm đến phản hồi chi tiêu theo thời gian thực vì nó có thể giúp họ kiểm soát mua sắm bốc đồng, lập ngân sách và giảm bất định về tình hình tài chính. [CFPB — Consumer insights on managing spending](https://www.consumerfinance.gov/data-research/research-reports/consumer-insights-managing-spending/)

**Hàm ý cho Savi:** màn hình giao dịch không chỉ là CRUD. Sau khi lưu cần cho biết giao dịch ảnh hưởng thế nào đến tổng kỳ hiện tại; dashboard nên có phản hồi ngắn, trung tính và không phán xét.

### 2.2. Tiền tệ phải có quy ước rõ ràng

ISO 4217 định nghĩa mã tiền tệ alphabetic gồm 3 ký tự, mã số và quan hệ với đơn vị nhỏ hơn đối với các tiền tệ có minor unit. [ISO 4217](https://www.iso.org/standard/64758.html)

**Hàm ý cho Savi:** `VND` là mã hiển thị phù hợp hơn việc suy luận từ tên quốc gia; `amount` nên lưu dưới dạng integer theo `minorUnit` của currency, không dùng floating point. Với VND, đơn vị hiển thị thường là đồng; hệ thống vẫn nên lưu quy tắc tiền tệ riêng để không khóa thiết kế vào VND.

### 2.3. Giao dịch là dữ liệu nhạy cảm trên thiết bị

OWASP MASVS xem storage, cryptography, authentication, privacy và network là các nhóm kiểm soát quan trọng của mobile app; riêng nhóm storage yêu cầu bảo vệ dữ liệu nhạy cảm và tránh rò rỉ qua backup, log hoặc API. [OWASP MASVS](https://mas.owasp.org/MASVS/), [MASVS-STORAGE](https://mas.owasp.org/MASVS/05-MASVS-STORAGE/)

**Hàm ý cho Savi:** không ghi số dư, ghi chú riêng tư hoặc dữ liệu giao dịch vào log; cần có khóa ứng dụng/ẩn số dư và kế hoạch bảo vệ database khi app tiến tới đồng bộ hoặc backup.

### 2.4. Thao tác mobile phải hỗ trợ khả năng tiếp cận

React Native cung cấp `accessibilityLabel`, liên kết label với input và live region để screen reader hiểu controls, form và thay đổi trạng thái. [React Native — Accessibility](https://reactnative.dev/docs/accessibility)

WCAG 2.2 yêu cầu tương phản văn bản thông thường tối thiểu 4.5:1 và có tiêu chí về kích thước vùng tương tác. [W3C — WCAG 2.2](https://www.w3.org/TR/WCAG22/)

**Hàm ý cho Savi:** không dùng màu đỏ/xanh làm tín hiệu duy nhất; giao dịch cần có dấu `+`/`−`, nhãn Thu/Chi và accessibility label. Các chip danh mục, nút lưu, sửa/xóa phải đủ lớn và có tên đọc được.

### 2.5. Ghi giao dịch và cập nhật số dư phải nhất quán

SQLite đảm bảo atomic commit: các thay đổi trong một transaction hoặc cùng xảy ra hoặc không xảy ra, kể cả khi tiến trình bị gián đoạn. [SQLite — Atomic commit](https://www.sqlite.org/atomiccommit.html)

**Hàm ý cho Savi:** insert giao dịch, cập nhật số dư tài khoản và tạo bản ghi đối ứng cho chuyển khoản phải nằm trong cùng transaction; tránh để UI tự cộng/trừ số dư bằng một thao tác độc lập.

## 3. Định nghĩa nghiệp vụ

| Loại | Ý nghĩa | Ảnh hưởng số dư tài khoản | Tính vào dòng tiền |
|---|---|---:|---|
| Thu nhập | Tiền đi vào tài khoản | `+amount` | Tổng thu |
| Chi tiêu | Tiền đi ra khỏi tài khoản | `-amount` | Tổng chi |
| Chuyển khoản | Chuyển giữa hai tài khoản của cùng người dùng | Trừ nguồn, cộng đích | Không tính là thu/chi |
| Điều chỉnh | Sửa sai số dư hoặc khởi tạo số dư | Theo hướng điều chỉnh | Tùy chính sách, mặc định không tính vào chi tiêu |

Nên dùng `type` ở transaction thay vì suy ra type từ category. Category mô tả “tiền dùng cho việc gì”; type mô tả hướng dòng tiền. Không cho phép một category expense được chọn cho income nếu product chưa hỗ trợ category dùng chung.

## 4. Phạm vi MVP đề xuất

### Bắt buộc

- Tạo, sửa, xóa giao dịch Thu hoặc Chi.
- Chọn tài khoản, danh mục, số tiền, ngày giao dịch; ghi chú là tùy chọn.
- Chọn ngày mặc định là hôm nay nhưng cho phép sửa ngày.
- Danh sách nhóm theo ngày, hiển thị icon/category, note, account và số tiền có dấu.
- Tổng Thu, Tổng Chi, Dòng tiền ròng theo tháng hiện tại.
- Lọc theo kỳ, loại, tài khoản, danh mục; tìm kiếm note/category.
- Xác nhận trước khi xóa; có trạng thái rỗng, loading, lỗi và offline.
- Không cho số tiền bằng 0, âm, phân số ngoài quy tắc tiền tệ hoặc vượt giới hạn an toàn.

### Nên có sau MVP

- Chuyển khoản hai tài khoản với hai ledger entries liên kết.
- Giao dịch lặp lại/subscription.
- Đính kèm ảnh hóa đơn, import/export CSV.
- Ngân sách theo category và cảnh báo mức đã dùng.
- Đồng bộ nhiều thiết bị, backup/restore, khóa sinh trắc học.

### Chưa nên làm ngay

- Tự động đồng bộ ngân hàng khi chưa có mô hình reconciliation, pending/posted và xử lý duplicate.
- Tự động phân loại bằng AI khi chưa có cơ chế sửa category và đo độ chính xác.
- Biểu đồ dày đặc trên màn hình ghi giao dịch; biểu đồ nên thuộc Reports.

## 5. Luồng UX đề xuất

### Luồng ghi nhanh

1. Người dùng bấm `+ Thêm giao dịch` từ tab chính.
2. Chọn segmented control `Chi | Thu`; mặc định là `Chi` nếu đây là hành động thường dùng nhất.
3. Nhập số tiền ở vị trí nổi bật, bàn phím số mở ngay.
4. Chọn category gần đây hoặc category phổ biến; có `Thêm danh mục` ở cuối.
5. Chọn account; ngày mặc định hôm nay; note tùy chọn.
6. Bấm `Lưu giao dịch`; hiện kết quả trong danh sách và cập nhật summary.

### Luồng kiểm tra/lọc

- Header có kỳ hiện tại và nút đổi kỳ.
- Summary compact: Thu / Chi / Ròng.
- Filter chips: `Tất cả`, `Thu`, `Chi`, account, category.
- Danh sách nhóm theo ngày; mỗi dòng mở detail để sửa.
- Xóa dùng confirmation, không xóa bằng swipe-only; nếu dùng swipe phải có nút thay thế.

### Trạng thái cần thiết

- Empty: “Chưa có giao dịch nào trong tháng này.” + CTA thêm giao dịch.
- Validation: giữ nguyên dữ liệu đã nhập; lỗi đặt cạnh trường tương ứng.
- Save: disable nút khi đang lưu, nhưng phản hồi phải xuất hiện nhanh.
- Offline: cho phép ghi local và hiển thị trạng thái chưa đồng bộ khi sync được thêm.
- Error: không reset form nếu insert thất bại.

## 6. Đánh giá schema hiện tại

Hiện tại `transactions` đã có `accountId`, `categoryId`, `amount`, `note`, `date`, timestamps; `categories` có `type` income/expense và `accounts` có currency. Các điểm cần điều chỉnh trước khi mở rộng:

1. Thêm `transactions.type` hoặc đổi thiết kế category để type là thuộc tính chắc chắn của transaction. Hiện tại type chỉ nằm ở category nên chưa mô hình hóa được chuyển khoản.
2. Thêm `currency` hoặc `currencyExponent/minorUnit` ở transaction/account theo chính sách multi-currency. Không nên giả định mọi tài khoản đều VND.
3. Xác định rõ `amount` là minor unit. Với model hiện tại, validation đang yêu cầu số nguyên; cần thêm formatter hiển thị theo currency và tránh parse chuỗi có dấu phân cách sai.
4. Thêm index cho `date`, `accountId`, `categoryId` và có thể composite index `(accountId, date)` khi dữ liệu lớn hơn.
5. Cân nhắc soft delete hoặc audit metadata nếu có sync; tối thiểu giữ `updatedAt` chính xác khi sửa và không cho sửa trực tiếp số dư mà bỏ qua ledger.
6. Dùng database transaction cho mọi thao tác liên quan đến transaction và balance. Không cập nhật `accounts.balance` ở một request/handler tách rời.
7. Category nên có `isSystem`, `archivedAt` hoặc quy tắc không xóa category đang được dùng; xóa category sẽ làm foreign key của giao dịch cũ mất ý nghĩa.

## 7. Acceptance criteria cho MVP

- Ghi một giao dịch Chi hợp lệ làm giảm số dư đúng một lần.
- Ghi một giao dịch Thu hợp lệ làm tăng số dư đúng một lần.
- Insert thất bại không tạo giao dịch dở dang và không làm đổi số dư.
- Giao dịch bị sửa cập nhật đúng chênh lệch số dư; không cộng toàn bộ số mới thêm lần nữa.
- Giao dịch bị xóa hoàn tác đúng ảnh hưởng số dư sau khi xác nhận.
- Tổng theo kỳ không tính chuyển khoản nội bộ là Thu hoặc Chi.
- Đổi timezone/ngày không làm giao dịch rơi sang ngày sai trong UI; cần thống nhất cách lưu và hiển thị timezone.
- Số tiền hiển thị có currency, dấu hướng dòng tiền và không phụ thuộc màu sắc.
- Form có label đọc được bằng VoiceOver/TalkBack và giữ dữ liệu khi validation lỗi.
- Người dùng có thể tìm lại một giao dịch bằng category, note hoặc account.

## 8. Chỉ số nên đo sau khi phát hành

- Tỷ lệ người dùng tạo giao dịch đầu tiên trong phiên onboarding.
- Thời gian trung vị từ mở form đến lưu giao dịch.
- Tỷ lệ form bỏ dở và trường gây lỗi nhiều nhất.
- Tỷ lệ giao dịch được sửa category/ngày trong 24 giờ đầu — chỉ báo form mặc định hoặc phân loại chưa đúng.
- Tỷ lệ người dùng quay lại xem giao dịch theo tuần.
- Tỷ lệ duplicate hoặc điều chỉnh số dư — chỉ báo độ tin cậy của ledger.
- Crash/error rate khi lưu và thời gian phục hồi sau lỗi.

Không nên tối ưu chỉ theo số giao dịch được tạo: mục tiêu thật là dữ liệu đủ chính xác để người dùng tin vào tổng Thu–chi và ra quyết định.

## 9. Quyết định sản phẩm cần chốt

- Savi chỉ hỗ trợ VND trong MVP hay ngay từ đầu cho phép nhiều currency?
- Số dư account là số dư nhập ban đầu + ledger, hay chỉ là cache tính từ transactions?
- Chuyển khoản có nằm trong MVP không? Nếu có, cần thiết kế linked entries trước khi làm báo cáo.
- Xóa giao dịch là hard delete hay soft delete/audit?
- App có sync/cloud trong roadmap gần không? Nếu có, cần idempotency key, conflict policy và trạng thái pending ngay từ schema.
- Người dùng Việt Nam cần category mặc định nào: Ăn uống, Di chuyển, Nhà ở, Mua sắm, Hóa đơn, Sức khỏe, Giáo dục, Giải trí, Lương, Thưởng, Khác?

## 10. Kết luận triển khai

Đề xuất thứ tự: (1) hoàn thiện model Thu/Chi và số dư có tính nguyên tử, (2) làm form ghi nhanh + edit/delete + ngày, (3) làm transaction list/filter và summary theo tháng, (4) bổ sung chuyển khoản, (5) mới xây budget/report/sync. Đây là thứ tự cân bằng giữa giá trị người dùng và rủi ro sai số tài chính.

