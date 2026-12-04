load('config.js');
function execute(input) {
    try {
        var id = requireBook(input), url = bookUrl(id), zero = chapterUrl(id,'0000');
        var tried = {}, errors = [], candidates = [url,zero], best = [];
        for (var i=0;i<candidates.length;i++) {
            var current = candidates[i];
            if (tried[current]) continue;
            tried[current] = true;
            try {
                var doc = getDoc(current), explicit = '';
                doc.select('a[href*=chapter=]').forEach(function(a) {
                    var link = normalizeUrl(a.attr('href'),current);
                    if (bookId(link) === id && chapterId(link) && /^muc luc$/i.test(fold(a.text()))) explicit=link;
                });
                var chapters = parseChapters(doc,current,id);
                if (chapters.length > best.length) best=chapters;
                if (explicit && !tried[explicit]) candidates.push(explicit);
                // Prefer an explicit/zero TOC when it actually contains chapters.
                if (chapters.length && (current===zero || (i>1 && current!==url))) return Response.success(best);
            } catch(e) { errors.push(current+': '+str(e.message||e)); }
        }
        if (best.length) return Response.success(best);
        throw new Error('Không lấy được mục lục: '+(errors.join(' | ')||'không tìm thấy liên kết chương'));
    } catch(e) { return errorResponse(e); }
}
