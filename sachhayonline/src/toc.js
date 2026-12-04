load('config.js');
function execute(input){
    try{
        var u=bookUrl(input),doc=docOf(u),chapters=parseToc(doc,u),start=readerLink(doc,u);
        // Some layouts expose a partial list on the detail page and a full selector on the reader.
        if(start){
            try{
                var reader=docOf(start),more=parseToc(reader,start),owner=chapterBook(start);
                // For /doc-online/ pages only merge when the reader links back to this book.
                var verified=owner===u;
                if(!verified)reader.select('a[href]').forEach(function(a){if(canonical(absolute(a.attr('href'),start))===u)verified=true;});
                if(verified&&more.length>chapters.length){
                    var set={},merged=[];
                    more.concat(chapters).forEach(function(c){var k=canonical(c.url);if(!set[k]){set[k]=true;merged.push(c);}});
                    chapters=sortToc(merged);
                }
            }catch(e){if(!chapters.length)throw e;}
        }
        if(!chapters.length)throw new Error('Không tìm thấy liên kết chương HTML trên trang nguồn: '+u);
        return Response.success(chapters);
    }catch(e){return err(e);}
}
