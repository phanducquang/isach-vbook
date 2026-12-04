load('config.js');
function execute(input,page){try{var url=absolute(page||input||BASE+'/');if(!url||(!isCategory(url)&&pathOf(url)!=='/'))throw new Error('URL danh sách không hợp lệ');var doc=docOf(url);return Response.success(parseBooks(doc,url),nextPage(doc,url));}catch(e){return err(e);}}
