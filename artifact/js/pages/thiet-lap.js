/* Màn hình Thiết lập & sao lưu, Danh mục hàng, Cân đối NVL */
'use strict';
// ---- Thiết lập ----
// ---- Quy tắc phân bổ 622 / 627 (tab trong Thiết lập & sao lưu) – chỉ là thiết lập, không hiện số tiền theo tháng ----
function vAlloc(m){ const sua = m.dataset.alEd==='1';
  const CC = (sua && vAlloc.nhap) ? vAlloc.nhap : costCols().map(c=>({...c, pb:{...(pbHopLe(c) ? c.pb : costPB0(c))}}));
  const used = k => Object.values(state.costs).some(c=>num(c[k])); const r2 = v => Math.round(num(v)*100)/100;
  const draw = () => { const v0=JSON.stringify(CC);
    const ro = !sua; const dis = ro ? 'disabled' : '';
    m.innerHTML = head(`Phân bổ 622 / 627`, ro ? `<button class="btn p" id="alSua">${IC.edit}Sửa</button>` : `<button class="btn" id="alC">Hủy</button><button class="btn p" id="alSave">${IC.save}Lưu</button>`) + `
    <div class="box"><h3>Khoản chi phí & % phân bổ cho các khâu nội bộ</h3>
    <div class="tw"><table data-xl="1" id="pbTbl"><thead><tr><th>Khoản chi phí</th><th>Nhóm</th>${KHAU_PB.map(([k,t])=>`<th class="n">${esc(t)} (%)</th>`).join('')}<th class="n">Tổng</th><th></th></tr></thead><tbody>${CC.map((c,i)=>{ const t=KHAU_PB.reduce((a,[k])=>a+num(c.pb[k]),0); return `<tr><td><input type="text" data-i="${i}" data-f="t" value="${esc(c.t)}" style="width:330px" ${dis}></td><td><select data-i="${i}" data-f="g" ${dis}><option value="622" ${c.g==='622'?'selected':''}>622 Nhân công</option><option value="627" ${c.g==='627'?'selected':''}>627 SX chung</option></select></td>${KHAU_PB.map(([k])=>`<td class="n"><input type="number" min="0" max="100" step="any" data-i="${i}" data-pb="${k}" value="${num(c.pb[k])?r2(c.pb[k]):''}" style="width:80px;text-align:right" ${dis}></td>`).join('')}<td class="n" data-tot="${i}" style="${Math.abs(t-100)>0.05?'color:#dc2626;font-weight:600':''}">${r2(t)}%</td><td>${used(c.k)?'<span class="mut small">có số liệu</span>':ro?'':`<button class="btn s d" data-rm="${i}">Xóa</button>`}</td></tr>`; }).join('')}
    <tr><td class="mut">627 Xuất dùng chung – NVL pha keo + sơn</td><td class="mut">627</td><td class="n mut">100</td><td class="n mut"></td><td class="n mut"></td><td class="n mut">100%</td><td class="small mut">tự động</td></tr>
    <tr><td class="mut">627 Xuất dùng chung – phiếu khác</td><td class="mut">627</td><td class="n mut"></td><td class="n mut"></td><td class="n mut">100</td><td class="n mut">100%</td><td class="small mut">tự động</td></tr></tbody></table></div>
    ${ro?'':`<div class="bar" style="margin-top:10px"><input type="text" id="ccNew" placeholder="Tên khoản mới, VD: Thuê nhà xưởng" style="width:260px"><select id="ccG"><option value="627">627 SX chung</option><option value="622">622 Nhân công</option></select><button class="btn" id="ccAdd">+ Thêm khoản chi phí</button></div>`}</div>`;
    bindKy();
    if (ro) { $('#alSua').onclick=()=>{ vAlloc.nhap=null; m.dataset.alEd='1'; render(); }; return; }
    const read = () => m.querySelectorAll('#pbTbl [data-i]').forEach(el=>{ const c=CC[+el.dataset.i]; if (el.dataset.pb) c.pb[el.dataset.pb]=num(el.value); else c[el.dataset.f]=el.value.trim(); });
    m.querySelectorAll('#pbTbl [data-pb]').forEach(el=>el.oninput=()=>{ read(); const i=+el.dataset.i; const t=KHAU_PB.reduce((a,[k])=>a+num(CC[i].pb[k]),0); const td=m.querySelector(`[data-tot="${i}"]`); td.textContent=r2(t)+'%'; const bad=Math.abs(t-100)>0.05; td.style.color=bad?'#dc2626':''; td.style.fontWeight=bad?'600':''; });
    m.querySelectorAll('#pbTbl [data-f]').forEach(el=>el.onchange=read); vAlloc.nhap=CC;
    $('#ccAdd').onclick=()=>{ const t=$('#ccNew').value.trim(); if(!t) return toast('Nhập tên khoản chi phí'); read(); let n=CC.length+1, k; do { k='x'+n++; } while (CC.some(c=>c.k===k)); const c={k, t, g:$('#ccG').value}; c.pb=costPB0(c); CC.push(c); vAlloc.nhap=CC; render(); };
    m.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ read(); CC.splice(+b.dataset.rm,1); vAlloc.nhap=CC; render(); });
    $('#alC').onclick=()=>{ vAlloc.nhap=null; m.dataset.alEd=''; render(); };
    $('#alSave').onclick=()=>{ read(); if (CC.some(c=>!c.t)) return toast('Tên khoản chi phí không được trống'); if (!CC.length) return toast('Cần ít nhất một khoản');
      const sai=CC.filter(c=>Math.abs(KHAU_PB.reduce((a,[k])=>a+num(c.pb[k]),0)-100)>0.05); if (sai.length) return toast('Tổng % phân bổ phải = 100%: '+sai.map(c=>c.t).join(', '), 6000);
      state.settings.costCols=CC.map(c=>({...c})); calcCache=null; vAlloc.nhap=null; m.dataset.alEd=''; changed(); render(); toast('Đã lưu khoản chi phí & % phân bổ'); };
  };
  draw();
}
function vDanhMuc(m){ const t=m.dataset.dmt==='nhom'?'nhom':'hh'; m.dataset.dmt=t; if (t==='nhom') vNhomHang(m); else vGrid('items');
  const tb=document.createElement('div'); tb.className='tabs tabs-io'; tb.innerHTML=`<button data-dmt="hh" class="io-in ${t==='hh'?'act':''}">▦ Danh mục hàng hóa</button><button data-dmt="nhom" class="io-out ${t==='nhom'?'act':''}">▤ Nhóm hàng</button>`;
  const anchor=m.querySelector('.toolbar'); if (anchor) anchor.after(tb); else m.prepend(tb);
  tb.querySelectorAll('[data-dmt]').forEach(b=>b.onclick=()=>guardEdit(()=>{ m.dataset.dmt=b.dataset.dmt; render(); })); }
