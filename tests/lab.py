from playwright.sync_api import sync_playwright
import pathlib,json,time,datetime,os,hashlib,sys
root=pathlib.Path(__file__).resolve().parents[1]
assets=root/'app/src/main/assets'
(root/'shots').mkdir(exist_ok=True)
order='p8 p14 p20 p6 p4 p3 p1 p7 p18 p9 p11 p15 p2 p19 p10 p17 p5 p13 p16 c6 c1 c8'.split()
idx=order[:4]+['Screenshot_0','Screenshot_1']+order[4:9]+['Screenshot_2','Screenshot_3']+order[9:14]+['Screenshot_4','Screenshot_5']+order[14:]
# Fixtures are synthesized in memory. These tests never read a real photo.
def card(k):
 k={'c8':'p8','c1':'p1','c6':'p6'}.get(k,k)
 color=hashlib.sha256(k.encode()).hexdigest()[:6]
 return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480"><rect width="360" height="480" fill="#{color}"/><text x="10" y="260" font-size="25" fill="white">{k}</text></svg>'
lookup={i:card(i) for i in idx}
times=[datetime.datetime(2026,12,23,14,33).timestamp()-i*4.8*86400 for i in range(len(idx))]
rows=[[k,256000,round(t*1000),int(k.startswith('Screen')),0] for k,t in zip(idx,times)]
groups={}
for key,file in lookup.items():
 groups.setdefault(hashlib.sha256(file.encode()).hexdigest(),[]).append(key)
groups=[v for v in groups.values() if len(v)>1]
def start(pw,width=390,height=768,scale=1,initial='load',video=False):
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-timer-throttling'])
 p=b.new_page(viewport={'width':width,'height':height},device_scale_factor=scale,has_touch=True,is_mobile=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m: print('console:',m.text[:250]) if m.type=='error' else None)
 data=rows if not video else rows+[['video',128000000,rows[-1][2]-200,2,61000]]
 def serve(route):
  path=route.request.url.split('net/')[-1].split('?')[0]
  if path=='index':
   route.fulfill(content_type='application/json',body=json.dumps(data))
  elif path.startswith(('photo/','tile/')):
   f=lookup.get(path.split('/')[-1],lookup['Screenshot_3']);route.fulfill(body=f,content_type='image/svg+xml')
  elif path in ['index.html','DM.ttf','app.js','style.css']:route.fulfill(path=assets/path)
  else:route.abort()
 p.route('**/*',serve)
 p.add_init_script('''window.Phone={
 start:()=>FlickApp.'''+initial+'''(2,1),reload:()=>FlickApp.load(2,1),access:()=>FlickApp.load(2,1),
 vibrate:()=>{},cancel:()=>{},analyze:d=>setTimeout(()=>FlickApp.scanned(d?'''+json.dumps(groups)+''':['p2'],0),120),
 movie:key=>window.played=key,trash:keys=>window.requested=JSON.parse(keys),permissions:()=>{}
 };''')
 p.goto('https://appassets.androidplatform.net/index.html')
 p.wait_for_function('mode!=="loading"')
 p.evaluate('document.fonts.ready')
 return b,p,errors
def snap(p,name):
 p.wait_for_timeout(180)
 p.evaluate('Promise.all([...document.images].map(i=>{i.loading="eager";return i.decode().catch(()=>{})}))')
 p.screenshot(path=str(root/'shots'/(name+'.png')))
def act(p,a,wait=70):
 p.locator('button[data-act="'+a+'"]').first.click(timeout=3000);p.wait_for_timeout(wait)
def swipe(p,dx):
 ref=p.locator('.front').bounding_box();x=ref['x']+ref['width']/2;y=ref['y']+ref['height']/2
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+dx,y-9,steps=6);p.mouse.up();p.wait_for_timeout(350)
if __name__=='__main__':
 with sync_playwright() as pw:
  b,p,err=start(pw,initial='permission',video=True)
  snap(p,'welcome');act(p,'ask');snap(p,'home')
  act(p,'start');snap(p,'card')
  swipe(p,134);swipe(p,-126);assert p.evaluate('[pos,flags.size,kept.size]')==[2,1,1]
  snap(p,'dog');swipe(p,-120);act(p,'undo',380);assert p.evaluate('[pos,flags.size]')==[2,1]
  act(p,'review');snap(p,'review');act(p,'trash');assert p.evaluate('requested')==['p14']
  p.evaluate('FlickApp.trashResult([],false)');assert p.evaluate('flags.size')==1
  act(p,'back');p.reload();p.wait_for_function('mode==="welcome"');act(p,'ask')
  assert p.evaluate('[flags.size,kept.size]')==[1,1]
  act(p,'duplicates',250);snap(p,'duplicates');act(p,'toggleFlag:c8');act(p,'toggleFlag:p8');assert p.evaluate('flags.size')==2
  act(p,'review');act(p,'trash');p.evaluate('FlickApp.trashResult(requested,false)');snap(p,'result')
  act(p,'home');act(p,'shots');snap(p,'shots');act(p,'back');act(p,'blur',240);act(p,'sortsoft')
  act(p,'keep',320);act(p,'undo',380);assert p.evaluate('pos')==0
  act(p,'back');act(p,'videos');p.locator('.front').click();assert p.evaluate('played')=='video'
  act(p,'back');act(p,'prefs');act(p,'reset');act(p,'resetYes');assert p.evaluate('flags.size+kept.size')==0
  act(p,'start');p.wait_for_function('document.querySelector(".front .main").naturalWidth>0')
  p.evaluate('document.querySelector(".front .main").dispatchEvent(new Event("error"))')
  swipe(p,-130);assert p.evaluate('[pos,flags.size]')==[0,0]
  act(p,'keep',360);assert p.evaluate('pos')==1
  print('Interaction tests passed',err);assert not err
  b.close()
