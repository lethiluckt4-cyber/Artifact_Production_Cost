// ---------- Cảnh báo chênh lệch giá mua / bán ----------
const PW = {mua:{}, ban:{}};
const pctSigned = d => d==null ? '' : Math.abs(d)<0.0005 ? '0%' : (d>0?'+':'')+fmtP(d);
const pwCls = (r,t) => { const o=(PW[t]||{})[r._id]; return o&&o.lvl==='R'?'pwR':o&&o.lvl==='Y'?'pwY':''; };
const GIANG0 = {muaV:0.10, muaD:0.30, banV:0.05, banD:0.20};
const giaNg = () => Object.assign({}, GIANG0, state.settings.giaNg||{});
const CSNG0 = {hi:1, lo:0.7}; const csNg = () => Object.assign({}, CSNG0, state.settings.csNg||{}); // ngưỡng % công suất (Đề xuất sản xuất)
const median = a => { if(!a.length) return 0; const b=a.slice().sort((x,y)=>x-y); const i=Math.floor(b.length/2); return b.length%2?b[i]:(b[i-1]+b[i])/2; };
const prevKy = k => { const [y,m]=k.split('-').map(Number); return m===1?`${y-1}-12`:`${y}-${String(m-1).padStart(2,'0')}`; };
function zeroHint(ratio){ return ratio>=8 ? ' – nghi gõ thừa số 0' : (ratio>0 && ratio<=0.125 ? ' – nghi gõ thiếu số 0' : ''); }
function priceLvl(d, v, dd){ const a=Math.abs(d); return a>=dd ? 'R' : (a>=v ? 'Y' : ''); }
function diffMsg(d, label, base, ratio){ return `${d>0?'Cao':'Thấp'} hơn ${fmtP(Math.abs(d))} so với ${label} ${fmtN(base)}${zeroHint(ratio)}`; }
// Mua: giá so sánh = giá mua bình quân gia quyền CẢ NĂM của mã (tổng thành tiền ÷ tổng số lượng các dòng mua có ngày hóa đơn trong năm đó)
// – chia năm theo Ngày hóa đơn (phiếu chuyển ngày nhập kho vẫn tính theo hóa đơn); bỏ dòng thành tiền 0 (hàng tặng) và số lượng ≤ 0 (trả lại NCC)
const yearOf = d => d ? String(d).slice(0,4) : '';
function purchaseChecks(){ const ng=giaNg(); const by={}; const up=r=>num(r.donGia)||(num(r.sl)?num(r.tt)/num(r.sl):0); const nam=r=>yearOf(r.ngayMua||r.ngayNhap);
  state.purchases.forEach(r=>{ if(!r.ma||!nam(r)||!(num(r.sl)>0)||!(num(r.tt)>0)) return; const a=(by[r.ma]=by[r.ma]||{}); const x=(a[nam(r)]=a[nam(r)]||{sl:0,tt:0}); x.sl+=num(r.sl); x.tt+=num(r.tt); });
  const res={}; state.purchases.forEach(r=>{ if(!r.ma||!r.ngayNhap) return; const u=up(r); const o={base:0,label:'',d:null,lvl:'',msg:''};
    if (!u) { if (num(r.sl)) { o.lvl='R'; o.msg='Chưa có đơn giá / thành tiền'; o.short='Thiếu đơn giá'; } res[r._id]=o; return; }
    const x=(by[r.ma]||{})[nam(r)]; if (x && x.sl>0) { o.base=x.tt/x.sl; o.label=`giá mua BQ năm ${nam(r)}`; }
    if (o.base) { o.d=u/o.base-1; o.lvl=priceLvl(o.d, ng.muaV, ng.muaD); if (o.lvl) { o.msg=diffMsg(o.d, o.label, o.base, u/o.base); o.short=o.d>0?'Giá mua cao':'Giá mua thấp'; } }
    res[r._id]=o; }); return res; }
// Bán: giá so sánh = giá bán bình quân gia quyền CẢ NĂM của mã (tổng doanh số ÷ tổng số lượng, theo ngày hóa đơn; bỏ dòng doanh số 0 / số lượng ≤ 0); bán dưới giá vốn luôn là đỏ
function salesChecks(c){ const ng=giaNg(); c=c||calc(); const by={}; const up=r=>num(r.sl)?num(r.doanhSo)/num(r.sl):0;
  state.sales.forEach(r=>{ if(!r.ma||!r.ngay) return; const y=yearOf(r.ngay); const a=(by[r.ma]=by[r.ma]||{}); const x=(a[y]=a[y]||{sl:0,ds:0}); if (num(r.sl)>0 && num(r.doanhSo)>0) { x.sl+=num(r.sl); x.ds+=num(r.doanhSo); } });
  const getBase=(ma,k)=>{ const y=k.slice(0,4); const x=(by[ma]||{})[y]; return x && x.sl ? {v:x.ds/x.sl, label:`giá bán BQ năm ${y}`} : null; };
  const res={}; state.sales.forEach(r=>{ if(!r.ma||!r.ngay) return; const k=kyOf(r.ngay); const P=c.periods[k]; const gv=P?(P.giaVon[r.ma]||0):0; const u=up(r); const o={base:0,label:'',d:null,lvl:'',msg:'',gv}; const msgs=[], shorts=[], notes=[];
    if (num(r.sl) && !num(r.doanhSo)) { o.lvl='Y'; msgs.push('Doanh số = 0 – hàng tặng / khuyến mãi?'); shorts.push('Doanh số = 0'); notes.push('Hàng tặng / khuyến mãi?'); }
    const b=getBase(r.ma,k); if (u && b) { o.base=b.v; o.label=b.label; o.d=u/b.v-1; const l=priceLvl(o.d, ng.banV, ng.banD); if (l) { o.lvl=l; const dm=diffMsg(o.d, b.label, b.v, u/b.v); msgs.push(dm); shorts.push(o.d>0?'Giá bán cao':'Giá bán thấp'); notes.push(dm); } }
    if (u && gv && u<gv) { o.lvl='R'; const dvt=(itemMap()[r.ma]||{}).dvt||'đv'; msgs.push(`Bán dưới giá vốn ${fmtN(gv)} – lỗ ${fmtN(gv-u)}/${dvt}`); shorts.push('Bán dưới giá vốn'); notes.push(`Giá vốn ${fmtN(gv)} – lỗ ${fmtN(gv-u)}/${dvt}`); }
    o.msg=msgs.join(' · '); o.short=shorts.join(' · '); o.note=notes.join(' · '); res[r._id]=o; }); return res; }
