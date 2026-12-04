load('config.js');
function execute() {
    return Response.success([
        {title:'Danh mục truyện', input:CATALOG, script:'list.js'},
        {title:'Mới cập nhật', input:MOBILE+'most_reading_bia.php?sort=last_update_date', script:'list.js'},
        {title:'Đọc nhiều', input:MOBILE+'most_reading_bia.php?sort=page_view', script:'list.js'},
        {title:'Tải nhiều', input:MOBILE+'most_reading_bia.php?sort=download', script:'list.js'}
    ]);
}
