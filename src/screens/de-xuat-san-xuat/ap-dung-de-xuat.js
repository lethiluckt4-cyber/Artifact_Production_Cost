//# Áp dụng / hoàn tác đề xuất, Đề xuất lại từ đầu
// Chạy đủ 2 bước đề xuất: ① bù thành phẩm âm → tính lại → ② tăng mẻ để đưa NVL chính tồn lâu ra sản xuất.
// Phải tính lại ở giữa: tháng không có lệnh kế hoạch thì trước bước ① chưa có số xuất dùng, chưa biết NVL nào tồn lâu.
function runProposal(recalc, say){ const out={tang:0,giam:0,bu:0,ton:0,nNew:0,nCut:0}; let last=null;
  ['am','ton'].forEach(st=>{ const d=buildProposal(P(), st); if (last) d.lastDay=last; else last=d.lastDay; const tang=sum(d.chotRows.filter(x=>x.dc>0),x=>x.dc), giam=-sum(d.chotRows.filter(x=>x.dc<0),x=>x.dc); if (!(tang>0||giam>0)) return;
    if (say) say(st==='am' ? 'Bước 2/3: bù thành phẩm âm vào Lệnh sản xuất thực tế và tính lại…' : 'Bước 2/3: tăng mẻ để dùng NVL chính tồn lâu và tính lại…');
    const r=applyProposalCore(d, nextPlanDate()); out.tang+=tang; out.giam+=giam; out[st==='am'?'bu':'ton']+=tang; out.nNew+=r.nNew; out.nCut+=r.nCut; dataVer++; recalc(); });
  return out; }
function applyProposalCore(d, ngay){ let nNew=0, nCut=0; const ctx={bal:{}, used:{}};
      d.chotRows.forEach(c=>{ if (!c.dc) return; const ln=bomInfo(c.tp).lanNgay||c.dc;
        if (c.dc>0) { const upto=d.monthDays.filter(x=>x<=d.lastDay && isWorkDay(x)); const days=upto.length?upto:d.monthDays.filter(isWorkDay); if (!days.length) return;
          const put=(ds, me)=>{ const ex=ordersOn(ds,c.tp); if (ex.length) { ex[0].dieuChinhMe=round(num(ex[0].dieuChinhMe)+me,6); ex[0].dcPM=round(num(ex[0].dcPM)+me,6); } else state.orders.push({_id:uid(), maLenh:genMaLenh(ds), ngayXuatNVL:ds, ngaySX:ds, maTP:c.tp, loaiDM:'DM', soMeKH:0, dieuChinhMe:me, dcPM:me, ghiChu:'Đề xuất SX'}); nNew++; };
          planDays(d, c, days, ctx).forEach((me,i)=>{ if (me>0) put(days[i], me); }); }
        else { let left=-c.dc; const os=state.orders.filter(o=>o.maTP===c.tp && selHas(o.ngaySX) && o.ngaySX<=d.lastDay).sort((a,b)=>b.ngaySX.localeCompare(a.ngaySX)); os.forEach(o=>{ if(left<=0) return; const cur=num(o.soMeKH)+num(o.dieuChinhMe); const cut=Math.min(cur,left); if(cut>0){ o.dieuChinhMe=round(num(o.dieuChinhMe)-cut,6); o.dcPM=round(num(o.dcPM)-cut,6); left-=cut; nCut++; } }); } });
       return {nNew,nCut}; }
// Xếp mẻ tăng vào các ngày làm việc: chia đều; sản xuất sớm hơn khi bán hàng cần (TP không âm theo ngày); dời ngày khi NVL chính chưa về đủ; không vượt số lần/ngày
function pdBal(d, ma, ctx){ if (ctx.bal[ma]) return ctx.bal[ma]; const p=d.p; const out={}; if (!p || !p.ky || p.ky.length!==7) return ctx.bal[ma]=null;
  const x=(p.nxt||[]).find(n=>n.ma===ma); let run=x?num(x.openSL):0; const evs=cdEvents(p, ma);
  (p.orders||[]).filter(o=>o.maTP===ma).forEach(o=>evs.push({d:o.ngaySX, q:num(o.slTH)}));
  const byDay={}; evs.sort((a,b)=>a.d.localeCompare(b.d)); evs.forEach(e=>{ byDay[e.d]=(byDay[e.d]||0)+e.q; });
  for (let ds=p.ky+'-01'; ds<=kyEnd(p.ky); ds=addDaysISO(ds,1)) { run=round(run+(byDay[ds]||0),6); out[ds]=run; } return ctx.bal[ma]=out; }
