function runChapterTests(config,toc,chap) {
    function eq(a,b,label) {if(a!==b) throw new Error(label+': '+JSON.stringify(a)+' != '+JSON.stringify(b));}
    function collection(items){return {size:function(){return items.length;},first:function(){return items[0];},forEach:function(fn){items.forEach(fn);}};}
    function anchor(href,name){return {attr:function(k){return k==='href'?href:'';},text:function(){return name;}};}
    var base='https://isach.info/mobile/story.php?',id='example__author',book=base+'story='+id,zero=base+'chapter=0000&story='+id,one=base+'chapter=0001&story='+id+'&mode=read';
    var empty={select:function(){return collection([]);}};
    var links=[anchor(one,'Chương 1'),anchor(base+'chapter=0002&story='+id,'Chương 2'),anchor(zero,'Mục lục'),anchor(base+'chapter=0003&story='+id,'Chương tiếp theo'),anchor(one,'Trùng')];
    var tocDoc={select:function(s){return collection(s.indexOf('href*=chapter=')!==-1?links:[]);}};
    var Response={success:function(data,data2){return {code:0,data:data,data2:data2};},error:function(message){return {code:1,message:message};}};
    function execute(entry,fetch,input){return new Function('Response','fetch',config+'\n'+entry.replace(/load\('config\.js'\);/,'')+'\nreturn execute;')(Response,fetch)(input);}
    var calls=[];
    var regression=0;
    function check(a,b,label){eq(a,b,label);regression++;}
    var t=execute(toc,function(url){calls.push(url);return {ok:true,html:function(){return url===zero?tocDoc:empty;}};},book);
    eq(t.code,0,'toc fallback');
    eq(calls[1],zero,'fallback zero');
    eq(t.data.length,2,'dedup and navigation exclusion');
    eq(t.data[0].url,one,'preserve linked URL');
    eq(t.data[0].type,'chapter','chapter type');
    var removed=0;
    var content={text:function(){return 'Nội dung mẫu được phép đọc.';},html:function(){return '<p>Nội dung mẫu được phép đọc.</p>';},select:function(){return collection([]);}};
    var title={text:function(){return 'Chương 1';}};
    var article={select:function(s){
        if(s==='.ms_text')return collection([content]);
        if(s.indexOf('.ms_text script')===0)return collection([{remove:function(){removed++;}}]);
        if(s==='h1.chapter-title')return collection([title]);
        return collection([]);
    }};
    var fetched='';
    var c=execute(chap,function(url){fetched=url;return {ok:true,html:function(){return article;}};},t.data[0].url);
    eq(c.code,0,'chapter success');
    eq(c.data,'<div><p>Nội dung mẫu được phép đọc.</p></div>','html');
    eq(c.data2,'Chương 1','chapter title');
    eq(removed,1,'remove per element');
    eq(fetched,one,'exact URL fetched');
    eq(execute(chap,function(){return {ok:true,html:function(){return empty;}};},one).code,1,'missing content');
    eq(execute(chap,function(){return {ok:false,status:403};},one).code,1,'forbidden HTTP');
    var denied={select:function(s){return collection(s==='body'?[{text:function(){return 'Vui lòng đăng nhập để đọc chương này';}}]:[]);}};
    eq(execute(chap,function(){return {ok:true,html:function(){return denied;}};},one).code,1,'login wall');
    // Exact navigation label and chapter=0000 route reported by the user.
    var actualId='thep_da_toi_the_day__ostrovsky',actualBook=base+'story='+actualId,actualZero=base+'chapter=0000&story='+actualId;
    var first=base+'chapter=0001&story='+actualId;
    var actualDetail=[anchor(actualZero,'Click vào đây để đọc tiếp'),anchor(actualZero,'Mục Lục')];
    var actualToc=[anchor(actualZero,'Mục Lục'),anchor(actualZero,'Chương 0')];
    // Synthetic 18-chapter fixture based on the observed two-part TOC; not copied HTML.
    for(var j=1;j<=18;j++){
        var chapterId=('0000'+j).slice(-4);
        actualToc.push(anchor(base+'chapter='+chapterId+'&story='+actualId,'Phần '+(j<=9?'I':'II')+' - Chương '+((j-1)%9+1)));
    }
    function linksDoc(a){return {select:function(s){return collection(s.indexOf('href*=chapter=')!==-1?a:[]);}};}
    calls=[];
    var result=execute(toc,function(u){calls.push(u);return {ok:true,html:function(){return linksDoc(u===actualBook?actualDetail:actualToc);}};},actualBook);
    check(result.code,0,'reported book TOC');
    check(result.data.length,18,'18 actual chapter entries');
    check(result.data[0].url,first,'start from real first chapter');
    check(result.data[0].name,'Phần I - Chương 1','first title');
    check(result.data[17].name,'Phần II - Chương 9','last title');
    check(result.data.some(function(c){return c.url===actualZero;}),false,'no navigation URL');
    check(calls.length,2,'bounded requests');
    var stale=execute(chap,function(){return {ok:true,html:function(){return linksDoc(actualToc);}};},actualZero);
    check(stale.code,1,'stale TOC read fails clearly');
    check(stale.message.indexOf('trang mục lục')>=0,true,'clear stale TOC message');
    var helpers=new Function(config+'\nreturn {parseChapters,isNavigation};')();
    check(helpers.isNavigation('Click vào đây để đọc tiếp'),true,'resume label');
    check(helpers.isNavigation('Bìa Sách'),true,'cover label');
    check(helpers.isNavigation('Phần I - Chương 1'),false,'real chapter label');
    check(helpers.parseChapters(linksDoc([anchor(actualZero,'Lời mở đầu')]),actualBook,actualId).length,1,'valid zero chapter preserved if not TOC');
    return 'PASS: 13 existing + '+regression+' navigation regression assertions';
}

if (typeof module !== 'undefined' && require.main === module) {
 var fs=require('node:fs'),path=require('node:path'),src=path.join(__dirname,'../src');
 console.log(runChapterTests(fs.readFileSync(path.join(src,'config.js'),'utf8'),fs.readFileSync(path.join(src,'toc.js'),'utf8'),fs.readFileSync(path.join(src,'chap.js'),'utf8')));
}
