load('config.js');
function execute(input) {
    try {
        var id=requireBook(input),url=bookUrl(id),zero=chapterUrl(id,'0000');
        var tried={},errors=[],candidates=[url],best=[];
        for(var i=0;i<candidates.length&&i<4;i++){
            var current=candidates[i];if(tried[current])continue;tried[current]=true;
            try{
                var doc=getDoc(current),explicit=chapterTocLinks(doc,current,id),chapters=parseChapters(doc,current,id);
                if(chapters.length>best.length)best=chapters;
                // Prefer the actual TOC over resume-reading links on the detail page.
                if(i>0&&chapters.length)return Response.success(chapters);
                for(var j=0;j<explicit.length;j++)if(!tried[explicit[j]]&&candidates.indexOf(explicit[j])<0)candidates.push(explicit[j]);
                if(i===0&&!tried[zero]&&candidates.indexOf(zero)<0)candidates.push(zero);
            }catch(e){
                errors.push(current+': '+str(e.message||e));
                if(i===0&&!tried[zero]&&candidates.indexOf(zero)<0)candidates.push(zero);
            }
        }
        if(best.length)return Response.success(best);
        throw new Error('Không lấy được mục lục: '+(errors.join(' | ')||'không tìm thấy chương thật'));
    }catch(e){return errorResponse(e);}
}
