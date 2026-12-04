load('config.js');
function execute(input) {
    try {
        var url = normalizeUrl(input), id = requireBook(url), chapter = chapterId(url);
        if (!chapter) throw new Error('Thiếu ID chương');
        var doc = getDoc(url);
        var tocLinks=chapterTocLinks(doc,url,id);
        if(tocLinks.some(function(link){return chapterId(link)===chapter;})&&parseChapters(doc,url,id).length){
            throw new Error('URL này là trang mục lục, không phải chương. Hãy tải lại mục lục sách và chọn chương thật.');
        }
        var title = chapterTitle(doc);
        var content = extractChapter(doc);
        if (!content) throw new Error('Không nhận diện được nội dung chương '+chapter+'; có thể HTML đã thay đổi hoặc nội dung không được phép đọc. URL: '+url);
        return Response.success(content,title);
    } catch(e) { return errorResponse(e); }
}
function chapterTitle(doc) {
    var t = optionalText(doc,['h1.chapter-title','#chapter_title','.chapter_title','.ms_chapter_title','.ms_chapter']);
    if (t) return t;
    var page = optionalText(doc,['title']).replace(/\s*#\s*mobile\s*$/i,'');
    var m = page.match(/~\s*(.+)$/);
    return m ? clean(m[1]) : '';
}
function restrictedText(value) {
    var t = fold(value);
    // Refuse explicit notices, not arbitrary mentions in long story passages.
    return t.length < 600 && /(?:ban (?:can|phai) dang nhap|vui long dang nhap|ban khong co quyen (?:doc|truy cap|download)|noi dung (?:bi khoa|chi danh cho thanh vien)|chuong nay (?:bi khoa|yeu cau tra phi)|access denied|forbidden|captcha)/i.test(t);
}
function extractChapter(doc) {
    var selectors = ['#chapter_content','.chapter_content','#story_content','.story_content','#chapter-content','.chapter-content','#ms_text','.ms_text','#ms_content','.ms_content'];
    var body = optionalText(doc,['body']);
    if (restrictedText(body)) throw new Error('Trang yêu cầu quyền truy cập; hãy đọc bằng tài khoản có quyền trên iSach.');
    for (var i=0;i<selectors.length;i++) {
        var selector=selectors[i], content=doc.select(selector);
        if (!content.size()) continue;
        // The documented API exposes remove() on individual HtmlElement objects.
        var unwanted=doc.select(selector+' script, '+selector+' style, '+selector+' iframe, '+selector+' form, '+selector+' nav, '+selector+' button, '+selector+' object, '+selector+' embed');
        unwanted.forEach(function(el){el.remove();});
        var html='', blocked=false;
        content.forEach(function(el) {
            var text=clean(el.text());
            if (restrictedText(text)) {blocked=true;return;}
            if (!text || isNavigation(text)) return;
            if (el.select('a[href*=chapter=]').size()>3) return;
            var inner=str(el.html());
            if (inner) html+='<div>'+inner+'</div>';
        });
        if (blocked) throw new Error('Chương yêu cầu quyền truy cập trên iSach');
        if (html) return html;
    }
    return '';
}
