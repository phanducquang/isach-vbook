load('config.js');
function execute(){return Response.success([{title:'Trang chủ',input:BASE+'/',script:'list.js'},{title:'Văn học Việt Nam',input:BASE+'/danh-muc/van-hoc-viet-nam',script:'list.js'},{title:'Văn học Việt Nam Sách',input:BASE+'/danh-muc/van-hoc-viet-nam-sach',script:'list.js'},{title:'Khoa học - Kỹ thuật',input:BASE+'/danh-muc/khoa-hoc-ky-thuat',script:'list.js'}]);}
