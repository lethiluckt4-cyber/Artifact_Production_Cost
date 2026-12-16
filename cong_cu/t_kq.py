import json,re,sys
exec(open('/home/claude/tools/test_cd6.py').read().split("from playwright.sync_api")[0].replace("open('data/","open('/home/claude/data/"))
BK=json.load(open('/home/claude/data/saoluu_1124.json',encoding='utf8'))
from playwright.sync_api import sync_playwright
errs=[]
JS=sys.argv[1] if len(sys.argv)>1 else ''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={"width":1500,'height':1000}); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route(re.compile(r'.*cdnjs.*'),lambda r:r.abort())
    pg.goto('http://127.0.0.1:8800/vp/index.html'); pg.wait_for_function('window.__booted===true',timeout=30000)
    pg.evaluate(f'window.app.importDocs({json.dumps(BK,ensure_ascii=False)})'); pg.wait_for_timeout(800)
    pg.evaluate('window.__KQ='+open('/home/claude/VietPhuoc_DaTinh_2026-11-24.json',encoding='utf8').read())
    R=pg.evaluate(open(JS).read()); open("/tmp/out.txt","w").write(str(R)); WB=pg.evaluate("window.__WB||\"\""); open("/tmp/wb.b64","w").write(WB); pg.screenshot(path="/tmp/kn.png"); print(str(R)[:300])
    b.close()
print('ERRS',errs); srv.shutdown()
