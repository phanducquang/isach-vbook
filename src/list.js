load('config.js');
function execute(input, next) {
    try {
        var url = normalizeUrl(next || input || CATALOG);
        if (!url || bookId(url)) throw new Error('URL danh sách không hợp lệ');
        var doc = getDoc(url);
        return Response.success(parseBooks(doc, url), nextPage(doc, url));
    } catch (e) { return errorResponse(e); }
}
