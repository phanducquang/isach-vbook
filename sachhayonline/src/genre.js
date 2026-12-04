load('config.js');
function execute(){try{return Response.success(categoryItems(docOf(BASE+'/'),BASE+'/'));}catch(e){return err(e);}}