// Cân đối NVL: tab chi tiết theo lệnh + tab tổng hợp theo mặt hàng
function vCanDoi(m){ const t=m.dataset.adt==='th'?'th':'ct'; m.dataset.adt=t; if (t==='th') vAdjSum(m); else vGrid('adjustments');
  const tb=document.createElement('div'); tb.className='tabs tabs-io'; tb.innerHTML=`<button data-adt="ct" class="io-in ${t==='ct'?'act':''}">▦ Cân đối theo lệnh</button><button data-adt="th" class="io-out ${t==='th'?'act':''}">∑ Tổng hợp cân đối theo mặt hàng</button>`;
  const anchor=m.querySelector('.toolbar'); if (anchor) anchor.after(tb); else m.prepend(tb);
  tb.querySelectorAll('[data-adt]').forEach(b=>b.onclick=()=>guardEdit(()=>{ m.dataset.adt=b.dataset.adt; render(); })); }
function vAdjSum(m){ const it=itemMap(); const c=calc(); const g={};
  state.adjustments.filter(r=>r.maVT && selHas(r.ngaySX)).forEach(r=>{ const q=num(r.dieuChinh); const P=c.periods[kyOf(r.ngaySX)]; const pr=P?(P.pBQ[r.maVT]||0):0;
    const x=g[r.maVT]||(g[r.maVT]={ma:r.maVT, n:0, giam:0, tang:0, sl:0, tt:0}); x.n++; if (q<0) x.giam+=-q; else x.tang+=q; x.sl+=q; x.tt+=Math.round(pr*q)||0; });
  const all=Object.values(g).map(x=>({...x, ten:(it[x.ma]||{}).ten||'', nhom:(it[x.ma]||{}).nhom||'', dvt:(it[x.ma]||{}).dvt||''})).sort((a,b)=>a.ma.localeCompare(b.ma));
  const L=all.filter(x=>!search || matchQ(search, [x.ma,x.ten,x.nhom].join(' ')));
  const cols=[{t:'Mã VT',f:x=>x.ma},{t:'Tên vật tư',f:x=>x.ten},{t:'Nhóm',f:x=>x.nhom},{t:'ĐVT',f:x=>x.dvt},{t:'SL cân đối',n:1,d:2,sum:1,f:x=>x.sl},{t:'Giá trị CĐ',n:1,sum:1,f:x=>x.tt}];
  m.innerHTML = head(GRID.adjustments.t, `<button class="btn" id="adsXl">${IC.exp}Xuất Excel</button>`) +
    `<div class="bar"><input type="text" id="q" placeholder="Tìm mã / tên / nhóm" value="${esc(search)}"></div>` +
    (L.length ? table(cols, L, {total:1, click:1, h:'none'}) : '<div class="mut" style="padding:12px">Không có dòng cân đối trong kỳ đang xem.</div>');
  bindKy(); bindSearch();
  m.querySelectorAll('tbody tr[data-i]').forEach(tr=>tr.onclick=()=>{ const x=L[+tr.dataset.i]; if (!x) return; m.dataset.adt='ct'; search=x.ma; render(); });
  $('#adsXl').onclick=()=>{ const t=m.querySelector('.tw table'); if (t) exportDomTable(t, 'TongHopCanDoiNVL.xlsx', 'TongHopCanDoi'); };
}
// Nhóm hàng: nhóm gốc (cố định – gắn với cách tính) + nhóm tự thêm (chọn "Tính như" 1 nhóm gốc); kho mặc định từng nhóm
// Bán thành phẩm / thành phẩm: dùng ở công đoạn nào (làm ở khâu nào ghi kèm)
const DUNG_O={[N_KEO]:'Khâu 1 – Đổ đế', [N_MD]:'Khâu 3 – Dán đế', [N_QU]:'Khâu 3 – Dán đế', [N_DAN]:'Khâu 4 – May đế', [N_BTP]:'Khâu 5 – Hoàn thiện', [N_SC]:'Khâu 5 – Hoàn thiện / bán hàng'};
// Nhóm mới: tự suy nhóm gốc (cách tính) theo tên – NVL / phụ liệu mặc định "Phụ liệu"
function suyLoai(ten){ const t=khongDau(String(ten||'')).toLowerCase(); if (/^tp\b|thanh pham/.test(t)) return /\bde\b/.test(t) && !/dep|giay/.test(t) ? N_DE : TP_SX;
  if (/^btp/.test(t)) { if (/quai/.test(t)) return N_QU; if (/mat de/.test(t)) return N_MD; if (/da dan|dan/.test(t)) return N_DAN; if (/da may|may/.test(t)) return N_BTP; if (/keo/.test(t)) return N_KEO; if (/chuan bi/.test(t)) return N_SC; }
  if (/^nvl.*vai|^vai/.test(t)) return N_VAI; return 'Phụ liệu'; }
