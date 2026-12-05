load('config.js');
function execute(input,page){
    try{
        var base=absolute(input||BASE+'/'),url=absolute(page||base);
        if(!url||!base||(!isCategory(url)&&pathOf(url)!=='/')||withoutPage(base)!==withoutPage(url))throw new Error('URL danh sách/phân trang không hợp lệ');
        var doc=docOf(url),items=parseBooks(doc,url);
        return Response.success(items,items.length?nextPage(doc,url):'');
    }catch(e){return err(e);}
}
