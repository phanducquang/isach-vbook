function runDetailTests(config, entry) {
    function eq(actual, expected, label) {
        if (actual !== expected) throw new Error(label+': '+JSON.stringify(actual)+' !== '+JSON.stringify(expected));
    }
    function collection(items) { return {size:function(){return items.length;},first:function(){return items[0];},forEach:function(fn){items.forEach(fn);}}; }
    function element(t, attrs) { return {text:function(){return t;},attr:function(k){return (attrs||{})[k]||'';}}; }
    var id='trung_khuyen_nam_than__tu_thanh_du', root='https://isach.info/mobile/story.php?', url=root+'story='+id;
    var bookDoc={select:function(s){
        if(s==='body') return collection([element('Trung Khuyển Nam Thần Tác giả: Tử Thanh Du Thể loại: Tiểu Thuyết Số chương: 67 - chưa đầy đủ Phí download: 7 gạo Mục lục')]);
        if(s==='title') return collection([element('Trung Khuyển Nam Thần - Tử Thanh Du ~ Chương 0 # mobile')]);
        if(s==='a[href*=story.php]') return collection([element('Chương 1',{href:'story.php?chapter=0001&story='+id}),element('Tiểu Thuyết',{href:'story.php?category=tieu_thuyet&list=story'})]);
        if(s==='meta[property=og:image]') return collection([element('',{content:'/cover.jpg'})]);
        return collection([]);
    }};
    var deniedDoc={select:function(s){return collection(s==='title'?[element('Đăng nhập')]:[]);}};
    function invoke(fetch,input) {
        var Response={success:function(data){return {code:0,data:data};},error:function(message){return {code:1,message:message};}};
        return new Function('fetch','Response',config+'\n'+entry.replace(/load\('config\.js'\);/,'')+'\nreturn execute;')(fetch,Response)(input);
    }
    var calls=[];
    var res=invoke(function(u){calls.push(u);return {ok:true,html:function(){return bookDoc;}};},url);
    eq(res.code,0,'direct detail');
    eq(res.data.name,'Trung Khuyển Nam Thần','book name');
    eq(res.data.author,'Tử Thanh Du','author');
    eq(res.data.cover,'https://isach.info/cover.jpg','cover');
    eq(res.data.ongoing,true,'ongoing boolean');
    eq(res.data.genres.length,1,'genre');
    eq(calls.length,1,'no unnecessary retry');
    calls=[];
    res=invoke(function(u){calls.push(u);return {ok:true,html:function(){return u===url?deniedDoc:bookDoc;}};},url);
    eq(res.code,0,'alternate chapter=0000');
    eq(calls[1],root+'chapter=0000&story='+id,'fallback URL');
    res=invoke(function(){return {ok:false,status:403};},url);
    eq(res.code,1,'HTTP failure stays error');
    res=invoke(function(){return {ok:true,html:function(){return deniedDoc;}};},url);
    eq(res.code,1,'invalid HTML stays error');
    res=invoke(function(){throw new Error('must not fetch');},'https://evil.example/story.php?story='+id);
    eq(res.code,1,'foreign domain');
    return 'PASS: 12 detail regression assertions';
}

if (typeof module !== 'undefined' && require.main === module) {
    var fs=require('node:fs'), path=require('node:path');
    var src=path.join(__dirname,'../src');
    console.log(runDetailTests(fs.readFileSync(path.join(src,'config.js'),'utf8'),fs.readFileSync(path.join(src,'detail.js'),'utf8')));
}
