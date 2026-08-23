# Savi — Đặc tả thiết kế MVP Thu–chi

Ngày: 2026-08-24  
Trạng thái: Đã duyệt trong hội thoại, chờ review tài liệu  
Phạm vi: một tài khoản VND, giao dịch Thu/Chi thủ công, offline-first

## 1. Mục tiêu

MVP giúp user:

- Khởi tạo Savi bằng số dư thực tế của một tài khoản ngân hàng.
- Ghi nhanh giao dịch Thu hoặc Chi.
- Nhập giao dịch cũ mà không làm sai số dư hiện tại.
- Xem số dư, tổng Thu, tổng Chi và dòng tiền ròng theo tháng.
- Sửa/xóa giao dịch và giữ số dư nhất quán.

MVP chưa bao gồm nhiều tài khoản, Chuyển khoản, đồng bộ ngân hàng, ngân sách, giao dịch lặp lại hoặc multi-currency.

## 2. Quyết định sản phẩm

- Chỉ hỗ trợ VND trong MVP.
- User bắt đầu với một tài khoản mặc định: `Tài khoản chính`.
- Có danh mục mặc định theo loại Thu/Chi; user được thêm danh mục riêng.
- Danh mục mặc định không xóa cứng, chỉ ẩn.
- Danh mục user tạo có thể sửa/xóa nếu chưa được sử dụng; đã sử dụng thì chỉ ẩn.
- Số dư ban đầu có ngày hiệu lực, mặc định là hôm nay.
- Ngày giao dịch mặc định là hôm nay nhưng user có thể chọn ngày khác.
- Số dư tính theo ngày giao dịch, không theo thời điểm user nhập.
- Ledger là nguồn dữ liệu chính; `accounts.balance` là cache để hiển thị nhanh.

## 3. Mô hình dữ liệu

### `accounts`

```text
id                  text primary key
name                text not null
currency            text not null default 'VND'
openingBalance      integer not null
openingBalanceDate  timestamp not null
balance             integer not null
createdAt           timestamp not null
```

`openingBalance` là số dư thực tế tại `openingBalanceDate`; không phải một transaction Thu.

### `categories`

```text
id          text primary key
name        text not null
icon        text not null
type        income | expense
isSystem    boolean not null default false
archivedAt  timestamp nullable
```

Category gắn với đúng một loại giao dịch trong MVP. Category đã được dùng không được hard-delete.

### `transactions`

```text
id          text primary key
accountId   text not null references accounts(id)
categoryId text not null references categories(id)
type        income | expense
amount      integer not null
note        text nullable
date        timestamp not null
createdAt   timestamp not null
updatedAt   timestamp not null
```

`amount` luôn là số nguyên không âm, tính theo đồng VND. Hướng dòng tiền nằm ở `type`, không mã hóa bằng số âm.

Nên có index cho `transactions.date`, `transactions.categoryId` và `transactions.accountId`; khi dữ liệu tăng, thêm composite index `(accountId, date)`.

## 4. Quy tắc số dư

Với một account:

```text
currentBalance = openingBalance
  + sum(income.amount where date >= openingBalanceDate)
  - sum(expense.amount where date >= openingBalanceDate)
```

Ví dụ số dư 10.000.000 VND từ ngày 01/08, sau đó nhập muộn một khoản Chi 1.000.000 VND ngày 05/08: số dư hiện tại là 9.000.000 VND.

Nếu số dư 10.000.000 VND có hiệu lực ngày 10/08, một khoản Chi ngày 05/08 chỉ bổ sung lịch sử và không làm thay đổi số dư hiện tại.

Khi thêm, sửa hoặc xóa transaction:

1. Validate input.
2. Mở database transaction.
3. Ghi thay đổi transaction.
4. Tính chênh lệch ảnh hưởng số dư dựa trên `date` và `openingBalanceDate`.
5. Cập nhật `accounts.balance`.
6. Commit; nếu có lỗi thì rollback toàn bộ.

Không được để UI tự cộng/trừ số dư bằng một thao tác độc lập với việc ghi transaction.

## 5. Luồng người dùng

### 5.1. Onboarding

1. Tạo account mặc định `Tài khoản chính`.
2. Nhập số dư hiện tại.
3. Chọn ngày hiệu lực; mặc định hôm nay.
4. Seed category mặc định.
5. Hoàn tất và chuyển đến Tổng quan.

Helper text cần giải thích: “Các giao dịch trước ngày hiệu lực chỉ dùng để bổ sung lịch sử, không thay đổi số dư hiện tại.”

### 5.2. Tổng quan

Hiển thị theo thứ tự ưu tiên:

1. Số dư hiện tại.
2. Tổng Thu, Tổng Chi, Dòng tiền ròng của tháng đang xem.
3. Giao dịch gần đây.
4. Nút `+ Thêm giao dịch`.

Số tiền dùng formatter VND; Thu có dấu `+`, Chi có dấu `−`. Không dùng màu sắc làm tín hiệu duy nhất.

### 5.3. Thêm/sửa giao dịch

Form gồm:

- Segmented control `Chi | Thu`, mặc định `Chi`.
- Số tiền, bắt buộc, bàn phím số.
- Category phù hợp với type đã chọn.
- Ngày giao dịch, mặc định hôm nay.
- Ghi chú, tùy chọn.
- Nút `Lưu giao dịch`.

Khi sửa type, category hiện tại phải được kiểm tra lại; nếu không phù hợp, yêu cầu user chọn category mới.

Form phải giữ nguyên dữ liệu khi validation hoặc database error. Nút lưu bị disable trong lúc đang lưu để tránh double submit.

### 5.4. Danh sách giao dịch

- Nhóm theo ngày.
- Mỗi dòng hiển thị category/icon, note hoặc tên category, ngày/account khi cần và số tiền có dấu.
- Filter theo tháng, type và category.
- Chạm vào dòng để sửa.
- Xóa yêu cầu confirmation; nếu dùng swipe action phải có nút thao tác thay thế.

Empty state: “Chưa có giao dịch nào trong tháng này.” và CTA thêm giao dịch.

## 6. Validation và lỗi

- Số tiền bắt buộc, lớn hơn 0, là số nguyên và không vượt giới hạn an toàn.
- Category phải tồn tại, chưa bị archive và khớp `type`.
- Ngày giao dịch bắt buộc.
- Note có thể rỗng; trim chuỗi trước khi lưu.
- Không reset form khi insert/update thất bại.
- Không hiển thị dữ liệu tài chính trong log lỗi.
- Hiển thị lỗi cạnh field; lỗi database hiển thị thông báo tổng quát, giữ dữ liệu form.

Trạng thái cần thiết: loading, empty, validation error, save error và offline/local success.

## 7. Accessibility và visual behavior

- Mọi input có label nhìn thấy được, không chỉ dùng placeholder.
- Nút/icon-only có `accessibilityLabel`.
- Thu/Chi được biểu thị bằng label, icon hoặc dấu `+`/`−`, không chỉ bằng màu.
- Touch target tối thiểu 44pt.
- Summary và danh sách dùng text có thể đọc bằng screen reader.
- Không để số tiền bị cắt khi tăng cỡ chữ.
- UI theo design system Lumen hiện có: dark-first, tone trung tính, không dùng đỏ như phán xét cho mọi khoản Chi.

## 8. Kiến trúc xử lý

Tách các trách nhiệm sau:

- `transaction-schema.ts`: validate form input/output.
- Transaction repository/service: insert, update, delete và cập nhật balance trong một database transaction.
- Query layer: lấy summary theo kỳ, danh sách giao dịch và filter.
- UI screens/components: render state và gọi service; không chứa logic cộng/trừ số dư.

Với schema hiện tại, cần migration thêm `openingBalance`, `openingBalanceDate`, `type`, và metadata category; dữ liệu cũ cần được backfill theo chính sách migration trước khi bật flow mới.

## 9. Acceptance criteria

- User mới có một account VND và nhập được opening balance/date.
- Ghi Thu làm tăng số dư đúng một lần.
- Ghi Chi làm giảm số dư đúng một lần.
- Giao dịch nhập muộn nhưng có `date >= openingBalanceDate` vẫn ảnh hưởng số dư.
- Giao dịch có `date < openingBalanceDate` không ảnh hưởng số dư hiện tại.
- Sửa giao dịch cập nhật theo phần chênh lệch, không cộng/trừ lại toàn bộ sai lệch.
- Xóa giao dịch sau confirmation hoàn tác đúng ảnh hưởng.
- Database error không tạo transaction dở dang hoặc balance lệch.
- Summary tháng tính đúng Thu, Chi và Ròng.
- Category không khớp type bị từ chối.
- Category đã dùng không bị hard-delete.
- Form giữ dữ liệu khi validation/database error.
- Giao diện có empty/loading/error states và accessibility labels.

## 10. Kiểm thử đề xuất

### Unit tests

- Hàm tính balance với transaction trước/sau opening date.
- Hàm tính chênh lệch khi đổi amount, type, date.
- Formatter VND và validation amount.
- Category filtering theo type và archive state.

### Integration tests

- Create income/expense + balance update atomic.
- Update transaction + balance correction.
- Delete transaction + balance rollback.
- Failed write leaves transaction and balance unchanged.

### Manual QA

- Onboarding không có transaction.
- Nhập lại giao dịch cũ nhiều ngày.
- Sửa giao dịch từ Thu sang Chi và ngược lại.
- Đổi ngày qua mốc `openingBalanceDate`.
- Double tap nút lưu.
- Text size lớn, screen reader, dark theme và trạng thái offline.

## 11. Ngoài phạm vi và hướng mở rộng

- Multi-account sẽ thêm account picker và Chuyển khoản với hai ledger entries liên kết.
- Multi-currency sẽ thay đổi formatter, minor unit và quy tắc quy đổi; không nên dùng VND assumption trong domain service.
- Sync cần idempotency key, conflict policy và trạng thái pending/posted.
- Budget và reports nâng cao sẽ đọc từ ledger, không tự tạo nguồn số dư riêng.

