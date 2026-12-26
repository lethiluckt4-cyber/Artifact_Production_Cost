//# Xuất Excel: saveWb, exportDomTable (xuất đúng bảng đang hiện), exportSheet
// ---- Xuất file ----
let downloadsCap = null;
async function saveFile(name, blob){
  try { if (window.claude && typeof claude.use==='function') { if (downloadsCap===null) downloadsCap = (await claude.use('downloads')) || false; if (downloadsCap) { await downloadsCap.save({filename:name, data:blob}); toast('Đã lưu '+name); return; } } } catch(e){ if (e && e.code==='declined') return; console.warn(e); }
  try { const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},2000); } catch(e){ toast('Trình duyệt không cho phép tải file ở đây. Hãy mở phần mềm trong tab riêng.'); }
}
// Kiểu chung cho MỌI file xuất: cỡ chữ 10,5 · dòng cao 20 · kẻ khung vùng dữ liệu · tiêu đề đậm, canh giữa · dòng/cột tổng tô đậm · dòng đậm – dòng nhạt xen kẽ
const XL_FONT = {name:'Aptos Narrow', size:10.5}; const XL_FONT_B = {...XL_FONT, bold:true}; const XL_ROW = 20;
const XL_LINE = {style:'thin', color:{argb:'FFBFBFBF'}}; const XL_BORDER = {top:XL_LINE, left:XL_LINE, bottom:XL_LINE, right:XL_LINE};
const xlFill = c => ({type:'pattern', pattern:'solid', fgColor:{argb:c}}); const XL_HEAD=xlFill('FFFFF2CC'), XL_BAND=xlFill('FFE6EDF7'), XL_TOT=xlFill('FFBDD0EB');
const XL_TOTTXT = /^(tổng|cộng|tồn đầu kỳ)(\s|$|:)/i, XL_TOTCOL = /^(tổng|cộng|cả năm)(\s|$)/i;
// ws['!hdr'] = số dòng tiêu đề (mặc định 1) · ws['!tot'] = Set chỉ số dòng tổng (0 = dòng đầu) · ws['!plain'] = trang chữ, không kẻ bảng
// ExcelJS ghi ngày theo giờ UTC: phải đưa về 0 giờ UTC của đúng ngày đó, nếu không ở Việt Nam (UTC+7) ngày trong file lùi 1 ngày
const xlDay = (y,m,d) => new Date(Date.UTC(y,m-1,d)); const xlDayS = s => { const [y,m,d]=s.split('-').map(Number); return xlDay(y,m,d||1); };
const xlDayD = v => { const x=new Date(v.getTime()+6*3600e3); return xlDay(x.getFullYear(), x.getMonth()+1, x.getDate()); };
async function saveWb(wb, name){
  const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (typeof ExcelJS==='undefined') { const out = XLSX.write(wb, {bookType:'xlsx', type:'array'}); return saveFile(name, new Blob([out], {type:mime})); }
  try {
    const ewb = new ExcelJS.Workbook();
    wb.SheetNames.forEach(sn=>{
      const ws = wb.Sheets[sn]; const aoa = XLSX.utils.sheet_to_json(ws, {header:1, raw:true, defval:null, blankrows:true});
      const es = ewb.addWorksheet(sn); const plain=!!ws['!plain']; const hdrRow = plain ? 0 : (ws['!hdr']||1); const head=(hdrRow&&aoa[hdrRow-1])||[]; const widths=[];
      let nc=head.length; while (nc>0 && (head[nc-1]==null||head[nc-1]==='')) nc--;
      const pct=head.map(h=>typeof h==='string' && /^(Tỷ (trọng|lệ)|Thuế suất)/.test(h)); const totC=head.map(h=>typeof h==='string' && XL_TOTCOL.test(h.trim()));
      aoa.forEach((row,ri)=>{ const er = es.getRow(ri+1); const isH=ri+1===hdrRow, isTop=ri+1<hdrRow, isD=!plain && ri+1>hdrRow; const first=row.find(v=>v!=null&&v!==''); if (isD && first==null) return;
        const note=isD && typeof first==='string' && first===(typeof SAMPLE_NOTE!=='undefined'?SAMPLE_NOTE:null); const isT=isD && !note && ((ws['!tot']&&ws['!tot'].has(ri)) || (typeof first==='string' && XL_TOTTXT.test(first.trim()))); const grid=isH||(isD&&!note);
        const n=grid ? Math.max(nc, isH?0:row.length) : row.length;
        for (let ci=0;ci<n;ci++) { const v=row[ci]; const c=er.getCell(ci+1); let w=0;
          if (v!=null && v!=='') {
            if (v instanceof Date) { c.value=xlDayD(v); c.numFmt='dd/mm/yyyy'; w=11; }
            else if (typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) { c.value=xlDayS(v); c.numFmt='dd/mm/yyyy'; w=11; }
            else if (typeof v==='string' && /^\d{4}-\d{2}$/.test(v)) { c.value=xlDayS(v); c.numFmt='mm/yyyy'; w=9; }
            else if (typeof v==='number') { c.value=v; const isP=isD && pct[ci] && Math.abs(v)<=(/^Thuế suất/.test(head[ci])?0.99:5); c.numFmt = isP ? (/^Thuế suất/.test(head[ci]) ? '0%' : '0.0%') : (Number.isInteger(v)||Math.abs(v)>=1e5) ? '#,##0' : '#,##0.####'; w=isP ? 8 : Math.round(v).toLocaleString('en-US').length + (Number.isInteger(v)?2:6); }
            else { c.value=v; w=Math.min(60, String(v).length+2); if (isH) w=Math.min(60, String(v).length*1.15+3); else if (isT) w*=1.1; }
          } else if (!grid) continue;
          c.font = (isH||isT||(isD&&totC[ci])||(isTop&&ri===0)) ? XL_FONT_B : XL_FONT;
          if (grid) { c.border=XL_BORDER; if (isH) { c.fill=XL_HEAD; c.alignment={horizontal:'center', vertical:'middle', wrapText:true}; } else { if (isT) c.fill=XL_TOT; else if ((ri-hdrRow)%2===1) c.fill=XL_BAND; c.alignment={vertical:'middle'}; } }
          else c.alignment={vertical:'middle'};
          if (grid) widths[ci]=Math.max(widths[ci]||0, w); }
        er.height=XL_ROW; });
      const cols = ws['!cols']||[]; const wd=[]; for (let i=0;i<Math.max(widths.length, plain?1:0);i++) { wd[i]=Math.max((cols[i]&&cols[i].wch)||8, Math.min(60, widths[i]||8)); es.getColumn(i+1).width = plain ? 110 : wd[i]; }
      if (hdrRow && aoa.length>=hdrRow) { const lines=Math.max(1, ...head.map((h,i)=>h==null?1:Math.ceil(String(h).length*1.15/Math.max(6,(wd[i]||8)-1)))); if (lines>1) es.getRow(hdrRow).height=XL_ROW+(lines-1)*14; es.views=[{state:'frozen', ySplit:hdrRow}]; }
    });
    const buf = await ewb.xlsx.writeBuffer(); saveFile(name, new Blob([buf], {type:mime}));
  } catch(e) { console.error(e); const out = XLSX.write(wb, {bookType:'xlsx', type:'array'}); saveFile(name, new Blob([out], {type:mime})); }
}
// Xuất Excel đúng như bảng đang hiện trên tab: các cột đang hiện (theo thiết lập cột), các dòng sau lọc (kể cả dòng chưa vẽ do phân trang), dòng Tổng
function exportDomTable(tbl, name, sheet){ if (typeof XLSX==='undefined') return toast('Thư viện Excel chưa tải được'); if (!tbl) return toast('Không có bảng để xuất');
  const hr=tbl.querySelector('thead tr:last-child')||tbl.querySelector('thead tr'); const ths=[...hr.children];
  const keep=ths.map((th,i)=>i).filter(i=>{ const th=ths[i]; if (th.classList.contains('ckth')||th.classList.contains('actth')) return false; if (getComputedStyle(th).display==='none') return false; return th.textContent.replace('▼','').trim()!==''; });
  const head=keep.map(i=>ths[i].textContent.replace('▼','').replace(/\s+/g,' ').trim());
  const trs=[...tbl.querySelectorAll('tbody tr')].filter(tr=>tr.classList.contains('tot') || tr.classList.contains('pgh') || tr.style.display!=='none');
  const txt=td=>{ if (!td) return ''; const i=td.querySelector('input,select'); if (i) return (i.value||'').trim(); return (td.textContent||'').replace(/\s*🔒/,'').replace(/\s+/g,' ').trim(); };
  const body=trs.map(tr=>keep.map(i=>txt(tr.children[i])));
  const textCol=keep.map((_,j)=>body.some(r=>/^0\d/.test(r[j]))); // số HĐ, mã có số 0 đầu: giữ dạng chữ
  const aoa=[head, ...body.map(r=>r.map((v,j)=>{ if (v===''||v==='–') return ''; if (textCol[j] || /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v) || /^\d{1,2}\/\d{4}$/.test(v)) return v; const n=cellNum(v); return n==null?v:(/%\)?$/.test(v)?n/100:n); }))];
  const totR=new Set(); trs.forEach((tr,i)=>{ if (/(^|\s)(tot|sub)(\s|$)/.test(tr.className)) totR.add(i+1); });
  const ws=XLSX.utils.aoa_to_sheet(aoa); ws['!tot']=totR; ws['!cols']=head.map((h,j)=>({wch:Math.max(10,Math.min(40,Math.max(h.length, ...body.slice(0,200).map(r=>String(r[j]).length))+2))}));
  const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, String(sheet).replace(/[\\/?*\[\]:]/g,'').slice(0,31)||'Sheet1'); saveWb(wb, name); }
// Bảng dài chỉ vẽ một phần dòng trên màn hình: vẽ đủ dòng, xuất, rồi trả màn hình về như cũ
let xlAll=false;
function exportAllRows(cut, go){ if (!cut) return go(); guardEdit(()=>{ showBusy('Đang xuất Excel…', 'Đang lấy đủ các dòng của bảng, vui lòng chờ.'); setTimeout(()=>{ try { xlAll=true; render(); go(); } catch(e) { console.error(e); toast('Không xuất được Excel'); } finally { xlAll=false; render(); hideBusy(); } }, 60); }); }
function exportSheet(name, sheet, json){ const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(json), sheet); saveWb(wb, name); }
