from lab import *
with sync_playwright() as pw:
 b,p,err=start(pw,width=360,height=740)
 p.evaluate('apply([],1)');assert p.locator('.notice').count()==1
 act(p,'ask');p.wait_for_function('all.length===28')
 act(p,'start');p.locator('.front').click();assert p.evaluate('mode')=='preview'
 p.evaluate('FlickApp.back()');assert p.evaluate('mode')=='deck'
 p.evaluate('FlickApp.back()')
 act(p,'duplicates',260);act(p,'toggleFlag:c6');act(p,'toggleFlag:c1');act(p,'review')
 p.locator('.look').first.click();assert p.evaluate('mode')=='preview';p.locator('[data-act^="toggleFlag:"]').first.click()
 assert p.evaluate('flags.size')==1;act(p,'clear');assert p.evaluate('flags.size')==0
 p.evaluate('''()=>{const rows=Array.from({length:16000},(_,i)=>['x'+i,1390000,1735000000000-i*400000,0,0]);apply(rows,2);flags=new Set(rows.slice(0,305).map(a=>a[0]));save();home()}''')
 act(p,'review');assert p.locator('.tile').count()==90
 act(p,'more');assert p.locator('.tile').count()==180
 act(p,'trash');assert p.evaluate('requested.length')==250
 p.evaluate('FlickApp.trashResult(requested,false)');act(p,'continue')
 assert p.evaluate('flags.size')==55;print('Partial access, photo preview, kept items, clear, 16K index, batch limit OK',err)
 assert not err
 b.close()