function planDays(d, c, days, ctx){ const N=days.length, total=c.dc, pl=new Array(N).fill(0); const tp=c.tp; const slTP=bomInfo(tp).slTP||0;
  const room=days.map(ds=>{ const ln=bomInfo(tp,'DM',ds).lanNgay; if (!ln) return Infinity; const cur=sum(ordersOn(ds,tp),o=>num(o.soMeKH)+num(o.dieuChinhMe)); return Math.max(0, ln-cur); });
  // mẻ cần có lũy kế đến từng ngày để TP không âm (sản xuất trước, kể cả khi năng lực ngày sau không đủ)
  const req=new Array(N).fill(0); const tb=pdBal(d, tp, ctx);
  if (tb && slTP>0) { const all=Object.keys(tb).sort(); days.forEach((ds,i)=>{ const nx=i<N-1?days[i+1]:'9999'; let mn=Infinity; all.forEach(x=>{ if (x>=ds && x<nx) mn=Math.min(mn, tb[x]); }); if (i===0) all.forEach(x=>{ if (x<ds) mn=Math.min(mn, tb[x]); }); req[i]= mn<0 ? Math.ceil(-mn/slTP-1e-9) : 0; });
    for (let i=0;i<N;i++) if (i>0) req[i]=Math.max(req[i], req[i-1]); for (let i=N-2;i>=0;i--) req[i]=Math.max(req[i], req[i+1]-(room[i+1]===Infinity?Infinity:room[i+1])); }
  const target=days.map((_,i)=>Math.min(total, Math.max(Math.round(total*(i+1)/N), req[i]))); target[N-1]=total;
  // NVL chính (tỷ trọng > ngưỡng bỏ qua): tồn còn dùng được từ ngày đó đến cuối tháng
  const keys=bomFor(tp,'DM').filter(b=>num(b.slNVL)>0 && ((d.share&&d.share[tp]&&d.share[tp][b.maNVL])||0)>d.prm.boQua && pdBal(d,b.maNVL,ctx));
  const usedCum=(ma,ds)=>{ const u=ctx.used[ma]||{}; let s=0; Object.keys(u).forEach(k=>{ if (k<=ds) s+=u[k]; }); return s; };
  const avail=(ma,ds)=>{ const b=ctx.bal[ma]; let mn=Infinity; Object.keys(b).forEach(k=>{ if (k>=ds) mn=Math.min(mn, b[k]-usedCum(ma,k)); }); return Math.max(0,mn); };
  const nvlLim=(ds)=>{ let lim=Infinity; keys.forEach(b=>{ lim=Math.min(lim, avail(b.maNVL,ds)/num(b.slNVL)); }); return lim; };
  const take=(ds,me)=>bomFor(tp,'DM',ds).forEach(b=>{ const u=ctx.used[b.maNVL]=ctx.used[b.maNVL]||{}; u[ds]=(u[ds]||0)+me*num(b.slNVL); });
  let left=total;
  const pass=(useNvl)=>{ let run=0; for (let i=0;i<N && left>1e-9;i++){ run+=pl[i]; let want=Math.min(left, target[i]-run); if (want<=1e-9) continue; let me=Math.min(want, room[i]-pl[i]); if (useNvl && keys.length){ const l=nvlLim(days[i]); if (l<me) me = l>=1 ? Math.floor(l+1e-9) : 0; } if (me>1e-9){ me=round(me,6); pl[i]+=me; run+=me; left=round(left-me,6); take(days[i],me); } } };
  pass(true); if (left>1e-9) pass(false);
  if (left>1e-9) for (let i=N-1;i>=0 && left>1e-9;i--){ const me=Math.min(left, room[i]-pl[i]); if (me>1e-9){ pl[i]+=me; left=round(left-me,6); take(days[i],me); } }
  if (left>1e-9){ pl[N-1]+=left; take(days[N-1],left); }
  return pl; }
