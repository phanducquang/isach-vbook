load('config.js');
function execute(input) {
    try { return Response.success(loadDetail(requireBook(input))); }
    catch(e) { return errorResponse(e); }
}
