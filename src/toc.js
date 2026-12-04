load('config.js');
function execute(input) {
    try {
        var id = requireBook(input), url = bookUrl(id), doc = getDoc(url);
        var toc = '';
        doc.select('a[href*=chapter=]').forEach(function(a) {
            var link = normalizeUrl(a.attr('href'),url);
            if (bookId(link) === id && /^mục lục$/i.test(clean(a.text()))) toc = link;
        });
        if (toc && toc !== url) { doc = getDoc(toc); url = toc; }
        var chapters = parseChapters(doc,url,id);
        if (!chapters.length) throw new Error('Không tìm thấy chương có liên kết hợp lệ');
        return Response.success(chapters);
    } catch(e) { return errorResponse(e); }
}
