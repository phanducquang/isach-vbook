load('config.js');
function candidate(el,explicit){
    var t=clean(el.text());if(!t||accessNotice(t)||isNav(t))return null;
    // Exclude page chrome, navigation and unrelated book suggestions.
    if(el.select('a[href*="/danh-muc/"],a[href*="/tua-sach/"],a[href*="/doc-online/"]').size()>0)return null;
    if(el.select('form,nav,footer,header').size()>0)return null;
    var p=el.select('p').size(),br=el.select('br').size();
    if(!explicit&&!(t.length>=120&&(p>=2||br>=3)))return null;
    if(explicit&&t.length<10)return null;
    return {element:el,score:t.length};
}
function extract(doc){
    var selectors=['#chapter-content','.chapter-content','#chapter_content','.chapter_content','#reading-content','.reading-content','#read-content','.read-content','#book-content','.book-content','#doc-online','.doc-online','.chapter-text','.entry-content','.content-chapter','[itemprop=articleBody]'];
    var best=null;
    // Remove active and page chrome elements only, using documented per-element remove().
    doc.select('script,style,iframe,object,embed,noscript,form,nav,footer,header,.ads,.advertisement,.chapter-nav,.pagination').forEach(function(e){e.remove();});
    for(var i=0;i<selectors.length;i++)doc.select(selectors[i]).forEach(function(el){var c=candidate(el,true);if(c&&(!best||c.score>best.score))best=c;});
    if(!best)doc.select('article,section,div').forEach(function(el){var c=candidate(el,false);if(c&&(!best||c.score>best.score))best=c;});
    if(!best)return '';
    return str(best.element.html());
}
function execute(input){try{var u=absolute(input);if(!isChapter(u))throw new Error('URL chương không hợp lệ');var doc=docOf(u),heading=firstText(doc,['h1']),body=firstText(doc,['body']);if(accessNotice(heading)||accessNotice(body))throw new Error('Chương yêu cầu quyền truy cập');var title=heading;var book=firstText(doc,['h2 a[href*="/tua-sach/"]']);if(book&&heading.indexOf(book+' - ')===0)title=heading.slice(book.length+3);if(!title||fold(title)===fold(book)||chapterBook(u))title=chapterNameFromUrl(u)||title;var content=extract(doc);if(!content)throw new Error('Không nhận diện vùng nội dung chương; cần kiểm tra HTML: '+u);return Response.success(content,title);}catch(e){return err(e);}}