function vNhomHang(m){ const cnt={}; state.items.forEach(i=>{ cnt[i.nhom]=(cnt[i.nhom]||0)+1; });
  const an=nhomAn(); const base=NHOM.filter(n=>!an.includes(n) || cnt[n]).map(n=>({n, goc:1, loai:n, kho:khoNhom(n), sl:cnt[n]||0}));
  const ct=nhomCT().map(g=>({n:g.ten, goc:0, loai:g.loai, kho:khoNhom(g.ten), sl:cnt[g.ten]||0, gc:g.ghiChu||''}));
  const all=nhomSapXep([...base, ...ct], x=>x.n); const L=all.filter(x=>!search || matchQ(search, [x.n,x.loai,x.kho,x.gc||''].join(' ')));
  const sel=vNhomHang.sel||(vNhomHang.sel=new Set()); [...sel].forEach(n=>{ if (!all.some(x=>x.n===n)) sel.delete(n); });
  m.innerHTML = head('Danh mục hàng', `<button class="btn d" id="nhDelSel" style="display:${sel.size?'':'none'}">${IC.del}Xóa <span id="nhSelN">${sel.size}</span> nhóm</button><button class="btn ib" id="refresh" title="Làm mới dữ liệu" aria-label="Làm mới dữ liệu">${IC.ref}</button><button class="btn" id="nhXl">${IC.exp}Xuất Excel</button><button class="btn p" id="nhAdd">${IC.add}Thêm</button>`) +
  `<div class="bar"><input type="text" id="q" placeholder="Tìm…" value="${esc(search)}"></div>
  <div class="tw" id="nhTw" style="max-height:calc(100vh - 210px)"><table data-freeze="2"><thead><tr><th class="chk nofx"><input type="checkbox" id="nhAll"></th><th>Nhóm hàng</th><th>Công đoạn dùng</th><th class="n">Số mã hàng</th><th class="nofx"></th></tr></thead><tbody>${L.map((x,i)=>`${i===0||mucNhom(L[i-1].n)!==mucNhom(x.n)?`<tr class="nofx"><td colspan="5" style="background:#eef2ff;color:#3730a3;font-weight:700;padding:6px 10px">${{NVL:'NVL – Nguyên vật liệu, phụ liệu mua vào',BTP:'BTP – Bán thành phẩm (tự làm / gia công)',TP:'TP – Thành phẩm'}[mucNhom(x.n)]}</td></tr>`:''}<tr><td class="chk"><input type="checkbox" data-nsel="${esc(x.n)}" ${sel.has(x.n)?'checked':''}></td><td>${esc(x.n)}</td><td class="small">${mucNhom(x.n)==='TP' ? '<span class="mut">–</span>' : cdNhom(x.n) ? esc((CONG_DOAN.find(c=>c[0]===cdNhom(x.n))||['',cdNhom(x.n)])[1]) : (KHAU[NB(x.n)] ? (()=>{ const d=DUNG_O[NB(x.n)]||DUNG_O[x.n]; const lam=NB(x.n)===N_BTP ? 'Khâu 4 – May đế (giày: khâu 3–4 trọn công đoạn)' : KHAU[NB(x.n)].t; return d ? `${esc(d)} <span class="mut">(làm ở ${esc(lam.replace(/^Khâu/,'khâu'))})</span>` : `<span class="mut">${esc(lam)} (hàng tự làm)</span>`; })() : (mucNhom(x.n)==='NVL' ? '<span style="color:#b91c1c">⚠ chưa chọn</span>' : '<span class="mut">–</span>'))}</td><td class="n ${x.sl?'lnkc':''}" ${x.sl?`data-nh="${esc(x.n)}" style="cursor:pointer" title="Xem các mã thuộc nhóm"`:''}>${x.sl||''}</td><td class="act"><button class="btn s ib" data-nedit="${esc(x.n)}" title="Sửa">${IC.edit}</button> <button class="btn s ib d" data-ndel="${esc(x.n)}" title="Xóa">${IC.del}</button></td></tr>`).join('')}</tbody></table></div>`;
  bindKy(); bindSearch();
  const upd=()=>{ $('#nhSelN').textContent=sel.size; $('#nhDelSel').style.display=sel.size?'':'none'; };
  m.querySelectorAll('[data-nsel]').forEach(c=>c.onchange=()=>{ c.checked?sel.add(c.dataset.nsel):sel.delete(c.dataset.nsel); upd(); });
  $('#nhAll').onchange=e=>{ m.querySelectorAll('[data-nsel]').forEach(c=>{ c.checked=e.target.checked; c.checked?sel.add(c.dataset.nsel):sel.delete(c.dataset.nsel); }); upd(); };
  m.querySelectorAll('[data-nh]').forEach(td=>td.onclick=()=>{ m.dataset.dmt='hh'; search=td.dataset.nh; render(); });
  const del=names=>{ const goc=[];   /* nhóm gốc (kể cả nhóm hàng tự sản xuất) xóa được khi không còn mã – vẫn dùng làm "Tính như" cho nhóm con */ const used=names.filter(n=>cnt[n]); const ok=names.filter(n=>!cnt[n]); if (!ok.length) return toast(goc.length && !used.length ? `Nhóm hàng tự sản xuất không xóa được (${goc.join(', ')}) – gắn với khâu tính giá thành` : `Nhóm đang có mã hàng – chuyển các mã sang nhóm khác trước khi xóa (${used.map(n=>n+': '+cnt[n]+' mã').join(', ')})`, 6000);
    confirmBox(`Xóa ${ok.length} nhóm: <b>${ok.map(esc).join(', ')}</b>?${used.length?`<div class="warnbox" style="margin-top:8px">Không xóa ${used.map(esc).join(', ')} vì đang có mã hàng.</div>`:''}${goc.length?`<div class="warnbox" style="margin-top:8px">Không xóa ${goc.map(esc).join(', ')} – nhóm hàng tự sản xuất, gắn với khâu.</div>`:''}`, ()=>{ state.settings.nhomCT=nhomCT().filter(g=>!ok.includes(g.ten)); const an2=ok.filter(n=>NHOM.includes(n)); if (an2.length) state.settings.nhomAn=[...new Set([...nhomAn(), ...an2])]; sel.clear(); changed(); render(); toast(`Đã xóa ${ok.length} nhóm`); }); };
  m.querySelectorAll('[data-ndel]').forEach(b=>b.onclick=()=>del([b.dataset.ndel]));
  $('#nhDelSel').onclick=()=>del([...sel]);
  $('#nhXl').onclick=()=>exportSheet('NhomHang.xlsx', 'NhomHang', all.map(x=>({'Nhóm hàng':x.n,'Kho mặc định':x.kho,'Công đoạn':(CONG_DOAN.find(c=>c[0]===cdNhom(x.n))||['',''])[1],'Số mã hàng':x.sl,'Ghi chú':x.gc||''})));
  const form=(x)=>{ const isNew=!x; const goc=x&&x.goc; const opts=NHOM.map(n=>`<option ${x&&x.loai===n?'selected':''}>${esc(n)}</option>`).join('');
    modal(`<div class="tcm-h"><h3>${isNew?'Thêm':'Sửa'} — Nhóm hàng</h3><button class="tcm-x" id="nfX" title="Đóng">${IC.x}</button></div>
    <div class="frm-g"><div class="ed"><label>Tên nhóm hàng<span class="rq">*</span></label><input class="ci" id="nfTen" value="${esc(x?x.n:'')}" ${goc?'disabled':''}></div>
    <div class="ed"><label>Kho mặc định</label><input class="ci" id="nfKho" list="nfKhoL" value="${esc(x?x.kho:'')}" placeholder="Chọn kho…"><datalist id="nfKhoL">${khoList().map(v=>`<option value="${esc(v)}">${esc(KHO_T[v]||'')}</option>`).join('')}</datalist></div>${x && KHAU[NB(x.n)] ? '' : `<div class="ed" id="nfCdBox"><label>Công đoạn dùng NVL<span class="rq">*</span></label><select class="ci" id="nfCd"><option value="">– chọn –</option>${CONG_DOAN.map(c=>`<option value="${c[0]}" ${x&&cdNhom(x.n)===c[0]?'selected':''}>${esc(c[1])}</option>`).join('')}</select></div>`}</div>
    <div class="frm-f"><button class="btn" id="nfC">Hủy</button><button class="btn p" id="nfS">${IC.save}Lưu</button></div>`);
    $('#modal .in').classList.add('frm-in'); const nf0=()=>[...document.querySelectorAll('#modal .ci')].map(x=>x.value).join('|'); const v0=nf0(); const close=()=>{ if (nf0()===v0) return closeModal(); const box=$('#modal .in'); const keep=[...box.childNodes]; modal(`<h3>⚠ Nhóm hàng đang sửa chưa được lưu</h3><div>Đóng mà không lưu?</div><div style="text-align:right;margin-top:12px"><button class="btn" id="gStay">Ở lại</button> <button class="btn d" id="gDrop">Bỏ thay đổi</button></div>`); $('#gDrop').onclick=()=>closeModal(); $('#gStay').onclick=()=>{ const inn=$('#modal .in'); inn.innerHTML=''; keep.forEach(n=>inn.appendChild(n)); inn.classList.add('frm-in'); }; }; $('#nfX').onclick=$('#nfC').onclick=close;
    { const t=$('#nfTen'), bx=$('#nfCdBox'); const an=()=>{ if (bx && isNew) bx.style.display = KHAU[suyLoai(t.value)] ? 'none' : ''; }; t.addEventListener('input', an); an(); }
    if (!goc) $('#nfTen').onchange=()=>{ if (!$('#nfKho').value) $('#nfKho').value=KHO_NHOM[suyLoai($('#nfTen').value)]||''; };
    setTimeout(()=>{ const f=goc?$('#nfKho'):$('#nfTen'); if (f) f.focus(); },0);
    const luuCd=(ten, cu)=>{ const e=$('#nfCd'); if (!e) return; const o=Object.assign({}, state.settings.nhomCD||{}); if (cu && cu!==ten) delete o[cu]; if (e.value) o[ten]=e.value; else delete o[ten]; state.settings.nhomCD=o; };
    $('#nfS').onclick=()=>{ const kho=$('#nfKho').value.trim();
      if (goc) { if ($('#nfCd') && !$('#nfCd').value) return toast('Chọn công đoạn dùng NVL'); luuCd(x.n); const o=Object.assign({}, state.settings.khoNhom||{}); if (kho && kho!==(KHO_NHOM[x.n]||'')) o[x.n]=kho; else delete o[x.n]; state.settings.khoNhom=o; closeModal(); changed(); render(); return toast('Đã lưu kho mặc định của nhóm – áp dụng cho mã mới / mã chưa có kho'); }
      const ten=$('#nfTen').value.trim(); const loai = x && x.loai ? x.loai : suyLoai(ten), ghiChu = x ? (x.gc||'') : ''; if (!ten) return toast('Nhập tên nhóm hàng'); if ($('#nfCd') && !KHAU[loai] && !$('#nfCd').value) return toast('Chọn công đoạn dùng NVL');
      const goc0=NHOM.find(n=>n.toLowerCase()===ten.toLowerCase()); if (isNew && goc0 && nhomAn().includes(goc0)) { state.settings.nhomAn=nhomAn().filter(n=>n!==goc0); closeModal(); changed(); render(); return toast(`Đã khôi phục nhóm ${goc0}`); }
      if (nhomAll().some(n=>n.toLowerCase()===ten.toLowerCase() && (isNew || n!==x.n))) return toast(`Nhóm ${ten} đã có`);
      const L2=nhomCT().slice(); if (isNew) L2.push({ten, loai, kho, ghiChu}); else { const k=L2.findIndex(g=>g.ten===x.n); L2[k]={ten, loai, kho, ghiChu}; if (ten!==x.n) state.items.forEach(i=>{ if (i.nhom===x.n) i.nhom=ten; }); }
      state.settings.nhomCT=L2; luuCd(ten, x&&x.n); closeModal(); changed(); render(); toast(isNew?`Đã thêm nhóm ${ten}`:'Đã lưu nhóm hàng'); }; };
  $('#nhAdd').onclick=()=>form(null);
  m.querySelectorAll('[data-nedit]').forEach(b=>b.onclick=()=>form(all.find(x=>x.n===b.dataset.nedit)));
}
function vSetup(m){ const t=m.dataset.tlt||'tl'; m.dataset.tlt=t; if (t==='cal') vGrid('cal'); else if (t==='pb') vAlloc(m); else if (t==='ts') { m.innerHTML = head('Thiết lập & sao lưu') + vpTsHtml(); vpTsBind(); } else vThietLap(m);
  const tb=document.createElement('div'); tb.className='tabs'; tb.innerHTML=`<button data-tlt="tl" class="${t==='tl'?'act':''}">Thiết lập & sao lưu</button><button data-tlt="cal" class="${t==='cal'?'act':''}">Lịch nghỉ / tăng ca</button><button data-tlt="pb" class="${t==='pb'?'act':''}">Phân bổ 622/627</button><button data-tlt="ts" class="${t==='ts'?'act':''}">Tham số đề xuất sản xuất</button>`;
  const anchor=m.querySelector('.toolbar'); if (anchor) anchor.after(tb); else m.prepend(tb);
  tb.querySelectorAll('[data-tlt]').forEach(b=>b.onclick=()=>guardEdit(()=>{ if (typeof vpTsHtml==='function') vpTsHtml.sua=false; m.dataset.tlt=b.dataset.tlt; render(); })); }