function applyAdjCore(d){ d.rows.forEach(r=>state.adjustments.push({_id:uid(), ngaySX:(state.orders.find(o=>o.maLenh===r.maLenh)||{}).ngaySX||'', maTP:r.maTP||(state.orders.find(o=>o.maLenh===r.maLenh)||{}).maTP||'', maLenh:r.maLenh, maVT:r.maVT, dieuChinh:r.deXuat, lyDo:'Đề xuất PM – xử lý tồn âm'})); return d.rows.length; }
function undoProposal(){
  const inKy = o => selHas(o.ngayXuatNVL);
  const ords = state.orders.filter(inKy); const adjusted = ords.filter(o=>num(o.dieuChinhMe)); const created = ords.filter(o=>!num(o.soMeKH));
  const codes = new Set(ords.map(o=>o.maLenh)); const adj = state.adjustments.filter(a=>codes.has(a.maLenh));
  if (!adjusted.length && !created.length && !adj.length) return toast('Kỳ này chưa có điều chỉnh nào để hoàn tác');
  confirmBox(`Đưa kỳ ${fmtKy(selKy)} về trạng thái <b>lệnh kế hoạch gốc</b>?<br><span class="small mut">• Xóa toàn bộ Điều chỉnh mẻ trên ${adjusted.length} lệnh (kể cả phần sửa tay)<br>• Xóa ${created.length} lệnh không có mẻ kế hoạch (tạo từ đề xuất hoặc thêm tay ở Lệnh SX thực tế)<br>• Xóa ${adj.length} dòng Cân đối NVL của kỳ (kể cả nhập tay)<br>Sau đó chạy lại Đề xuất SX → Cập nhật lệnh → Đề xuất điều chỉnh NVL trên dữ liệu mới.</span>`, ()=>{
    undoCore(); changed(); render(); toast('Đã hoàn tác – kỳ trở về lệnh kế hoạch gốc');
  });
}
// fromK (YYYY-MM): xóa từ tháng đó đến hết tháng 12 cùng năm tài chính (các tháng chưa khóa); không truyền: chỉ kỳ đang xem
function undoCore(fromK){ const toK = fromK ? fromK.slice(0,4)+'-12' : ''; const inFY = k => k>=fromK && k<=toK && !isLocked(k); const inKy = fromK ? (o => inFY(kyOf(o.ngayXuatNVL||''))) : (o => selHas(o.ngayXuatNVL)); const ords = state.orders.filter(inKy); const codes = new Set(ords.map(o=>o.maLenh)); const created = new Set(ords.filter(o=>!num(o.soMeKH)).map(o=>o._id)); ords.forEach(o=>{ o.dieuChinhMe=0; o.dcPM=0; }); state.orders = state.orders.filter(o=>!created.has(o._id)); const om=new Set(state.orders.map(o=>o.maLenh)); const nA=state.adjustments.length; state.adjustments = state.adjustments.filter(a=>!codes.has(a.maLenh) && !(fromK && !om.has(a.maLenh) && inFY(kyOf(a.ngaySX||'')))); return {ords:ords.length, created:created.size, adj:nA-state.adjustments.length}; }
function proposalDirty(){ const inKy = o => selHas(o.ngayXuatNVL); const ords=state.orders.filter(inKy); return ords.some(o=>num(o.dieuChinhMe)||!num(o.soMeKH)); }
function nextPlanDate(){ const ds=[...state.orders.map(o=>o.ngaySX), ...state.plan.map(r=>r.ngaySX)].filter(Boolean).sort(); const last = ds.length?ds[ds.length-1]:new Date().toISOString().slice(0,10); const d=new Date(last+'T00:00:00'); d.setDate(d.getDate()+1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }

