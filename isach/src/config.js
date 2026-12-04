var BASE_URL = 'https://isach.info';
var MOBILE = BASE_URL + '/mobile/';
var CATALOG = MOBILE + 'story.php?list=story';

function str(value) { return value == null ? '' : String(value); }
function clean(value) { return str(value).replace(/\s+/g, ' ').trim(); }
function param(url, name) {
    var m = str(url).match(new RegExp('[?&]' + name + '=([^&#]*)'));
    if (!m) return '';
    try { return decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { return ''; }
}
function setParam(url, name, value) {
    url = str(url).split('#')[0];
    var p = new RegExp('([?&])' + name + '=[^&]*');
    var encoded = encodeURIComponent(value);
    return p.test(url) ? url.replace(p, '$1' + name + '=' + encoded) : url + (url.indexOf('?') < 0 ? '?' : '&') + name + '=' + encoded;
}
function normalizeUrl(raw, base) {
    raw = str(raw).trim().replace(/&amp;/g, '&');
    if (!raw || raw.charAt(0) === '#') return '';
    if (/^\/\//.test(raw)) raw = 'https:' + raw;
    if (/^https?:\/\//i.test(raw)) {
        if (!/^https?:\/\/(?:www\.)?isach\.info(?:\/|$)/i.test(raw)) return '';
        raw = raw.replace(/^https?:\/\/(?:www\.)?isach\.info/i, BASE_URL);
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return '';
    else if (raw.charAt(0) === '/') raw = BASE_URL + raw;
    else if (raw.charAt(0) === '?') raw = (base || CATALOG).split('?')[0] + raw;
    else raw = (base || MOBILE).split('?')[0].replace(/[^/]*$/, '') + raw;
    raw = raw.replace(BASE_URL + '/mobile/../', BASE_URL + '/');
    return raw.replace(/^(https:\/\/isach\.info)\/(story|most_reading_bia)\.php/i, '$1/mobile/$2.php').split('#')[0];
}
function bookId(url) {
    if (!/\/story\.php\?/i.test(str(url))) return '';
    var id = param(url, 'story');
    return /^[a-zA-Z0-9_.~-]+$/.test(id) ? id : '';
}
function bookUrl(id) { return MOBILE + 'story.php?story=' + encodeURIComponent(id); }
function chapterUrl(id, chap) { return MOBILE + 'story.php?chapter=' + encodeURIComponent(chap) + '&story=' + encodeURIComponent(id); }
function chapterId(url) { var id = param(url, 'chapter'); return /^[0-9]+$/.test(id) ? id : ''; }
function requireBook(input) {
    var id = bookId(normalizeUrl(input));
    if (!id) throw new Error('URL truyện iSach không hợp lệ');
    return id;
}
function getDoc(url) {
    url = normalizeUrl(url);
    if (!url) throw new Error('URL không thuộc iSach');
    var response = fetch(url, {timeout: 15000});
    if (!response || !response.ok) throw new Error('HTTP ' + (response ? response.status : 'unknown') + ': ' + url);
    var doc = response.html();
    if (!doc) throw new Error('Không nhận được HTML');
    return doc;
}
function textOf(doc, selectors) {
    for (var i = 0; i < selectors.length; i++) {
        var s = doc.select(selectors[i]);
        if (s.size() > 0 && clean(s.first().text())) return clean(s.first().text());
    }
    return '';
}
function attrOf(doc, selectors, attr) {
    for (var i = 0; i < selectors.length; i++) {
        var s = doc.select(selectors[i]);
        if (s.size() > 0 && str(s.first().attr(attr))) return str(s.first().attr(attr));
    }
    return '';
}
function absoluteImage(raw, base) {
    raw = str(raw).trim();
    if (/^https?:\/\//i.test(raw)) return raw;
    if (/^\/\//.test(raw)) return 'https:' + raw;
    return normalizeUrl(raw, base);
}
function fold(s) {
    return clean(s).toLowerCase().replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g,'a').replace(/[èéẹẻẽêềếệểễ]/g,'e').replace(/[ìíịỉĩ]/g,'i').replace(/[òóọỏõôồốộổỗơờớợởỡ]/g,'o').replace(/[ùúụủũưừứựửữ]/g,'u').replace(/[ỳýỵỷỹ]/g,'y').replace(/đ/g,'d').replace(/[\u0300-\u036f]/g,'');
}
function errorResponse(e) { return Response.error('iSach: ' + str(e.message || e)); }
function parseBooks(doc, url) {
    var result = [], index = Object.create(null);
    doc.select('a[href*=story.php]').forEach(function (a) {
        var link = normalizeUrl(a.attr('href'), url), id = bookId(link);
        if (!id || chapterId(link)) return;
        var name = clean(a.text());
        var image = attrOf(a, ['img[src]'], 'src');
        if (!name) name = clean(attrOf(a, ['img[alt]'], 'alt') || a.attr('title'));
        var cover = absoluteImage(image, url);
        if (!name || /^(mục lục|trang chủ|xem thêm|epub|pdf)$/i.test(name)) {
            if (cover && index[id] !== undefined && !result[index[id]].cover) result[index[id]].cover = cover;
            return;
        }
        if (index[id] !== undefined) {
            if (!result[index[id]].cover && cover) result[index[id]].cover = cover;
            return;
        }
        index[id] = result.length;
        result.push({name:name, link:bookUrl(id), cover:cover, description:'', host:BASE_URL});
    });
    return result;
}
function nextPage(doc, url) {
    var current = Number(param(url, 'page') || '1'), candidate = '';
    doc.select('a[href*=page=]').forEach(function (a) {
        var link = normalizeUrl(a.attr('href'), url);
        if (!link || Number(param(link, 'page')) !== current + 1) return;
        if (link.split('?')[0] !== url.split('?')[0]) return;
        var keys = ['list','category','author','char','sort','search','keyword','q'];
        for (var i = 0; i < keys.length; i++) if (param(url, keys[i]) !== param(link, keys[i])) return;
        candidate = link;
    });
    return candidate;
}
function optionalText(doc, selectors) {
    try { return textOf(doc, selectors); } catch (e) { return ''; }
}
function optionalAttr(doc, selectors, attr) {
    try { return attrOf(doc, selectors, attr); } catch (e) { return ''; }
}
function detailTitle(value) {
    return clean(value).replace(/\s*#\s*mobile\s*$/i,'').replace(/\s*~\s*Chương\s*\d+.*$/i,'').trim();
}
function validTitle(value) {
    var t = detailTitle(value);
    return !!t && !/^(?:mục lục|trang chủ|đọc truyện|đăng nhập|isach(?:\.info)?|thư viện online|access denied|forbidden|not found|just a moment|attention required|403|404)(?:\s*[|:~-].*)?$/i.test(t);
}
function detailLabel(text, label) {
    // Jsoup's text() collapses lines; stop at the next known metadata label.
    var match = str(text).match(new RegExp('(?:^|\\s)' + label + '\\s*:\\s*(.*?)(?=\\s+(?:Tác giả|Thể loại|Nguyên tác|Dịch giả|Biên tập|Upload bìa|Up bìa|Số chương|Phí download|Nhóm đọc/download|Số lần đọc/download|Cập nhật|Download|Link download)\\s*:|\\s+Mục lục\\b|$)', 'i'));
    var value = match ? clean(match[1]) : '';
    return value.length <= 160 ? value : '';
}
function titleFromId(id) {
    return str(id).split('__')[0].replace(/_/g,' ').replace(/^\s+|\s+$/g,'');
}
function parseDetail(doc, url, id) {
    var body = optionalText(doc,['body']);
    var author = detailLabel(body,'Tác giả');
    var chapterCount = detailLabel(body,'Số chương');
    var category = detailLabel(body,'Thể loại');
    var ownTitle = '', genres = [], hasChapters = false, seenGenre = {};
    // Do not depend on parent() or on a particular metadata container.
    doc.select('a[href*=story.php]').forEach(function(a) {
        var link = normalizeUrl(a.attr('href'),url), value = clean(a.text());
        if (bookId(link) === id) {
            if (chapterId(link)) hasChapters = true;
            else if (!ownTitle && validTitle(value) && !/^(?:xem thêm|bìa sách|tải sách|đọc tiếp|epub|pdf)$/i.test(value)) ownTitle = value;
        }
        var genre = param(link,'category');
        if (category && genre && param(link,'list') === 'story' && fold(value) === fold(category) && !seenGenre[genre]) {
            seenGenre[genre] = true;
            genres.push({title:value,input:link,script:'list.js'});
        }
    });
    var metaTitle = detailTitle(optionalAttr(doc,['meta[property=og:title]','meta[name=twitter:title]'],'content'));
    var pageTitle = detailTitle(optionalText(doc,['title']));
    var heading = detailTitle(optionalText(doc,['h1','.ms_title','#story_title','.story_title']));
    var title = validTitle(metaTitle) ? metaTitle : (validTitle(pageTitle) ? pageTitle : '');
    if (!author && title && title.indexOf(' - ') >= 0) {
        var suffix = title.slice(title.lastIndexOf(' - ')+3);
        // Only accept a title suffix when it agrees with the author's URL slug.
        var authorSlug = id.split('__')[1] || '';
        if (authorSlug && fold(suffix).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'') === authorSlug.toLowerCase()) author = suffix;
    }
    if (author && title.slice(-(author.length+3)) === ' - '+author) title = title.slice(0,-(author.length+3));
    var name = validTitle(heading) ? heading : (validTitle(title) ? title : ownTitle);
    if (author && name.slice(-(author.length+3)) === ' - '+author) name = name.slice(0,-(author.length+3));
    // A generic/login/error page must not turn into a successful book response.
    if (!(author || chapterCount || hasChapters || ownTitle || category)) throw new Error('Trang không có thông tin sách hoặc mục lục');
    if (!validTitle(name)) name = titleFromId(id);
    if (!name) throw new Error('Không nhận diện được tên truyện');
    var cover = absoluteImage(optionalAttr(doc,['meta[property=og:image]'],'content'),url);
    if (!cover) {
        try {
            doc.select('img[alt]').forEach(function(img) {
                if (!cover && clean(img.attr('alt')) === name) cover = absoluteImage(img.attr('src'),url);
            });
        } catch (ignored) {}
    }
    var description = optionalAttr(doc,['meta[name=description]','meta[property=og:description]'],'content');
    if (!description) description = optionalText(doc,['#story_description','.story_description','.book-description']);
    var detail = [];
    if (author) detail.push('Tác giả: '+author);
    if (category) detail.push('Thể loại: '+category);
    if (chapterCount) detail.push('Số chương: '+chapterCount);
    return {name:name,author:author,cover:cover,host:BASE_URL,description:description,detail:detail.join('<br>'),url:bookUrl(id),type:'novel',format:'novel',ongoing:/chưa đầy đủ|chưa hoàn thành|đang cập nhật/i.test(chapterCount),genres:genres};
}
function loadDetail(id) {
    var urls = [bookUrl(id),chapterUrl(id,'0000')], errors = [];
    for (var i=0;i<urls.length;i++) {
        try { return parseDetail(getDoc(urls[i]),urls[i],id); }
        catch(e) { errors.push(''+e); }
    }
    throw new Error('Không mở được chi tiết sách '+id+': '+errors.join(' | '));
}
function navLabel(name) {
    return fold(name).replace(/^[<>«»‹›←→\s]+|[<>«»‹›←→\s.!:]+$/g,'').trim();
}
function isTocLabel(name) {
    return /^(?:muc luc|danh sach chuong|table of contents|contents)$/i.test(navLabel(name));
}
function isNavigation(name) {
    var t=navLabel(name);
    return !t || isTocLabel(t) ||
        /^(?:trang chu|bia sach|bia truyen|chuong truoc|chuong sau|chuong tiep(?: theo)?|chuong ke(?: tiep)?|trang truoc|trang sau|tiep theo|quay lai|ve dau|next|previous|prev|doc tiep|doc ngay|doc online|doc tu dau|bat dau doc|xem them|(?:click|nhan|bam)(?: vao)? day de doc(?: tiep| online| sach| truyen)?|(?:click|nhan|bam)(?: vao)? day de xem muc luc)$/i.test(t);
}
function chapterTocLinks(doc,url,id) {
    var result=[];
    doc.select('a[href*=chapter=]').forEach(function(a){
        var link=normalizeUrl(a.attr('href'),url);
        if(bookId(link)===id&&chapterId(link)&&isTocLabel(a.text())&&result.indexOf(link)<0)result.push(link);
    });
    return result;
}
function parseChapters(doc, url, id) {
    var items = [], seen = Object.create(null), tocIds = Object.create(null);
    chapterTocLinks(doc,url,id).forEach(function(u){tocIds[chapterId(u)]=true;});
    doc.select('a[href*=story.php][href*=chapter=]').forEach(function(a) {
        var link = normalizeUrl(a.attr('href'),url), chapter = chapterId(link), name = clean(a.text());
        if (bookId(link) !== id || !chapter || tocIds[chapter] || !name || isNavigation(name)) return;
        if (seen[chapter]) return;
        seen[chapter] = true;
        // Keep the exact linked chapter URL, including other query parameters.
        var item = {name:name,url:link,host:BASE_URL,type:'chapter',description:'',number:Number(chapter)};
        var label = fold(name+' '+str(a.attr('title')));
        if (/chuong bi khoa|yeu cau dang nhap|khong co quyen doc/.test(label)) item.lock=true;
        if (/chuong tra phi|chuong mat phi/.test(label)) item.pay=true;
        items.push(item);
    });
    items.sort(function(a,b){return a.number-b.number;});
    for (var i=0;i<items.length;i++) delete items[i].number;
    return items;
}
