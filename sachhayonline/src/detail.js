load('config.js');
function execute(input){try{var u=bookUrl(input);return Response.success(parseDetail(docOf(u),u));}catch(e){return err(e);}}
