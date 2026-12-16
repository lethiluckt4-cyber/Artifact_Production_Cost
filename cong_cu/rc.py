import subprocess,time,sys,os
try:
    import uno
except Exception as e:
    print('no uno',e); sys.exit(1)
from com.sun.star.beans import PropertyValue
p=subprocess.Popen(['soffice','--headless','--invisible','--norestore','--accept=socket,host=localhost,port=2002;urp;'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
ctx=None
for i in range(40):
    try:
        l=uno.getComponentContext(); r=l.ServiceManager.createInstanceWithContext('com.sun.star.bridge.UnoUrlResolver',l); ctx=r.resolve('uno:socket,host=localhost,port=2002;urp;StarOffice.ComponentContext'); break
    except Exception: time.sleep(0.5)
d=ctx.ServiceManager.createInstanceWithContext('com.sun.star.frame.Desktop',ctx)
def pv(n,v): x=PropertyValue(); x.Name=n; x.Value=v; return x
doc=d.loadComponentFromURL('file://'+sys.argv[1],'_blank',0,(pv('Hidden',True),))
doc.calculateAll(); doc.calculateAll()
doc.storeToURL('file://'+sys.argv[2],(pv('FilterName','Calc MS Excel 2007 XML'),)); doc.close(True)
try: d.terminate()
except Exception: pass
p.wait(timeout=20)
