# SachHayOnline for vBook (Beta)

Extension `novel`, JavaScript for vBook, version 2. Only for content you are authorized to read. Does not bypass access controls or download/convert PDF files.

## Website analysis

- Home: https://www.sachhayonline.com/
- Category: https://www.sachhayonline.com/danh-muc/van-hoc-viet-nam-sach
- Pagination link: https://www.sachhayonline.com/danh-muc/van-hoc-viet-nam-sach?page=2
- Detail: https://www.sachhayonline.com/tua-sach/lam-di
- Chapter: https://www.sachhayonline.com/doc-online/chuong-1-tuoi-day-thi/179742
- PDF-only books are not supported by the text reader.

The above URL patterns and the presence of chapter links and metadata were observed in indexed pages. Raw DOM could not be retrieved; selectors and HTML extraction fallback have not been validated on the live site. No confirmed keyword-search endpoint: search.js detects a public GET form or searches the homepage titles only. Pagination is based on links, not guessed URL sequences. TOC maintains source order, removes duplicate and navigation links. Chapter extraction uses candidate content selectors, then a conservative structural heuristic. It rejects empty or explicit access-notice pages; it is not a guarantee of correct extraction. No headless browser or PDF conversion.

## Test and build

```sh
node tests/test.js
node tests/detail.test.js
python3 build.py
```

43 synthetic-fixture assertions passed; all eight JS files passed Node syntax checking. This is not a live HTML or Rhino/vBook runtime test.

`plugin.zip` contains manifest and src/ scripts only, for testing with vBook. If direct ZIP installation is unavailable, use the official developer CLI: https://github.com/Darkrai9x/vbook-extensions . Import/test/install using that repository's instructions. Registry hosting is not configured in this package; publish a registry pointing at the ZIP to distribute it remotely. A direct vBook installation or update has not been verified.

## Device validation

Test list and pagination, open a book, compare the TOC with the site, open one authorized chapter, then test offline reading. If the chapter fails, capture the exact error and URL plus the content element selector from the actual HTML. The default thread count is 1 with a 500 ms request delay; check site permissions before downloading.

Reference: https://github.com/Darkrai9x/vbook-extensions/blob/master/extension-api.md

## Version 2

Detail title fallback: heading, Open Graph/title, URL-matched image/breadcrumb, and slug only when book metadata is present. Reject generic and access-denied pages. Mock regressions only; no actual device HTML was available.

## Version 3 — search

Dò form GET/POST công khai. Nếu không thấy form/kết quả, lọc tên/slug từ tối đa 4 trang danh mục thực tế mỗi lượt. Query rỗng trả danh mục thật. Không tạo sách giả; lỗi HTTP khi không đọc được nguồn vẫn là lỗi. Fallback không tìm toàn bộ kho; chưa xác minh API AJAX hay từ khóa kiểm tra của vBook trên thiết bị. Test: `node tests/search.test.js`.

## Version 4 — chapter routes

Supports /doc-online/{slug}/{id} and /tua-sach/{book}/{chapter}/{id}. The second route was observed on Tắt đèn (chapter XXI, id 847). Sort flat uniquely numbered Arabic/Roman chapter lists, preserve mixed/volume order, accept explicit URL values from chapter selectors. No generated IDs or PDF conversion. The indexed detail page exposes only a subset of chapters; a full selector on the device has not been verified. Raw chapter DOM and vBook execution remain unverified. Test: `node tests/toc.test.js`.

## Version 5 — main listing scope

Listing and search use the shared ordered listing parser. Remove semantic/common chrome containers, prefer a semantic main region, start at the matching category/home heading where present, stop at the observed footer headings. Do not blacklist book names or URLs: e.g. Cổ học tinh hoa is valid when it appears in the main list. Extract author and publication year from a row when explicitly present. Use real same-category pagination only. Separate /danh-muc/van-hoc-viet-nam from /danh-muc/van-hoc-viet-nam-sach. No per-book request for covers. Fixtures model user screenshots and indexed pages; raw HTML selectors and on-device behavior remain unverified. Detail/TOC/chapter logic unchanged. Test: `node tests/listing.test.js`.
