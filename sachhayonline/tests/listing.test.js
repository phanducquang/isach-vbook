function runListingTests(config,list,home){
    var count=0;
    function eq(a,b,label){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+': '+JSON.stringify(a)+' != '+JSON.stringify(b));count++;}
    function coll(a){return {size:function(){return a.length;},first:function(){return a[0];},forEach:function(f){a.forEach(f);}};}
    function el(t,attrs,sels){return {text:function(){return t||'';},attr:function(k){return (attrs||{})[k]||'';},select:function(s){return coll((sels||{})[s]||[]);},remove:function(){}};}
    var B='https://www.sachhayonline.com',cat=B+'/danh-muc/van-hoc-viet-nam',cat2=cat+'?page=2';
    function book(slug,t){return el(t,{href:'/tua-sach/'+slug});}
    var ai=book('ai-tinh-mieu','Ái tình miếu'),ban=book('ban-khoan','Băn khoăn'),co=book('co-hoc-tinh-hoa','Cổ học tinh hoa'),tat=book('tat-den','Tắt đèn Ngô Tất Tố');
    var author=el('Hồ Biểu Chánh',{href:'/tac-gia/ho-bieu-chanh'});
    var row=el('Ái tình miếu – xuất bản năm 1941 của Hồ Biểu Chánh',{}, {'a[href]':[ai,author]});
    var page2=el('2',{href:'?page=2'}),page3=el('3',{href:'?page=3'});
    var fhead=el('Tác phẩm nổi bật'),fhead2=el('Đọc sách hay Online');
    var selector='a[href],h1,h2,h3,h4,h5,h6,strong,b,li',removed=0;
    function document(nodes){var sels={};sels[selector]=nodes;sels['footer,[role=contentinfo],#footer,.footer,#site-footer,.site-footer,#footer-wrapper,.footer-wrapper,header,#header,.site-header,#site-header,.navbar,.main-menu,#main-menu,aside,.sidebar,#sidebar']=[{remove:function(){removed++;}}];return el('',{},sels);}
    var api=new Function(config+'\nreturn {parseBooks,nextPage};')();
    var d=document([book('viet-nam-su-luoc','Việt Nam sử lược'),el('Văn học Việt Nam'),row,ai,ban,co,page2,fhead,tat,fhead2,co,page3]);
    var out=api.parseBooks(d,cat);
    eq(out.map(function(x){return x.name;}),['Ái tình miếu','Băn khoăn','Cổ học tinh hoa'],'main order, no footer or menu');
    eq(out[0].description,'Hồ Biểu Chánh · Xuất bản 1941','author/year from row');
    eq(out[0].link,B+'/tua-sach/ai-tinh-mieu','canonical detail');
    eq(out[2].name,'Cổ học tinh hoa','same book allowed when in main');
    eq(api.nextPage(d,cat),cat2,'actual next page');
    eq(removed,2,'semantic chrome removed');
    var footerOnly=document([el('Văn học Việt Nam'),fhead,tat,fhead2,co,page2]);
    eq(api.parseBooks(footerOnly,cat).length,0,'footer-only yields no books');
    eq(api.nextPage(footerOnly,cat),'','no footer pagination');
    var homepage=document([book('viet-nam-su-luoc','Việt Nam sử lược'),el('Thư Viện Ebook Miễn Phí'),row,ai,ban,fhead,tat]);
    eq(api.parseBooks(homepage,B+'/').map(function(b){return b.name;}),['Ái tình miếu','Băn khoăn'],'homepage heading scope');
    var Response={success:function(data,data2){return {code:0,data:data,data2:data2};},error:function(data){return {code:1,data:data};}};
    function invoke(src,fetch,args){return new Function('Response','fetch',config+'\n'+src.replace(/load\('config\.js'\);/,'')+'\nreturn execute;')(Response,fetch).apply(null,args);}
    var r=invoke(list,function(){return {ok:true,html:function(){return d;}};},[cat,'']);
    eq(r.data.length,3,'list entry');eq(r.data2,cat2,'list next');
    r=invoke(list,function(){throw Error('must not fetch');},[cat,B+'/danh-muc/other?page=2']);eq(r.code,1,'no category switch');
    r=invoke(list,function(){return {ok:true,html:function(){return footerOnly;}};},[cat,'']);eq(r.data.length,0,'empty main');eq(r.data2,'','stop at empty main');
    r=invoke(home,function(){throw Error('must not fetch');},[]);eq(r.data[1].input,cat,'correct category tab');eq(r.data[2].input,cat+'-sach','distinct catalog tab');
    var d2=document([el('Văn học Việt Nam'),book('so-do','Số đỏ'),fhead,tat]);r=invoke(list,function(){return {ok:true,html:function(){return d2;}};},[cat,cat2]);eq(r.data[0].name,'Số đỏ','next page data');eq(r.data2,'','last page');
    return 'PASS: '+count+' listing scope assertions';
}

if(typeof module!=='undefined'&&require.main===module){var fs=require('node:fs'),path=require('node:path'),src=path.join(__dirname,'../src');console.log(runListingTests(fs.readFileSync(path.join(src,'config.js'),'utf8'),fs.readFileSync(path.join(src,'list.js'),'utf8'),fs.readFileSync(path.join(src,'home.js'),'utf8')));}
