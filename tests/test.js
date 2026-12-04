const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const src = path.join(root,'src');
const manifest = JSON.parse(fs.readFileSync(path.join(root,'plugin.json'),'utf8'));
const code = fs.readFileSync(path.join(src,'config.js'),'utf8');
const response = { success:(data,data2)=>({code:0,data,data2}), error:message=>({code:1,message}) };
const ctx = vm.createContext({Response:response});
vm.runInContext(code,ctx);
function value(expression) { return vm.runInContext(expression,ctx); }
const base = 'https://isach.info/mobile/';
const id = 'ac_thu_tieu_tu__tuyet_nhan';
const url = base+'story.php?story='+id;
assert.equal(value(`normalizeUrl('http://www.isach.info/story.php?story=${id}')`),url);
assert.equal(value(`normalizeUrl('story.php?story=${id}', '${base}')`),url);
assert.equal(value(`normalizeUrl('https://evil.example/story.php?story=${id}')`),'');
assert.equal(value(`normalizeUrl('//isach.info.evil.example/story.php?story=${id}')`),'');
assert.equal(value(`chapterId('${base}story.php?chapter=0000&story=${id}')`),'0000');
assert.equal(value(`requireBook('${url}')`),id);
assert.equal(value(`setParam('${base}story.php?list=story&page=2', 'page', '3')`),base+'story.php?list=story&page=3');
assert.equal(value(`fold('Điện Ảnh Việt Nam')`),'dien anh viet nam');
const pattern = new RegExp(manifest.metadata.regexp);
assert(pattern.test(url));
assert(pattern.test('https://isach.info/story.php?chapter=0000&story='+id));
assert(!pattern.test('https://isach.info.evil.example/story.php?story='+id));
assert(!pattern.test('https://isach.info/mobile/story.php?list=story'));
// Mock bridge models only the selector calls exercised here, not a real HTML parser.
function collection(items) { return {size:()=>items.length, first:()=>items[0], forEach:fn=>items.forEach(fn)}; }
function anchor(href,name) { return {attr:k=>k==='href'?href:'',text:()=>name,select:()=>collection([])}; }
const list = [anchor('story.php?story='+id,'Sách thử nghiệm'),anchor('story.php?story='+id,'Trùng'),anchor('story.php?chapter=0001&story='+id,'Chương'),anchor('story.php?list=story','Danh mục')];
const pages = [anchor('story.php?category=kiem_hiep&list=story&order=story_id&page=2','2'),anchor('story.php?category=tieu_thuyet&list=story&page=2','2')];
const doc = {select:s=>collection(s.includes('page=')?pages:list)};
const catalog = base+'story.php?category=kiem_hiep&list=story';
assert.equal(ctx.parseBooks(doc,catalog).length,1);
assert.equal(ctx.parseBooks(doc,catalog)[0].link,url);
assert.equal(ctx.nextPage(doc,catalog),base+'story.php?category=kiem_hiep&list=story&order=story_id&page=2');
const chapterLinks = [anchor('story.php?chapter=0002&story='+id,'Hai'),anchor('story.php?chapter=0000&story='+id,'Mục Lục'),anchor('story.php?chapter=0001&story='+id,'Một'),anchor('story.php?chapter=0001&story='+id,'Trùng'),anchor('story.php?chapter=0003&story=other','Khác')];
const chapters = ctx.parseChapters({select:()=>collection(chapterLinks)},url,id);
assert.deepEqual(Array.from(chapters,c=>c.name),['Một','Hai']);
for(const file of fs.readdirSync(src).filter(f=>f.endsWith('.js'))) {
  let source = fs.readFileSync(path.join(src,file),'utf8');
  source = source.replace(/load\('config\.js'\);/,code);
  new vm.Script(source,{filename:file});
  if(file==='config.js') continue;
  const sandbox = vm.createContext({Response:response,fetch:()=>({ok:false,status:403})});
  vm.runInContext(source,sandbox);
  assert.equal(typeof sandbox.execute,'function',file);
  if (file==='home.js') assert.equal(sandbox.execute().data.length,4);
  else if (file==='genre.js') assert.equal(sandbox.execute().code,1);
  else if (file==='list.js') assert.equal(sandbox.execute(catalog,'').code,1);
  else if (file==='search.js') assert.equal(sandbox.execute('Sách','').code,1);
  else assert.equal(sandbox.execute(url).code,1);
}
for(const file of Object.values(manifest.script)) assert(fs.existsSync(path.join(src,file)));
console.log('PASS: manifest, 8 scripts, URL normalization, regex, mock list/TOC/pagination, error paths.');
