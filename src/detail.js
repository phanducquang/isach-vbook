load('config.js');
function execute(input) {
    try {
        var id = requireBook(input), url = bookUrl(id);
        return Response.success(parseDetail(getDoc(url),url,id));
    } catch(e) { return errorResponse(e); }
}
