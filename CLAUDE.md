@AGENTS.md

# Quy tắc riêng của dự án

## Git

- Người dùng tự tạo nhánh, commit và push. Claude không chạy các lệnh đó.
- Khi xong một tính năng, Claude hướng dẫn người dùng từng lệnh để tạo nhánh, commit và push: tên nhánh gợi ý, file cần thêm, nội dung commit, và file không nên đưa lên.
- Trước khi sửa, kiểm tra nhánh hiện tại. Nếu đang ở `main` thì dừng lại và nhắc người dùng tạo nhánh. Quy tắc này thay cho quy tắc tự tạo nhánh trong CLAUDE.md chung.

## Cách viết

- Không dùng dash (em dash U+2014 và en dash U+2013) trong câu trả lời, tài liệu, chú thích và nội dung giao diện mới. Thay bằng dấu phẩy, dấu chấm, dấu hai chấm hoặc viết lại câu.
- Dấu gạch nối `-` vẫn dùng trong tên file, mã, lệnh, đầu dòng danh sách và mẫu log bên dưới.

## Ghi log theo module

Sau mỗi bước hoàn thành, thêm một dòng vào file riêng của module trong `docs/process/`, ví dụ `docs/process/05-population-process.md`:

```
[timestamp] - [bước] - [trạng thái: done/in-progress/blocked] - [ghi chú]
```

`docs/process/current-module.md` do hook trong `.claude/settings.json` tự ghi mỗi khi Claude dùng Edit hoặc Write. Không sửa tay file này và không đưa vào git.

## Ghi quyết định

Khi đưa ra một quyết định quan trọng về logic nghiệp vụ (quy tắc tính toán, nguồn dữ liệu, trường hợp biên đặc biệt), ghi ngắn gọn vào `docs/DECISIONS.md`:

```
## [Tên quyết định]
- Bối cảnh: ...
- Quyết định: ...
- Lý do: ...
- File liên quan: ...
```

Không ghi lại toàn bộ mã, chỉ ghi lý do và quyết định.
