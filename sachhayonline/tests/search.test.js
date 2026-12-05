function runSearchTests(config,search,kind){
 var count=0;
 function eq(a,b,label){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+': '+JSON.stringify(a)+' != '+JSON.stringify(b));count++;}
 function coll(a){return {size:function(){return a.length;},first:function(){return a[0];},forEach:function(f){a.forEach(f);}};}
 function node(t,attrs,sels){return {text:function(){return t;},attr:function(k){return (attrs||{})[k]||'';},select:function(s){return coll((sels||{})[s]||("a[href],h1,h2,h3,h4,h5,h6,strong,b,li"===s?(sels||{})['a[href]']:[])||[]);}};}
 var is=kind==='isach',root=is?'https://isach.info/mobile/':'https://www.sachhayonline.com/',book=root+(is?'story.php?story=lam_di__vu_trong_phung':'tua-sach/lam-di'),other=root+(is?'story.php?story=so_do__vu_trong_phung':'tua-sach/so-do');
 var listing={};listing[is?'a[href*=story.php]':'a[href]']=[node('Làm Đĩ',{href:book}),node('Số Đỏ',{href:other})];
 var doc=node('',{},listing),empty=node('',{},{}),calls=[];
 var Response={success:function(data,data2){return {code:0,data:data,data2:data2};},error:function(data){return {code:1,data:data};}};
 function invoke(fetch,q,p){return new Function('Response','fetch',config+'\n'+search.replace(/load\('config\.js'\);/,'')+'\nreturn execute;')(Response,fetch)(q,p);}
 function ok(d){return {ok:true,html:function(){return d;}};}
 var r=invoke(function(){return ok(doc);},'lam di','');eq(r.code,0,'fallback');eq(r.data.length,1,'matched only');eq(r.data[0].link,book,'real link');
 r=invoke(function(){return ok(doc);},'','');eq(r.data.length,2,'empty query lists books');
 r=invoke(function(){return ok(doc);},'khong co sach nay','');eq(r.code,0,'no match');eq(r.data.length,0,'no fake match');
 eq(invoke(function(){return {ok:false,status:503};},'lam di','').code,1,'HTTP error');
 eq(invoke(function(){return ok(empty);},'lam di','').code,1,'invalid listing');
 eq(invoke(function(){throw Error('unexpected request');},'lam di',JSON.stringify({mode:'catalog',queue:['https://example.org/']})).code,1,'foreign token');
 var field=node('',{name:'q'}),formSels={};
 formSels['input[type=search][name],input[name=q],input[name=keyword],input[name=search],input[name=s],input[name=search_text],input[name=search_string],input[name=search_key],input[name=search_keyword],input[name=txtSearch]']=[field];
 for(var i=0;i<2;i++){
  var method=i?'POST':'GET';calls=[];
  var form=node('',{method:method,action:root+(is?'search.php':'search')},formSels);
  r=invoke(function(u,o){calls.push([u,o]);return ok(calls.length===1?node('',{}, {form:[form]}):doc);},'Làm Đĩ','');
  eq(r.code,0,method);eq(r.data.length,1,method+' results');
  if(i)eq(calls[1][1].body,'q=L%C3%A0m%20%C4%90%C4%A9','post body');else eq(calls[1][0],root+(is?'search.php':'search')+'?q=L%C3%A0m%20%C4%90%C4%A9','get query');
 }
 return 'PASS: '+count+' '+kind+' search assertions';
}

if(typeof module!=='undefined'&&require.main===module){var fs=require('node:fs'),path=require('node:path'),src=path.join(__dirname,'../src');console.log(runSearchTests(fs.readFileSync(path.join(src,'config.js'),'utf8'),fs.readFileSync(path.join(src,'search.js'),'utf8'),'sachhayonline'));}
