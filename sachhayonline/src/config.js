var BASE = 'https://www.sachhayonline.com';
function str(v){return v==null?'':String(v);}
function clean(v){return str(v).replace(/\s+/g,' ').trim();}
function fold(v){return clean(v).toLowerCase().replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g,'a').replace(/[èéẹẻẽêềếệểễ]/g,'e').replace(/[ìíịỉĩ]/g,'i').replace(/[òóọỏõôồốộổỗơờớợởỡ]/g,'o').replace(/[ùúụủũưừứựửữ]/g,'u').replace(/[ỳýỵỷỹ]/g,'y').replace(/đ/g,'d').replace(/[\u0300-\u036f]/g,'');}
function absolute(raw,base){
    raw=str(raw).trim().replace(/&amp;/g,'&');
    if(!raw||raw.charAt(0)==='#'||/[\\\x00-\x20]/.test(raw))return '';
    if(/^\/\//.test(raw))raw='https:'+raw;
    if(/^https?:\/\//i.test(raw)){
        if(!/^https?:\/\/(?:www\.)?sachhayonline\.com(?:[/?#]|$)/i.test(raw))return '';
        raw=raw.replace(/^https?:\/\/(?:www\.)?sachhayonline\.com/i,BASE);
    }else if(/^[a-z][a-z0-9+.-]*:/i.test(raw))return '';
    else if(raw.charAt(0)==='/')raw=BASE+raw;
    else if(raw.charAt(0)==='?')raw=(base||BASE+'/').split('?')[0]+raw;
    else raw=(base||BASE+'/').split('?')[0].replace(/[^/]*$/,'')+raw;
    raw=raw.split('#')[0];
    var suffix=raw.slice(BASE.length), parts=suffix.split('?'), stack=[];
    parts[0].split('/').forEach(function(p){if(p==='..')stack.pop();else if(p&&p!=='.')stack.push(p);});
    return BASE+'/'+stack.join('/')+(parts.length>1?'?'+parts.slice(1).join('?'):'');
}
function pathOf(u){return str(u).slice(BASE.length).split('?')[0];}
function isBook(u){return u.indexOf(BASE+'/')===0&&/^\/tua-sach\/[^/]+\/?$/.test(pathOf(u));}
function isChapter(u){
    return str(u).indexOf(BASE+'/')===0&&/^\/(?:doc-online\/[^/]+\/\d+|tua-sach\/[^/]+\/[^/]+\/\d+)\/?$/.test(pathOf(u));
}
function chapterBook(u){
    var m=pathOf(u).match(/^\/tua-sach\/([^/]+)\/[^/]+\/\d+\/?$/);
    return m?BASE+'/tua-sach/'+m[1]:'';
}
function chapterNameFromUrl(u){
    var parts=pathOf(u).split('/'), raw=parts[parts.length-2]||'';
    try{raw=decodeURIComponent(raw);}catch(e){}
    raw=raw.replace(/-/g,' ');
    if(/^chuong\s+[ivxlcdm]+$/i.test(raw))return 'Chương '+raw.slice(7).toUpperCase();
    if(/^chuong\s+\d+$/i.test(raw))return 'Chương '+raw.slice(7);
    return raw?raw.charAt(0).toUpperCase()+raw.slice(1):'';
}
function isCategory(u){return u.indexOf(BASE+'/')===0&&/^\/danh-muc\/[^/]+\/?$/.test(pathOf(u));}
function canonical(u){return u.split('?')[0];}
function bookUrl(input){var u=absolute(input);if(!isBook(u))throw new Error('URL sách không hợp lệ');return canonical(u);}
function docOf(url){
    url=absolute(url);if(!url)throw new Error('URL không thuộc SachHayOnline');
    var r=fetch(url,{timeout:30000});
    if(!r||!r.ok)throw new Error('HTTP '+(r?r.status:'unknown')+' - '+url);
    if(r.url&&!absolute(r.url))throw new Error('Website chuyển hướng ngoài domain');
    var d=r.html();if(!d)throw new Error('Không nhận được HTML');
    return d;
}
function err(e){return Response.error('SachHayOnline: '+str(e.message||e));}
function firstText(doc,sels){for(var i=0;i<sels.length;i++){var x=doc.select(sels[i]);if(x.size()){var v=clean(x.first().text());if(v)return v;}}return '';}
function firstAttr(doc,sels,key){for(var i=0;i<sels.length;i++){var x=doc.select(sels[i]);if(x.size()){var v=str(x.first().attr(key));if(v)return v;}}return '';}
function firstHtml(doc,sels){for(var i=0;i<sels.length;i++){var x=doc.select(sels[i]);if(x.size()){var v=str(x.first().html());if(v)return v;}}return '';}
function imageUrl(raw,base){raw=str(raw).trim();if(!raw)return '';return absolute(raw,base);}
function getParam(u,k){var m=str(u).match(new RegExp('[?&]'+k+'=([^&#]*)'));return m?m[1]:'';}
function putParam(u,k,v){var re=new RegExp('([?&])'+k+'=[^&]*');var val=encodeURIComponent(v);return re.test(u)?u.replace(re,'$1'+k+'='+val):u+(u.indexOf('?')<0?'?':'&')+k+'='+val;}
function withoutPage(u){return str(u).replace(/([?&])page=\d+(?=&|$)/g,'$1').replace(/\?&/,'?').replace(/&&+/g,'&').replace(/[?&]$/,'');}
// Listing-only scope: do not change the document used by detail/toc/chap.
var LIST_CHROME='footer,[role=contentinfo],#footer,.footer,#site-footer,.site-footer,#footer-wrapper,.footer-wrapper,header,#header,.site-header,#site-header,.navbar,.main-menu,#main-menu,aside,.sidebar,#sidebar';
var LIST_NODES='a[href],h1,h2,h3,h4,h5,h6,strong,b,li';
function listingNodes(doc,url){
    doc.select(LIST_CHROME).forEach(function(el){el.remove();});
    var root=doc,main=doc.select('main,[role=main]');
    if(main.size()===1&&main.first().select('a[href*="/tua-sach/"]').size()>0)root=main.first();
    var nodes=[],start=-1,end=-1,slug=titleKey(pathOf(url).split('/').pop());
    root.select(LIST_NODES).forEach(function(el){
        if(end>=0)return;
        var href=str(el.attr('href')),t=fold(el.text());
        // Exact footer headings, even in legacy div-based templates.
        if(!href&&/^(?:tac pham noi bat|doc sach hay online)$/.test(t)){end=nodes.length;return;}
        if(!href&&start<0&&((pathOf(url)==='/'&&/^thu vien ebook mien phi$/.test(t))||
          (isCategory(url)&&slug&&titleKey(t)===slug)))start=nodes.length;
        nodes.push(el);
    });
    return nodes.slice(start>=0?start+1:0);
}
function nextPage(doc,url){
    var page=Number(getParam(url,'page')||1),next='';
    listingNodes(doc,url).forEach(function(a){
        var u=absolute(a.attr('href'),url);
        if(u&&withoutPage(u)===withoutPage(url)&&Number(getParam(u,'page'))===page+1)next=u;
    });
    return next;
}
function categoryItems(doc,url){var out=[],seen={};doc.select('a[href]').forEach(function(a){var u=absolute(a.attr('href'),url),t=clean(a.text());if(!isCategory(u)||!t)return;u=canonical(u);if(seen[u])return;seen[u]=true;out.push({title:t,input:u,script:'list.js'});});return out;}
function listingTitle(a){
    return clean(a.text())||clean(a.attr('title'))||clean(firstAttr(a,['img[alt]'],'alt'));
}
function listingCover(el,url){
    return imageUrl(firstAttr(el,['img[data-src]'],'data-src')||firstAttr(el,['img[data-original]'],'data-original')||firstAttr(el,['img[src]'],'src'),url);
}
function listingRow(el,url){
    // A row with exactly one book and explicit author/year can enrich its anchor.
    var links=[],keys={},author='';
    el.select('a[href]').forEach(function(a){
        var u=absolute(a.attr('href'),url);
        if(isBook(u)){u=canonical(u);if(!keys[u]){keys[u]=true;links.push(u);}}
        else if(!author&&/^\/tac-gia\/[^/]+\/?$/.test(pathOf(u)))author=clean(a.text());
    });
    if(links.length!==1)return null;
    var year=fold(el.text()).match(/\bxuat ban nam\s+(\d{4})\b/);
    if(!author&&!year)return null;
    var info=[];if(author)info.push(author);if(year)info.push('Xuất bản '+year[1]);
    return {url:links[0],description:info.join(' · '),cover:listingCover(el,url)};
}
function parseBooks(doc,url){
    var out=[],seen={},meta={},nodes=listingNodes(doc,url);
    nodes.forEach(function(el){
        var href=el.attr('href');
        if(!href){
            var row=listingRow(el,url);
            if(row)meta[row.url]=row;
            return;
        }
        var u=absolute(href,url);if(!isBook(u))return;
        u=canonical(u);var t=listingTitle(el),cover=listingCover(el,url);
        if(!t||/^(doc online|xem them|tai sach|chi tiet)$/i.test(fold(t))){
            if(cover){if(!meta[u])meta[u]={description:'',cover:cover};else if(!meta[u].cover)meta[u].cover=cover;}
            return;
        }
        if(seen[u]!=null){if(cover&&!out[seen[u]].cover)out[seen[u]].cover=cover;return;}
        seen[u]=out.length;out.push({name:t,link:u,cover:cover,description:'',host:BASE});
    });
    out.forEach(function(b){var m=meta[b.link];if(m){if(!b.cover)b.cover=m.cover||'';b.description=m.description||'';}});
    return out;
}
function isNav(t){return /^(?:[«»‹›←→<>\s]+|doc online|⭐ doc online|doc sach|doc ngay|muc luc|danh sach chuong|chuong truoc|chuong sau|chuong tiep(?: theo)?|tiep theo|quay lai|next|prev(?:ious)?)$/i.test(fold(t));}
function chapterNumber(name){
    var m=fold(name).match(/^chuong\s+(\d+|[ivxlcdm]+)(?=$|[\s.:–—-])/i);
    if(!m)return null;
    if(/^\d+$/.test(m[1]))return Number(m[1]);
    var roman=m[1].toUpperCase();
    if(!/^(?=[MDCLXVI]+$)M{0,4}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(roman))return null;
    var map={I:1,V:5,X:10,L:50,C:100,D:500,M:1000},total=0;
    for(var i=0;i<roman.length;i++){var v=map[roman.charAt(i)],next=map[roman.charAt(i+1)]||0;total+=v<next?-v:v;}
    return total;
}
function sortToc(items){
    // Sort only a flat, uniquely numbered list. Preserve multi-volume and mixed TOCs.
    var seen={},ordered=true;
    for(var i=0;i<items.length;i++){
        var num=chapterNumber(items[i].name);
        if(num===null||seen[num]){ordered=false;break;}
        seen[num]=true;
    }
    if(ordered)items.sort(function(a,b){return chapterNumber(a.name)-chapterNumber(b.name);});
    return items;
}
function parseToc(doc,url){
    var out=[],seen={},root=isBook(url)?canonical(url):chapterBook(url);
    function add(raw,t){
        var u=absolute(raw,url),name=clean(t);
        if(!isChapter(u)||!name||isNav(name)||/^(?:bat dau doc|chon chuong|doc tu dau)$/i.test(fold(name)))return;
        name=name.replace(/^[«»‹›←→<>\s]+|[«»‹›←→<>\s]+$/g,'');
        if(!name||isNav(name))return;
        var owner=chapterBook(u);
        if(owner&&root&&owner!==root)return;
        var key=canonical(u);if(seen[key])return;seen[key]=true;
        out.push({name:name,url:u,host:BASE});
    }
    doc.select('a[href]').forEach(function(a){add(a.attr('href'),a.text());});
    // A chapter selector may contain explicit URLs. Never generate URLs from numeric IDs.
    doc.select('select option[value]').forEach(function(a){add(a.attr('value'),a.text());});
    return sortToc(out);
}
function readerLink(doc,url){
    var result='';
    doc.select('a[href]').forEach(function(a){
        var u=absolute(a.attr('href'),url),t=fold(a.text()).replace(/^[⭐★\s]+/,'');
        if(!result&&isChapter(u)&&(!chapterBook(u)||chapterBook(u)===url)&&/^(?:bat dau doc|doc online|doc sach|doc ngay|doc tu dau)$/.test(t))result=u;
    });
    return result;
}
function escapeHtml(s){return str(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function accessNotice(t){return /^(?:vui long dang nhap|ban can dang nhap|ban khong co quyen|noi dung bi khoa|access denied|forbidden|just a moment|captcha)(?:\b|$)/i.test(fold(t));}
function label(body,label){var re=new RegExp('(?:^|\\s)'+label+'\\s*:\\s*(.*?)(?=\\s+(?:Tác giả|Thể loại|Vui lòng chọn|Danh sách chương|Đọc Online|PDF)\\b|$)','i'),m=str(body).match(re);return m&&m[1].length<160?clean(m[1]):'';}
function bookSlug(url){
    var raw=pathOf(url).split('/').filter(function(s){return !!s;}).pop()||'';
    try{return decodeURIComponent(raw);}catch(e){return raw;}
}
function titleKey(value){return fold(value).replace(/[^a-z0-9]+/g,'');}
function cleanTitle(value){
    return clean(value).replace(/\s*(?:[|–—-]\s*)?SachHayOnline(?:\.com)?(?:\s*[|–—-].*)?$/i,'').replace(/^(?:Đọc sách|Tải sách)\s*:\s*/i,'').trim();
}
function usableTitle(value){
    var t=cleanTitle(value), f=fold(t);
    return !!t&&t.length<=300&&!accessNotice(t)&&!/^(?:sachhayonline(?:\.com)?|trang chu|thu vien(?: sach(?: online)?)?|doc sach online|danh sach chuong|doc online|tai sach|dang nhap|not found|404|403|service unavailable|error|attention required|just a moment|checking your browser)(?:$|\s*[|:])/i.test(f);
}
function getBookName(doc,url,body,author,toc){
    var slug=bookSlug(url),key=titleKey(slug),fallback='',result='';
    function consider(value,allowFallback){
        var t=cleanTitle(value);
        if(!usableTitle(t))return;
        if(titleKey(t)===key){if(!result)result=t;}
        else if(allowFallback&&!fallback)fallback=t;
    }
    // Metadata and headings are independent sources; a slug match is preferred.
    ['h1','[itemprop=name]','.book-title','.book-name','.book-detail h2','h2.title'].forEach(function(s){
        try{doc.select(s).forEach(function(el){consider(el.text(),true);});}catch(e){}
    });
    ['meta[property=og:title]','meta[name=twitter:title]','meta[name=title]','meta[itemprop=name]'].forEach(function(s){
        try{consider(firstAttr(doc,[s],'content'),true);}catch(e){}
    });
    try{consider(firstText(doc,['title']),true);}catch(e){}
    try{doc.select('img[alt], a[href]').forEach(function(el){
        var href=absolute(el.attr('href'),url);
        if(isBook(href)&&canonical(href)===url)consider(el.text()||el.attr('title'),false);
        consider(el.attr('alt'),false);
    });}catch(e){}
    try{doc.select('.breadcrumb li,.breadcrumb-item,[aria-current=page]').forEach(function(el){consider(el.text(),false);});}catch(e){}
    if(result)return result;
    // A title that differs from the slug is acceptable only with real book metadata.
    if(fallback&&(author||toc.length))return fallback;
    // Recover a display label from the URL only when there is independent book evidence.
    if(key&&(toc.length||(author&&/the loai\s*:/i.test(fold(body))))){
        var name=slug.replace(/[-_]+/g,' ').trim();
        return name.charAt(0).toUpperCase()+name.slice(1);
    }
    return '';
}
function parseDetail(doc,url){
    var body=firstText(doc,['body']),pageTitle=firstText(doc,['title']),heading=firstText(doc,['h1']);
    if(accessNotice(heading)||accessNotice(pageTitle)||accessNotice(body)||/^(?:404|403|not found|service unavailable|checking your browser|attention required)(?:\b|$)/i.test(pageTitle))throw new Error('Trang nguồn không trả về nội dung sách hợp lệ: '+url);
    var author=firstText(doc,['[itemprop=author]','.book-author','.author-name'])||label(body,'Tác giả');
    var toc=parseToc(doc,url),name=getBookName(doc,url,body,author,toc);
    if(!name)throw new Error('Không nhận diện được tên sách (thiếu metadata/tiêu đề). URL: '+url);
    author=author.replace(/^Tác giả\s*:\s*/i,'');var category=label(body,'Thể loại');
    var tags=categoryItems(doc,url).filter(function(x){return fold(x.title)===fold(category);});
    var cover=imageUrl(firstAttr(doc,['meta[property=og:image]'],'content')||firstAttr(doc,['.book-cover img','.book-image img','img[itemprop=image]'],'src'),url);
    if(!cover)doc.select('img[alt]').forEach(function(img){if(!cover&&fold(img.attr('alt'))===fold(name))cover=imageUrl(img.attr('data-src')||img.attr('src'),url);});
    var description=firstText(doc,['.book-description','.book-desc','[itemprop=description]'])||firstAttr(doc,['meta[name=description]','meta[property=og:description]'],'content');
    var info=[];if(author)info.push('Tác giả: '+escapeHtml(author));if(category)info.push('Thể loại: '+escapeHtml(category));info.push(toc.length?'Số chương HTML tìm thấy: '+toc.length:'Chưa tìm thấy liên kết chương HTML trên trang chi tiết.');
    return {name:name,author:author,cover:cover,description:escapeHtml(description),detail:info.join('<br>'),url:url,host:BASE,type:'novel',format:'novel',ongoing:false,nsfw:false,locale:'vi',genres:tags};
}
