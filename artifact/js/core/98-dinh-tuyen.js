/* Mỗi màn hình một địa chỉ riêng (#ten-man-hinh) */
'use strict';
/* Mỗi màn hình có địa chỉ riêng dạng #ten-man-hinh: mở thẳng đúng màn hình, đánh dấu (bookmark) hoặc gửi link được.
   Bấm menu vẫn chuyển màn hình ngay, không tải lại trang. */
const ROUTES = {tongquan:'tong-quan', canhbao:'canh-bao', d_items:'danh-muc-hang', d_opening:'so-du-dau-ky', d_bom:'dinh-muc', d_subs:'nvl-thay-the',
  d_purchases:'mua-hang', d_sales:'ban-hang', d_returns:'hang-ban-tra-lai', d_gcp:'don-gia-gia-cong', d_hkdtt:'thanh-toan-hkd', hkddc:'bang-ke-mua-hkd', dcsan:'doi-chieu-hoa-don-san', d_issues:'xuat-dung-chung', d_costs:'chi-phi-622-627', sokhuon:'so-khuon',
  luong:'luong-xu-ly', kehoach:'de-xuat-san-xuat', soche:'so-che', d_orders:'lenh-san-xuat', d_adjustments:'can-doi-nvl', giathanh:'gia-thanh',
  nxt:'nhap-xuat-ton', banhang:'tong-hop-ban-hang', nam:'tong-hop-nam', xuatphieu:'file-ke-toan', thietlap:'thiet-lap', huongdan:'huong-dan'};
const ROUTE_VIEW = Object.fromEntries(Object.entries(ROUTES).map(([v,h])=>[h,v]));
const routeHash = () => { try { return decodeURIComponent(String(location.hash||'').slice(1)); } catch(e){ return ''; } };
function routeSync(){ const h=ROUTES[view]; if (!h || routeHash()===h) return; try { history.replaceState(null, '', '#'+h); } catch(e){ try { location.hash=h; } catch(_){} } }
// Khi mở trang: địa chỉ #… quyết định màn hình; nếu khác màn hình lần trước thì không khôi phục dòng đang sửa / vị trí cuộn của màn hình cũ
function routeBoot(saved){ const v=ROUTE_VIEW[routeHash()]; if (!v) return saved; if (!saved) return {view:v, t:Date.now()}; if (saved.view!==v) { saved=Object.assign({}, saved, {view:v, draft:null, y:0, tws:[], ds:{}}); } return saved; }
function routeStart(){ window.addEventListener('hashchange', ()=>{ const v=ROUTE_VIEW[routeHash()]; if (v && v!==view) guardEdit(()=>{ closeModal(); view=v; render(); }); }); }

