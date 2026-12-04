load('config.js');
function execute() {
    try {
        var doc = getDoc(MOBILE), items = [], seen = {};
        doc.select('a[href*=story.php]').forEach(function(a) {
            var link = normalizeUrl(a.attr('href'), MOBILE), category = param(link,'category'), name = clean(a.text());
            if (!category || !name || param(link,'list') !== 'story' || seen[category]) return;
            seen[category] = true;
            items.push({title:name, input:link, script:'list.js'});
        });
        if (!items.length) throw new Error('Không tìm thấy thể loại');
        return Response.success(items);
    } catch(e) { return errorResponse(e); }
}
