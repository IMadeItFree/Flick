from lab import *
with sync_playwright() as pw:
 b,p,err=start(pw,initial='permission')
 for w,h in [(390,768),(320,565),(425,872),(770,352)]:
  p.set_viewport_size({'width':w,'height':h});p.evaluate('FlickApp.permission()')
  snap(p,'w'+str(w));act(p,'ask');snap(p,'h'+str(w));act(p,'start')
  snap(p,'c'+str(w));act(p,'back')
 assert not err
 b.close()
 print(err)
