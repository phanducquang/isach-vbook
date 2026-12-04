load('config.js');
function execute(input){try{var u=bookUrl(input),doc=docOf(u),chapters=parseToc(doc,u);if(!chapters.length)throw new Error('Không có danh sách chương HTML. Sách có thể chỉ hỗ trợ PDF.');return Response.success(chapters);}catch(e){return err(e);}}
