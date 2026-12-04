load('config.js');
function execute(query, next) {
    try {
        query = clean(query);
        if (!query) return Response.success([], '');
        var direct = bookId(normalizeUrl(query));
        if (direct) {
            if (next) return Response.success([], '');
            var url = bookUrl(direct), doc = getDoc(url);
            var item = parseDetail(doc, url, direct);
            return Response.success([{name:item.name, link:url, cover:item.cover, description:item.author, host:BASE_URL}], '');
        }
        var url = next ? normalizeUrl(next) : discoverSearch(query);
        if (!url) throw new Error('Chưa xác định được form tìm kiếm GET của iSach; hãy mở truyện bằng URL hoặc danh mục.');
        var doc = getDoc(url);
        return Response.success(parseBooks(doc,url), nextPage(doc,url));
    } catch(e) { return errorResponse(e); }
}
function discoverSearch(query) {
    var doc = getDoc(MOBILE), found = '';
    doc.select('form').forEach(function(form) {
        if (found || !/^(get)?$/i.test(str(form.attr('method')))) return;
        var action = normalizeUrl(form.attr('action') || MOBILE, MOBILE);
        if (!action) return;
        var field = form.select('input[type=search][name], input[name=search], input[name=keyword], input[name=q], input[name=search_text], input[name=search_string]');
        if (field.size() !== 1) return;
        var name = str(field.first().attr('name'));
        if (!name || /login|password|register/i.test(action)) return;
        form.select('input[type=hidden][name]').forEach(function(input) {
            var key = str(input.attr('name'));
            if (/^[a-zA-Z0-9_-]+$/.test(key) && !/token|password|csrf|session/i.test(key)) action = setParam(action,key,str(input.attr('value')));
        });
        found = setParam(action,name,query);
    });
    return found;
}
