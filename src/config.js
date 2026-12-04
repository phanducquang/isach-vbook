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
function parseDetail(doc, url, id) {
    var name = '', author = '', cover = '', genres = [];
    doc.select('a[href*=story.php]').forEach(function(a) {
        var link = normalizeUrl(a.attr('href'),url);
        if (bookId(link) === id && !chapterId(link) && clean(a.text()) && !name) name = clean(a.text());
    });
    if (!name) name = textOf(doc,['h1','meta[property=og:title]','title']).replace(/\s*# mobile\s*$/i,'').replace(/\s*~\s*Chương.*$/i,'');
    if (!name) throw new Error('Không nhận diện được tên truyện');
    // Footer/title may include author. Prefer links in an explicitly labelled metadata row.
    doc.select('a[href*=author=], a[href*=category=]').forEach(function(a) {
        var label = clean(a.parent().text()), link = normalizeUrl(a.attr('href'),url), value = clean(a.text());
        if (!value || !link) return;
        if (!author && param(link,'author') && /^Tác giả\s*:/i.test(label)) author = value;
        if (param(link,'category') && /^Thể loại\s*:/i.test(label)) genres.push({title:value, input:link, script:'list.js'});
    });
    cover = absoluteImage(attrOf(doc,['meta[property=og:image]'],'content'),url);
    if (!cover) doc.select('img[alt]').forEach(function(img) {
        if (!cover && clean(img.attr('alt')) === name) cover = absoluteImage(img.attr('src'),url);
    });
    var description = textOf(doc,['meta[name=description]']);
    description = attrOf(doc,['meta[name=description]','meta[property=og:description]'],'content') || description;
    return {name:name, author:author, cover:cover, description:description, detail:author ? 'Tác giả: '+author : '', host:BASE_URL, url:bookUrl(id), genres:genres};
}
function parseChapters(doc, url, id) {
    var items = [], seen = Object.create(null);
    doc.select('a[href*=story.php][href*=chapter=]').forEach(function(a) {
        var link = normalizeUrl(a.attr('href'),url), chapter = chapterId(link), name = clean(a.text());
        if (bookId(link) !== id || !chapter || !name || /^(mục lục|chương trước|chương sau|chương tiếp|trang trước|trang sau|next|previous)$/i.test(name)) return;
        if (seen[chapter]) return;
        seen[chapter] = true;
        items.push({name:name, url:chapterUrl(id,chapter), host:BASE_URL, number:Number(chapter)});
    });
    items.sort(function(a,b){return a.number-b.number;});
    for (var i=0;i<items.length;i++) delete items[i].number;
    return items;
}
