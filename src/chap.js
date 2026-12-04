load('config.js');
function execute(input) {
    try {
        var id = requireBook(input), chapter = chapterId(normalizeUrl(input));
        if (!chapter) throw new Error('Thiếu ID chương');
        var url = chapterUrl(id,chapter), doc = getDoc(url);
        // Candidate selectors only: raw chapter DOM could not be verified.
        // Fail closed rather than return the whole page, menu or access notice.
        var selectors = ['#chapter_content','.chapter_content','#story_content','.story_content','#chapter-content','.chapter-content','.ms_text'];
        for (var i=0;i<selectors.length;i++) {
            var content = doc.select(selectors[i]);
            if (!content.size()) continue;
            content.select('script,style,iframe,form,nav,button,object,embed').remove();
            if (!clean(content.text()) || content.select('a[href*=chapter=]').size() > 3) continue;
            var html = '';
            content.forEach(function(el) {
                if (clean(el.text())) html += '<div>'+str(el.html())+'</div>';
            });
            if (html) return Response.success(html);
        }
        throw new Error('Không nhận diện được vùng nội dung chương hoặc chương không có quyền đọc. Cần kiểm tra HTML thực tế.');
    } catch(e) { return errorResponse(e); }
}
