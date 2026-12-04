# iSach Personal (Beta) — vBook extension

**Trạng thái: bản thử nghiệm, chưa kiểm thử trên vBook thật hoặc HTML live.**

Extension độc lập (version 3), không ghi đè chủ động extension iSach version 3 trong repo gốc. Có thể xung đột định tuyến URL nếu cài cả hai; chỉ bật một extension khi thử. Không cần Node.js để chạy trên vBook; Node.js chỉ dùng cho kiểm thử offline/CLI.

## Phân tích nguồn

- Trang mobile: https://isach.info/mobile/
- Danh mục: https://isach.info/mobile/story.php?list=story
- Thể loại: https://isach.info/mobile/story.php?category=kiem_hiep&list=story
- Phân trang: https://isach.info/mobile/story.php?category=kiem_hiep&list=story&order=story_id&page=2
- Top mới: https://isach.info/mobile/most_reading_bia.php?sort=last_update_date
- Top đọc: https://isach.info/mobile/most_reading_bia.php?sort=page_view
- Top tải: https://isach.info/mobile/most_reading_bia.php?sort=download
- Chi tiết: https://isach.info/mobile/story.php?story=ac_thu_tieu_tu__tuyet_nhan
- URL chương có thể bắt đầu từ 0000; trang mục lục có thể cũng dùng 0000. Chỉ lấy liên kết có tiêu đề chương, không tạo ID theo số chương.

Các URL lấy từ liên kết/phiên bản được lập chỉ mục; không phải tất cả các endpoint có response truy cập được trong phiên này. Không lấy được raw HTML hoặc file JS của iSach từ repo gốc. Vì vậy bộ chọn CSS vùng nội dung là giả thuyết cần kiểm tra, không được coi là đã xác minh.

## Cấu trúc

- plugin.json: manifest, regex, đăng ký các script.
- src/config.js: chuẩn hóa URL, HTTP, hàm trích xuất danh sách/metadata/TOC, dùng chung qua load().
- src/home.js: 4 tab danh mục/top.
- src/genre.js: tìm liên kết category trên trang chủ.
- src/list.js: danh sách, khử trùng theo story ID, phân trang dựa vào URL kế tiếp.
- src/search.js: mở URL truyện trực tiếp hoặc tìm form search GET trong HTML; nếu không thấy trả lỗi rõ ràng. Chưa xác minh tìm từ khóa thực tế, không giả định endpoint POST.
- src/detail.js: tên, tác giả nếu nhận diện được, bìa từ metadata/alt, mô tả và thể loại nếu có. Không cam kết đầy đủ bìa/giới thiệu/tác giả trên HTML thực tế.
- src/toc.js: lấy mục lục từ liên kết thật, giữ ID có số 0 đầu, loại trùng và sắp xếp theo ID số.
- src/chap.js: chọn vùng nội dung qua danh sách CSS candidate; nếu không xác định được thì báo lỗi thay vì lấy toàn bộ HTML. Không thực hiện bypass xác thực, paywall, quyền đọc/download hoặc tải hàng loạt. Chỉ dùng cho nội dung được phép đọc.

## Test offline

```bash
node tests/test.js
node tests/detail.test.js
node tests/chapter.test.js
```

PASS: syntax 8 JS, manifest, regex, chuẩn hóa URL, mock danh sách/mục lục/phân trang, các đường xử lý lỗi HTTP. Mock không đại diện HTML thật, không kiểm tra Rhino bridge thực tế. Không có test live hay cài đặt thực tế.

## Kiểm thử trên điện thoại

1. Clone https://github.com/Darkrai9x/vbook-extensions và chép thư mục này vào repo (ví dụ `isach-personal/`).
2. Bật developer mode trên vBook, máy tính và điện thoại cùng mạng; dùng CLI tại `.agents/skills/vbook-extensions/scripts/vbook.js` để kết nối theo README/CLI của repo. Tham khảo `--help` để kiểm tra cú pháp hiện tại.
3. Chạy `home.js`, `genre.js` và `list.js` với URL thể loại ở trên; kiểm tra `data`, `data2`.
4. Chạy `search.js` với từ khóa thực tế và URL truyện; nếu form không được nhận diện, kiểm tra form HTML bằng DevTools trước khi cập nhật `discoverSearch()`.
5. Chạy `detail.js`, `toc.js` với URL thật từ kết quả; so sánh số chương và thứ tự với website. Chạy `chap.js` với chương được quyền đọc; đối chiếu nội dung, kiểm tra không lẫn menu hoặc thông báo đăng nhập. Điều chỉnh selector trong `chap.js` theo HTML thực tế.
6. Dùng CLI build/install chính thức sau khi test thành công. File `plugin.zip` đi kèm chỉ là ZIP đóng gói thủ công theo bố cục manifest/src, chưa xác minh định dạng import chính thức; ưu tiên CLI build từ mã nguồn.

## Tài liệu

- https://github.com/Darkrai9x/vbook-extensions/blob/master/isach/plugin.json
- https://github.com/Darkrai9x/vbook-extensions/blob/master/.agents/skills/vbook-extensions/reference/runtime.md
- https://github.com/Darkrai9x/vbook-extensions/blob/master/.agents/skills/vbook-extensions/reference/type-contracts.md
- https://github.com/Darkrai9x/vbook-extensions/blob/master/.agents/skills/vbook-extensions/reference/cli.md

## Version 2

- Bổ sung trường `ongoing` kiểu boolean; lấy metadata từ nhãn và title, không phụ thuộc `parent()`.
- Fallback URL `chapter=0000` nếu trang chính không trả được metadata hợp lệ.
- Kiểm thử regression với mock DOM (không phải HTML thật). Chưa xác minh trên thiết bị.
- Cập nhật từ registry.json; gói plugin-v2.zip tránh cache bản cũ.

## Version 3

- Mục lục fallback sang chapter=0000; giữ URL chương thật và lọc liên kết điều hướng.
- Sửa cách gọi remove() theo API HtmlElement; trả HTML và title qua Response.success.
- Bổ sung url/type/format vào detail. Kiểm thử mô phỏng 13 assertions cho TOC/chapter và chạy lại 12 assertions detail.
- Không thay đổi quyền đọc/tải của iSach, không tải EPUB/PDF hoặc vượt qua trang đăng nhập. Chỉ xử lý nội dung được phép đọc. CSS selector chưa được xác minh bằng DOM thực tế; cần test trên vBook.
- Registry trỏ plugin-v3.zip.

## Version 4 — search

Dò form GET/POST công khai tại trang search.php và trang chủ. Nếu không thấy form/kết quả, lọc tên/slug từ tối đa 4 trang danh mục thực tế mỗi lượt. Query rỗng trả danh mục thật. Không tạo sách giả; lỗi HTTP khi không đọc được nguồn vẫn là lỗi. Fallback không tìm toàn bộ kho; chưa xác minh API AJAX hay từ khóa kiểm tra của vBook trên thiết bị. Test: `node tests/search.test.js`.

## Version 5 — TOC navigation

The reported book Thép Đã Tôi Thế Đấy has 18 chapters, and its `chapter=0000` is a TOC. Filter resume, cover and TOC labels; exclude an ID only when explicitly identified as TOC on that page, not every zero ID. Prefer explicitly linked TOC; prevent stale TOC URLs from being treated as chapter content. The desktop indexed TOC was checked, mobile live HTML and device reading remain unverified. Existing user library TOC may need refresh after update. Tests include synthetic 18-chapter regression.
