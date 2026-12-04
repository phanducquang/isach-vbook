function runTocTests(config,toc,chap){
    var count=0;function eq(a,b,msg){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(msg+': '+JSON.stringify(a)+' != '+JSON.stringify(b));count++;}
    function coll(a){return {size:function(){return a.length;},first:function(){return a[0];},forEach:function(f){a.forEach(f);}};}
    function node(t,attrs,sels,html){return {text:function(){return t;},attr:function(k){return (attrs||{})[k]||'';},select:function(s){return coll((sels||{})[s]||[]);},html:function(){return html||'';},remove:function(){}};}
    var B='https://www.sachhayonline.com',book=B+'/tua-sach/tat-den',a=book+'/chuong-xviii/843',b=book+'/chuong-xxi/847',c=book+'/chuong-xxii/848',modern=B+'/doc-online/chuong-1/180315';
    function link(u,t){return node(t,{href:u});}
    var detail=node('',{}, {'a[href]':[link(b,'Bắt đầu đọc'),link(b,'Chương XXI'),link(c,'Chương XXII'),link(a,'Chương XVIII'),link(b,'Chương XXI'),link(B+'/tua-sach/other/chuong-1/2','Chương 1')]});
    var api=new Function(config+'\nreturn {isChapter,chapterBook,chapterNumber,parseToc,chapterNameFromUrl};')();
    eq(api.isChapter(a),true,'legacy chapter');eq(api.isChapter(modern),true,'modern chapter');eq(api.isChapter(book),false,'detail is not chapter');eq(api.chapterBook(a),book,'owner');
    eq(api.chapterNumber('Chương XVIII'),18,'roman XVIII');eq(api.chapterNumber('Chương XXI'),21,'roman XXI');eq(api.chapterNameFromUrl(b),'Chương XXI','legacy title');
    eq(api.parseToc(detail,book).map(function(x){return x.url;}),[a,b,c],'sort and dedup');
    var selector=node('',{}, {'select option[value]':[node('Chương XVII',{value:book+'/chuong-xvii/842'}),node('Chương XVIII',{value:a}),node('Chương XXI',{value:b}),node('Chương XXII',{value:c}),node('Chọn chương',{value:'0'})]});
    var Response={success:function(data,data2){return {code:0,data:data,data2:data2};},error:function(data){return {code:1,data:data};}};
    function invoke(code,fetch,input){return new Function('Response','fetch',config+'\n'+code.replace(/load\('config\.js'\);/,'')+'\nreturn execute;')(Response,fetch)(input);}
    function ok(d){return {ok:true,html:function(){return d;}};}
    var r=invoke(toc,function(u){return ok(u===book?detail:selector);},book);eq(r.code,0,'toc success');eq(r.data.length,4,'selector additional chapter');eq(r.data[0].name,'Chương XVII','sorted expanded list');
    r=invoke(toc,function(u){return u===book?ok(detail):{ok:false,status:503};},book);eq(r.data.length,3,'keep detail when reader fails');
    var content=node('Nội dung mẫu được phép đọc.',{}, {},'<p>Nội dung mẫu được phép đọc.</p>');
    var chapter=node('',{}, {'h1':[node('Tắt đèn')],'#chapter-content':[content]});
    r=invoke(chap,function(){return ok(chapter);},a);eq(r.code,0,'legacy chapter read');eq(r.data2,'Chương XVIII','title from chapter URL');
    r=invoke(chap,function(){return ok(chapter);},modern);eq(r.code,0,'modern chapter read');
    var mixed=node('',{}, {'a[href]':[link(modern,'Mở đầu'),link(c,'Chương XXII'),link(a,'Chương XVIII')]});
    eq(api.parseToc(mixed,book).map(function(x){return x.name;}),['Mở đầu','Chương XXII','Chương XVIII'],'preserve mixed order');
    return 'PASS: '+count+' TOC URL regression assertions';
}

if(typeof module!=='undefined'&&require.main===module){var fs=require('node:fs'),path=require('node:path'),src=path.join(__dirname,'../src');console.log(runTocTests(fs.readFileSync(path.join(src,'config.js'),'utf8'),fs.readFileSync(path.join(src,'toc.js'),'utf8'),fs.readFileSync(path.join(src,'chap.js'),'utf8')));}
