load('config.js');
function searchNormalize(u,b){return normalizeUrl(u,b);}
function searchPut(u,k,v){return setParam(u,k,v);}
function searchError(e){return errorResponse(e);}
function formPages(){return [MOBILE+'search.php',MOBILE];}
function browsePages(){return [CATALOG,MOBILE+'most_reading_bia.php?sort=last_update_date',MOBILE+'most_reading_bia.php?sort=page_view'];}
function directBook(q){var id=bookId(normalizeUrl(q));if(!id)return null;var b=loadDetail(id);return {name:b.name,link:bookUrl(id),cover:b.cover,description:b.author,host:BASE_URL};}

function matchesBook(b,q) {
    var text=fold(str(b.name)+' '+str(b.description)+' '+str(b.link).replace(/[_-]/g,' ')), words=fold(q).split(/\s+/);
    for(var i=0;i<words.length;i++)if(words[i]&&text.indexOf(words[i])<0)return false;
    return true;
}
function fetchSearch(url,body) {
    url=searchNormalize(url);if(!url)throw new Error('URL tìm kiếm ngoài nguồn');
    var opt={timeout:10000};
    if(body!=null){opt.method='POST';opt.headers={'Content-Type':'application/x-www-form-urlencoded'};opt.body=body;}
    var r=fetch(url,opt);if(!r||!r.ok)throw new Error('HTTP '+(r?r.status:'unknown')+' - '+url);
    if(r.url&&!searchNormalize(r.url))throw new Error('Chuyển hướng ngoài nguồn');
    var d=r.html();if(!d)throw new Error('Không nhận được HTML');
    return d;
}
function discoverForm(doc,base,q) {
    var found=null;
    doc.select('form').forEach(function(form){
        if(found)return;
        var method=str(form.attr('method')).toUpperCase()||'GET', action=searchNormalize(form.attr('action')||base,base);
        if((method!=='GET'&&method!=='POST')||!action||/login|register|password|account|auth|logout|download/i.test(action)||form.select('input[type=password]').size())return;
        var field=form.select('input[type=search][name],input[name=q],input[name=keyword],input[name=search],input[name=s],input[name=search_text],input[name=search_string],input[name=search_key],input[name=search_keyword],input[name=txtSearch]');
        if(field.size()!==1&&/search|tim-kiem/i.test(action))field=form.select('input[type=text][name],input:not([type])[name]');
        if(field.size()!==1)return;
        var key=str(field.first().attr('name'));if(!/^[a-zA-Z0-9_-]+$/.test(key))return;
        var pairs=[];
        form.select('input[type=hidden][name]').forEach(function(x){var k=str(x.attr('name'));if(k!==key&&/^[a-zA-Z0-9_-]+$/.test(k)&&!/password|session/i.test(k))pairs.push([k,str(x.attr('value'))]);});
        pairs.push([key,q]);
        if(method==='POST')found={url:action,body:pairs.map(function(x){return encodeURIComponent(x[0])+'='+encodeURIComponent(x[1]);}).join('&')};
        else{for(var i=0;i<pairs.length;i++)action=searchPut(action,pairs[i][0],pairs[i][1]);found={url:action,body:null};}
    });
    return found;
}
function token(mode,queue){return queue.length?JSON.stringify({mode:mode,queue:queue.slice(0,12)}):'';}
function parseToken(page){
    var t=JSON.parse(page);
    if(!t||!Array.isArray(t.queue)||!t.queue.length||t.queue.length>12||!(/^(native|catalog)$/.test(t.mode)))throw new Error('Token phân trang không hợp lệ');
    for(var i=0;i<t.queue.length;i++){t.queue[i]=searchNormalize(t.queue[i]);if(!t.queue[i])throw new Error('Token phân trang ngoài nguồn');}
    return t;
}
function catalogSearch(q,queue,cached){
    var seen={},ok=0,errors=[],budget=4;
    while(queue.length&&budget>0){
        var url=queue.shift();if(seen[url])continue;seen[url]=true;budget--;
        try{
            var d=cached&&cached.url===url?cached.doc:fetchSearch(url,null),all=parseBooks(d,url);
            if(!all.length)throw new Error('Không có liên kết sách hợp lệ');
            ok++;
            var next=nextPage(d,url);if(next&&!seen[next]&&queue.indexOf(next)<0)queue.push(next);
            var out=all.filter(function(b){return !q||matchesBook(b,q);});
            if(out.length)return Response.success(out,token('catalog',queue));
        }catch(e){errors.push(str(e.message||e));}
    }
    if(!ok)throw new Error('Không đọc được danh mục: '+errors.join(' | '));
    return Response.success([],token('catalog',queue));
}
function execute(q,page){
    try{
        q=clean(q);
        if(page){
            var t=parseToken(page);
            if(t.mode==='catalog')return catalogSearch(q,t.queue,null);
            var u=t.queue[0],d=fetchSearch(u,null),next=nextPage(d,u);
            return Response.success(parseBooks(d,u).filter(function(b){return matchesBook(b,q);}),token('native',next?[next]:[]));
        }
        var direct=directBook(q);if(direct)return Response.success([direct],'');
        if(!q)return catalogSearch('',browsePages(),null);
        var sources=formPages(),cached=null;
        for(var i=0;i<sources.length;i++){
            try{
                var src=sources[i],doc=fetchSearch(src,null);
                if(src===browsePages()[0])cached={url:src,doc:doc};
                var f=discoverForm(doc,src,q);if(!f)continue;
                var res=fetchSearch(f.url,f.body),items=parseBooks(res,f.url).filter(function(b){return matchesBook(b,q);});
                if(items.length){var next=nextPage(res,f.url);return Response.success(items,token('native',next?[next]:[]));}
            }catch(e){}
        }
        return catalogSearch(q,browsePages(),cached);
    }catch(e){return searchError(e);}
}