function vThietLap(m){
  const ks = allKys(); const counts = {items:state.items.length, bom:state.bom.length, purchases:state.purchases.length, orders:state.orders.length, adjustments:state.adjustments.length, issues:state.issues.length, sales:state.sales.length};
  m.innerHTML = head('Thiết lập & sao lưu') +
  `<div class="grid2">
  <div class="box"><h3>Thông tin đơn vị</h3><div class="grid2"><div class="fld"><label>Tên công ty / đơn vị</label><input type="text" id="company" value="${esc(state.settings.company||'')}"></div><div class="fld"><label>Kỳ bắt đầu (kỳ có tồn đầu do bạn nhập)</label>${kyInput('startKy2', state.settings.startKy||'')}</div></div></div>
  <div class="box"><h3>Sao lưu & dữ liệu</h3><div class="bar"><button class="btn p" id="bk">${IC.save}Sao lưu (.json)</button><label class="btn">${IC.imp}Phục hồi từ file .json<input type="file" id="rs" accept=".json" style="display:none"></label><button class="btn" id="bkx">${IC.exp}Xuất toàn bộ dữ liệu ra Excel</button>${hasSeed()?`<button class="btn" id="seed2">${IC.ref}Nạp dữ liệu bán hàng 2026 – Việt Phước</button>`:''}</div></div>
  </div>
  <div class="box"><h3>Xuất thêm NVL vào lệnh SX</h3><div class="grid2"><div class="fld"><label>Mức tối đa mỗi lệnh (% lượng theo định mức)</label><input type="text" id="xtPct" value="${fmtQ(xtMaxPct()*100)}"></div></div></div>
  <div class="box"><h3>File tải lên phần mềm kế toán</h3><div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))"><div class="fld"><label>Mã đối tượng</label><input type="text" id="ktMaDT" value="${esc(state.settings.ktMaDT||'')}"></div><div class="fld"><label>Tên đối tượng</label><input type="text" id="ktTenDT" value="${esc(state.settings.ktTenDT||'')}"></div><div class="fld"><label>TK Nợ phiếu xuất NVL</label><input type="text" id="ktTkNoXK" value="${esc(state.settings.ktTkNoXK||'621')}"></div><div class="fld"><label>TK Có phiếu nhập TP</label><input type="text" id="ktTkCoNK" value="${esc(state.settings.ktTkCoNK||'154')}"></div><div class="fld"><label>TK Nợ chi phí gia công HKD</label><input type="text" id="ktTkGCNo" value="${esc(state.settings.ktTkGCNo||'6277')}"></div><div class="fld"><label>TK Có công nợ HKD</label><input type="text" id="ktTkGCCo" value="${esc(state.settings.ktTkGCCo||'331')}"></div></div></div>`;
  bindKy();
  $('#xtPct').onchange=e=>{ const v=num(e.target.value); if (!(v>0 && v<=100)) { e.target.value=fmtQ(xtMaxPct()*100); return toast('Nhập mức tối đa từ 1 đến 100%'); } state.settings.xtMaxPct=v/100; store.schedule(); toast('Đã lưu mức xuất thêm tối đa'); };
  $('#company').onchange=e=>{state.settings.company=e.target.value; changed(); renderNav();};
  ['ktMaDT','ktTenDT','ktTkNoXK','ktTkCoNK','ktTkGCNo','ktTkGCCo'].forEach(k=>{ $('#'+k).onchange=e=>{ state.settings[k]=e.target.value.trim(); store.schedule(); toast('Đã lưu'); }; });
  $('#startKy2').onchange=e=>{ const k=readKyInput(e.target, state.settings.startKy); if (!k) return; state.settings.startKy=k; if(state.opening.ky!==k){ state.opening.ky=k; } changed(); render();};
  $('#bk').onclick=()=>saveFile(`SaoLuu_GiaThanh_${new Date().toISOString().slice(0,10)}.json`, new Blob([JSON.stringify(toDocs())], {type:'application/json'}));
  $('#bkx').onclick=()=>saveWb(buildTemplate(true), `DuLieu_GiaThanh_${new Date().toISOString().slice(0,10)}.xlsx`);
  $('#rs').onchange=async e=>{ const f=e.target.files[0]; if(!f) return; try { const docs=JSON.parse(await f.text()); e.target.value='';
    if (docs._nap) return confirmBox(`<b>Nạp dữ liệu mới: ${esc(docs._nap)}</b><br><span class="small">Thay Danh mục hàng, Định mức, Mua hàng, Bán hàng, Chi phí 622/627, Số dư đầu kỳ. <b>Xóa toàn bộ Lệnh sản xuất & Cân đối NVL cũ</b> (đề xuất lại khi ▶ Tính giá thành). Giữ nguyên Thiết lập, NVL thay thế, Lịch nghỉ / tăng ca, Năng lực, Xuất dùng chung. Nên bấm Sao lưu trước khi nạp.</span>`, ()=>{ napImport(docs); changed(); selKy=''; render(); toast('Đã nạp dữ liệu mới – vào Giá thành bấm ▶ Tính giá thành, tick “Đề xuất lại từ đầu” chọn tháng 1', 8000); });
    confirmBox('Thay toàn bộ dữ liệu hiện tại bằng dữ liệu trong file sao lưu?', ()=>{ fromDocs(docs); changed(); selKy=''; render(); toast('Đã phục hồi dữ liệu'); }); } catch(err){ toast('File sao lưu không hợp lệ'); } };
  if ($('#seed2')) $('#seed2').onclick=()=>confirmBox('Thay toàn bộ dữ liệu hiện có bằng dữ liệu bán hàng 2026 của Việt Phước (danh mục 98 mã, bán hàng + trả hàng tháng 1–10)? Dữ liệu đang có sẽ bị thay.', ()=>{ fromDocs(JSON.parse($('#seed').textContent)); try { migrateLoCat(); } catch(e){ console.error(e); } changed(); selKy=''; render(); });
  if ($('#clr')) $('#clr').onclick=()=>confirmBox('Xóa <b>toàn bộ</b> dữ liệu? Không thể hoàn tác.', ()=>{ fromDocs({settings:{company:state.settings.company}}); changed(); selKy=''; render(); });
}
