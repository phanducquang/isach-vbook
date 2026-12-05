# vBook Extensions

Kho extension cá nhân cho vBook Reader.

## Cài đặt

Thêm URL registry duy nhất vào vBook:

```
https://raw.githubusercontent.com/phanducquang/isach-vbook/main/registry.json
```

| Extension | Version | Source | Mã nguồn |
|---|---:|---|---|
| iSach Personal (Beta) | 6 | https://isach.info | [isach/](isach/) |
| SachHayOnline (Beta) | 6 | https://www.sachhayonline.com | [sachhayonline/](sachhayonline/) |

Mỗi extension có manifest, script, test và ZIP riêng. Chỉ tăng version của extension được sửa trong manifest và registry. Đóng gói phiên bản mới thành plugin-vN.zip và cập nhật path trong registry, đồng thời cập nhật plugin.zip trong thư mục tương ứng. Các URL ZIP iSach cũ ở root được giữ lại cho tương thích, không phải nguồn phát hành mới. Giữ nguyên registry.json để người dùng không cần thêm lại kho.

## Kiểm thử offline

```sh
node isach/tests/test.js
node isach/tests/detail.test.js
node isach/tests/chapter.test.js
node sachhayonline/tests/test.js
node sachhayonline/tests/detail.test.js
```

## Phát hành

```sh
python3 build.py isach
python3 build.py sachhayonline
```

Lệnh build chỉ đóng gói từ manifest hiện tại; sau khi test, tăng version manifest và build lại nếu phát hành phiên bản mới. Cập nhật registry cho đúng version và đường dẫn ZIP trước khi commit. Các extension vẫn là beta: chưa kiểm thử đầy đủ trên vBook thật; selector HTML và tìm kiếm thực tế còn cần xác minh. Chỉ sử dụng nội dung được phép truy cập.


Search regression tests: `node isach/tests/search.test.js` and `node sachhayonline/tests/search.test.js`. Native search parameters and live vBook checks remain unverified.

TOC URL regression: `node sachhayonline/tests/toc.test.js`.

Listing scope regression: `node sachhayonline/tests/listing.test.js`.

Version 6: distinct original 96×96 PNG book icons bundled as icon.png and linked from registry.json. Build includes icon.png. No changes to reader scripts.
