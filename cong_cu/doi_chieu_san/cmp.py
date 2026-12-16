import openpyxl, json, collections, sys
f='/mnt/user-data/uploads/828069ab-Doi_chieu_hoa_don_voi_san_Shopee_TikTok_T07-T11_2026_-_test_cap_nhat.xlsx'
wb=openpyxl.load_workbook(f, read_only=True, data_only=True); C=json.load(open('/tmp/dcs/realC.json'))
K=['A_n','A_v','A_hd',None,'A_chua_v','A_lech_n','A_lech_v','B_n','B_v','B_huy','B_du','B_chua_n','B_chua_v','B_mot_n','B_mot_v','Hg','Hd',None,'Sb','Sht',None,None,'g1','g2','g3','g4','g5']
n=0
for r in wb['1. Tổng hợp theo tháng'].iter_rows(min_row=6, max_row=17, values_only=True):
    san, th = r[0], r[1]
    if th in (None,'Cộng'): continue
    me=C['rows'][f'{san}|2026-{th[1:]}']
    for j,k in enumerate(K):
        if k and abs((r[2+j] or 0)-me[k])>=0.5: n+=1; print('  S1', san, th, k, r[2+j], me[k])
print('sheet1 ô lệch:', n)
def rd(sh, hr):
    rows=list(wb[sh].iter_rows(values_only=True)); H=[str(x) if x else '' for x in rows[hr-1]]; return {h:i for i,h in enumerate(H)}, rows[hr:]
ix,R=rd('2. Cần xử lý',1)
ref2={(r[ix['Sàn']], str(r[ix['Mã đơn hàng']])):(r[ix['Mã']], r[ix['Kỳ phát hiện']], (r[ix['Tình trạng xử lý (cập nhật tháng sau)']] or '').strip()) for r in R if r[ix['Mã đơn hàng']]}
last=C['last']; mine2={(x['san'],x['ma']):(x['code'], 'T'+x['ky'][5:], x['tt'] or (f"Còn tồn (đến T{last[5:]})" if x['ky']<last and x.get('lanTao')!=C['lan'] else '')) for x in C['s2']}
print('sheet2: test', len(ref2), 'PM', len(mine2), 'chỉ test', [k for k in ref2 if k not in mine2], 'chỉ PM', [k for k in mine2 if k not in ref2])
d=[(k, ref2[k], mine2[k]) for k in ref2 if k in mine2 and ref2[k]!=mine2[k]]; print('  khác', len(d)); [print('   ',x) for x in d[:8]]
ix,R=rd('8. Đơn Shopee đã bán',1); ref8={str(r[0]):r[2] for r in R if r[0]}; mine8={k[7:]:v[1] for k,v in C['led'].items()}
print('sheet8: test', len(ref8), 'PM', len(mine8), 'khác tập', len(set(ref8)^set(mine8)), 'khác giá trị', sum(1 for k in ref8 if k in mine8 and abs((ref8[k] or 0)-mine8[k])>=0.5))
print('sheet7 PM:', [(x['m'], x['files'], x['s1N'], x['s1V'], x['ktN'], x['ktV']) for x in sorted(C['s7'], key=lambda x:x['m'])])
lg=collections.defaultdict(float)
for x in C['log']: lg[(x['san'], x['m'], x['g'], x['ly'])]+=x['v']
print('nhật ký PM:'); [print('  ',k,v) for k,v in sorted(lg.items())]
