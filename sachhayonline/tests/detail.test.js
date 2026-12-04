function runDetailRegression(config,entry){
    var checks=0;
    function eq(a,b,label){if(a!==b)throw new Error(label+': '+JSON.stringify(a)+' !== '+JSON.stringify(b));checks++;}
    function coll(items){return {size:function(){return items.length;},first:function(){return items[0];},forEach:function(fn){items.forEach(fn);}};}
    function el(t,attrs){return {text:function(){return t;},attr:function(k){return (attrs||{})[k]||'';},select:function(){return coll([]);}};}
    function doc(map){return {select:function(s){return coll(map[s]||[]);}};}
    var base='https://www.sachhayonline.com',url=base+'/tua-sach/lam-di';
    var Response={success:function(data){return {code:0,data:data};},error:function(data){return {code:1,data:data};}};
    function run(map){return new Function('Response','fetch',config+'\n'+entry.replace(/load\('config\.js'\);/,'')+'\nreturn execute;')(Response,function(){return {ok:true,html:function(){return doc(map);}};})(url);}
    var meta={ 'body':[el('Tác giả: Vũ Trọng Phụng Thể loại: Văn Học Việt Nam Sách Vui lòng chọn định dạng file')], 'a[href]':[el('Mở Đầu',{href:'/doc-online/mo-dau/100'})] };
    function fixture(extra){var m={};Object.keys(meta).forEach(function(k){m[k]=meta[k];});Object.keys(extra).forEach(function(k){m[k]=extra[k];});return m;}
    var r=run(fixture({'h1':[el('Làm Đĩ')]}));eq(r.code,0,'h1');eq(r.data.name,'Làm Đĩ','h1 name');eq(r.data.ongoing,false,'contract');
    r=run(fixture({'meta[property=og:title]':[el('',{content:'Làm Đĩ | SachHayOnline.com'})]}));eq(r.code,0,'og');eq(r.data.name,'Làm Đĩ','og name');
    r=run(fixture({'title':[el('Làm Đĩ | SachHayOnline.com')]}));eq(r.data.name,'Làm Đĩ','title fallback');
    r=run(fixture({'h1':[el('Thư viện sách online')],'title':[el('Làm Đĩ | SachHayOnline.com')]}));eq(r.data.name,'Làm Đĩ','generic heading');
    r=run(fixture({'img[alt], a[href]':[el('',{alt:'Làm Đĩ'})]}));eq(r.data.name,'Làm Đĩ','matching cover alt');
    r=run(fixture({'.breadcrumb li,.breadcrumb-item,[aria-current=page]':[el('Làm Đĩ')]}));eq(r.data.name,'Làm Đĩ','breadcrumb');
    r=run(fixture({}));eq(r.code,0,'verified book without title');eq(r.data.name,'Lam di','slug label fallback');
    r=run({'title':[el('SachHayOnline.com | Đọc Sách Online')]});eq(r.code,1,'generic page fails');
    r=run(fixture({'title':[el('Access denied')]}));eq(r.code,1,'access denied');
    r=run({'title':[el('Unrelated page')]});eq(r.code,1,'unrelated page fails');
    r=run({'title':[el('Làm Đĩ | SachHayOnline.com')]});eq(r.data.name,'Làm Đĩ','matching title without h1 or body');
    return 'PASS: '+checks+' detail regression assertions';
}

if(typeof module!=='undefined'&&require.main===module){var fs=require('node:fs'),path=require('node:path'),src=path.join(__dirname,'../src');console.log(runDetailRegression(fs.readFileSync(path.join(src,'config.js'),'utf8'),fs.readFileSync(path.join(src,'detail.js'),'utf8')));}
