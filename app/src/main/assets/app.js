'use strict';
const $=id=>document.getElementById(id);
const app=$('app');
const paths={
 back:'M19 12H5m7-7-7 7 7 7', right:'M5 12h14m-6-6 6 6-6 6', up:'M5 19 19 5M6 5h13v13',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7',
 flag:'M5 21V4c5-5 9 4 15 0v10c-6 4-10-5-15 0',check:'m4 12 5 5L20 6',x:'M5 5l14 14M5 19 19 5',
 undo:'M9 4 3 10l6 6M4 10h10a6 6 0 1 1 0 12',next:'m9 5 7 7-7 7',
 copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM4 15q-1 0-1-2V5q0-2 2-2h9q2 0 2 2',
 scan:'M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4M3 12h18',
 focus:'M7 3H5q-2 0-2 2v2M17 3h2q2 0 2 2v2m0 10v2q0 2-2 2h-2M7 21H5q-2 0-2-2v-2M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 video:'M5 5h9q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm11 5 6-3v10l-6-3',
 play:'M6 3v18l15-9Z',lock:'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm6 4v3',
 expand:'M14 4h6v6M10 20H4v-6M20 4l-6 6M4 20l6-6',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 16v-5m0-4v.3',
 image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 4 4 4-5 5 5M13 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 heart:'M12 21C9 18 2 14 2 8A5 5 0 0 1 12 7 5 5 0 0 1 22 8C22 14 15 18 12 21Z',
 settings:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 refresh:'M20 10A8 8 0 1 0 19 17M20 4v6h-6',calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M8 3v4m8-4v4'
};
function icon(name,n=22,w=2){
 return '<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
const brand='<div class="logo"><svg width="37" height="37" viewBox="0 0 54 54"><g transform="rotate(-13 27 27)"><rect x="4" y="7" width="34" height="41" rx="7" fill="#d6ff66"/></g><g transform="rotate(12 27 27)"><rect x="16" y="8" width="34" height="41" rx="7" fill="#d6ff66" stroke="#101012" stroke-width="3"/><path d="M22 35l8-10 5 6 4-4 5 6v6H22z" fill="#101012"/><circle cx="37" cy="20" r="3" fill="#101012"/></g></svg><span class="word">Flick</span></div>';
const btn=(action,content,cls='',label='')=>'<button data-act="'+action+'" class="'+cls+'" '+(label?'aria-label="'+label+'"':'')+'>'+content+'</button>';
const round=(act,name,label)=>btn(act,icon(name),'round',label);
const bar=(title,end='<div style="width:44px"></div>',sub='')=>'<header>'+round('back','back','Back')+'<div><h2>'+title+'</h2>'+(sub?'<small class="note">'+sub+'</small>':'')+'</div>'+end+'</header>';
function bytes(n){
 let i=0;while(n>=1000&&i<3){i++;n/=1000}
 return (Number(n.toFixed(n<100&&i?1:0)))+' '+['B','KB','MB','GB'][i];
}
function dur(ms){let s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
const count=(n,word='item')=>n.toLocaleString('en-US')+' '+word+(n===1?'':'s');
const date=(t,show=true)=>new Date(t).toLocaleString('en-US',{month:show?'short':'long',day:show?'numeric':undefined,year:'numeric'});
const sum=rows=>rows.reduce((v,r)=>v+(r?r.size:0),0);
let all=[],lookup=new Map(),mode='loading',grant=0,deck=[],dTitle='',pos=0,historyLog=[],before=0,undoList=[],flags=new Set(),kept=new Set(),moving=false,from='home',returnView='',peekKey='',scrollY0=0,reviewScroll=0,rev=-1,loadId=0,dupes=[],soft=[],task='',missed=0,videoLimit=50000000,denied=false,waiting=false,stats=null,notifyTimer,reviewLimit=90,dupeLimit=20,gesture=null;
let haptics=true;
try{let saved=JSON.parse(localStorage.getItem('flick.1')||'{}');flags=new Set(saved.flag||[]);kept=new Set(saved.keep||[]);haptics=saved.haptics!==false}catch(e){}
function save(){try{localStorage.setItem('flick.1',JSON.stringify({flag:[...flags],keep:[...kept],haptics}));}catch(e){notify('This session may not be saved.')}}
function haptic(){if(haptics)Phone.vibrate()}
function notify(text){
 clearTimeout(notifyTimer);$('toast').textContent=text;$('toast').className='show';
 notifyTimer=setTimeout(()=>$('toast').className='',2100);
}
const flagged=()=>[...flags].map(k=>lookup.get(k)).filter(Boolean);
const photo=(k,large=false,cls='')=>'<img draggable="false" alt="" class="'+cls+'" '+(!large?'loading="lazy" ':'')+'src="'+(large?'photo':'tile')+'/'+k+'">';
const reviewChip=()=>btn('review',icon('flag',17)+' '+flags.size,'chip '+(flags.size?'hot':''),'Review flagged items');
// Keep failed previews distinct from dark photos. Never flag one by accident.
app.addEventListener('error',e=>{
 const img=e.target;
 if(img.tagName!=='IMG'||!img.isConnected)return;
 const frame=img.closest('.photo,.preview,.look');
 if(!frame||img.classList.contains('backdrop'))return;
 frame.classList.add('noImage');
 if(frame.matches('.front'))notify('Preview unavailable. Keep this item to skip it.');
},true);
app.addEventListener('load',e=>{
 if(e.target.tagName==='IMG'&&!e.target.classList.contains('backdrop'))
  e.target.closest('.photo,.preview,.look')?.classList.remove('noImage');
},true);
function layout(html){gesture=null;app.innerHTML=html}
function permission(){
 mode='welcome';moving=false;lookup.clear();all=[];waiting=false;
 layout('<header>'+brand+'</header><div class="scroll" style="display:flex;flex-direction:column"><div class="center" style="padding:8px 0"><div class="fan large"><div>'+icon('heart',71)+'</div><div>'+icon('check',85)+'</div><div>'+icon('image',87,1.65)+'</div></div><h1 style="font-size:clamp(35px,10vw,48px)">Keep the good<br>stuff.</h1><p>Swipe right to keep, left to flag. Review your picks before anything moves to Trash.</p></div></div><div class="bottom">'+btn('ask','Choose photos & videos '+icon('right'),'btn')+(denied?btn('settings','Open Android settings','link','Manage permissions'):'')+'<small>'+icon('lock',14)+' Everything stays on this device.</small></div>');
}
function problem(msg){
 mode='error';layout('<div class="center">'+icon('info',52)+'<h2>'+msg+'</h2>'+btn('reload','Try again','btn')+btn('settings','Check app settings','link')+'</div>');
}
function tool(act,name,title,sub,color,tone){
 return btn(act,'<div class="icon" style="--color:'+color+';--tone:'+tone+'">'+icon(name)+'</div><span class="chev">'+icon('up',18)+'</span><b>'+title+'</b><small>'+sub+'</small>','tool');
}
function empty(text,desc){return '<div class="center"><div class="bigicon">'+icon('check',40)+'</div><h2>'+text+'</h2><p>'+desc+'</p></div>'}
function home(y=0){
 mode='home';waiting=false;moving=false;historyLog=[];deck=[];
 const flaggedItems=flagged(),shots=all.filter(f=>f.type===1),videos=all.filter(f=>f.type===2&&f.size>=videoLimit);
 const available=all.filter(f=>!kept.has(f.k)&&!flags.has(f.k)),total=all.length;
 const samples=(available.length>=3?available:all).slice(0,3).reverse();
 const hero=total?'<button data-act="start" class="gallery"><div class="fan">'+samples.map(f=>'<div>'+photo(f.k)+'</div>').join('')+'</div><span class="eyebrow">Camera roll</span><h1>'+(available.length?'Let’s<br>sort.':'All<br>sorted.')+'</h1><small>'+count(total)+' · '+bytes(sum(all))+'</small><span class="begin">'+(!available.length?'Sort again':available.length===total?'Start sorting':'Resume')+' '+icon('right',20,2.4)+'</span></button>':empty('No media yet','Give Flick access to photos or videos on this device.')+btn('ask','Choose media','btn');
 const buckets=new Map();
 for(let f of all){let d=new Date(f.time),id=d.getFullYear()*12+d.getMonth();if(!buckets.has(id))buckets.set(id,[]);buckets.get(id).push(f)}
 let months='';for(let [id,files] of buckets){
    let done=files.filter(f=>flags.has(f.k)||kept.has(f.k)).length;
    months+=btn('month:'+id,photo(files[0].k,false,'square')+'<div class="info"><b>'+date(files[0].time,false)+'</b><small>'+count(files.length)+' · '+bytes(sum(files))+'</small></div><small>'+(done===files.length?icon('check',19):done?Math.round(done/files.length*100)+'%':'')+'</small>'+icon('next',17),'line');
 }
 const bottom=flags.size?'<div class="bottom">'+btn('review',photo(flaggedItems[0].k)+'<span>'+flags.size+' flagged<small>'+bytes(sum(flaggedItems))+' selected</small></span><b class="green">Review</b>'+icon('next',16),'reviewBar')+'</div>':'';
 layout('<header>'+brand+'<div class="row" style="gap:9px">'+(kept.size?btn('kept',icon('check',17)+' '+kept.size,'chip','View kept items'):'')+round('prefs','settings','Preferences')+'</div></header><div class="scroll">'+(grant===1?'<div class="notice">'+icon('lock',16)+'Limited photo access'+btn('ask','Manage','link')+'</div>':'')+hero+
 '<div class="heading"><h2>Quick cleanup</h2>'+btn('reload',icon('refresh',19),'plain','Refresh gallery')+'</div><div class="grid">'+
 tool('duplicates','copy','Duplicates','Find exact copies','var(--lav)','#332e49')+tool('shots','scan','Screenshots',count(shots.length),'var(--blue)','#223442')+
 tool('blur','focus','Blurry photos','Check sharpness','#ffb980','#413024')+tool('videos','video','Large videos',count(videos.length)+' over 50 MB','var(--rose)','#402930')+
 '</div>'+(months?'<div class="heading"><h2>By month</h2>'+icon('calendar',20)+'</div>'+months:'')+'<div class="foot">'+icon('lock',16)+' Processed on your phone '+btn('prefs','Settings','link')+'</div></div>'+bottom);
 app.querySelector('.scroll').scrollTop=y;
}
function prefs(confirmReset=false){
 mode=confirmReset?'reset':'prefs';
 if(confirmReset){layout(bar('Reset progress')+'<div class="center"><h1>Start over?</h1><p>This clears your kept and flagged lists. It won’t change the photos or videos on your phone.</p>'+btn('resetYes','Clear progress','btn danger')+btn('prefs','Cancel','link')+'</div>');return}
 layout(bar('Preferences')+'<div class="scroll"><div class="summary">'+brand+'<p>Version 1.0 · Offline photo cleanup<br>No account, ads or swipe limits.</p></div>'+
 btn('toggle',icon('heart')+'<div class="info">Haptic feedback</div><b class="green">'+(haptics?'On':'Off')+'</b>','line')+
 btn('settings',icon('lock')+'<div class="info">Android permissions<small>Manage photo and video access</small></div>'+icon('up',18),'line')+
 btn('reset',icon('undo')+'<div class="info">Reset sorting progress<small>Clear decisions only</small></div>'+icon('next',18),'line')+
 '<div class="heading"><h2>How Flick works</h2></div><p>Tap a photo to see the full frame. Swipe right to keep or left to flag. You can change your mind in Review. Android always asks before moving your selection to Trash.</p><br><p>Duplicate scans compare full photo files. Blur detection estimates sharpness, so soft backgrounds or low light can cause false positives. Screenshots are identified by file or folder name.</p><br><p>Flick has no internet permission. Sorting decisions are kept locally. Disk space may stay occupied until Android empties Trash.</p><br><small>DM Sans · SIL Open Font License</small></div>');
}
function start(list,title,remaining=false){
 if(!list.length){notify('No matching items in this library.');return}
 const unsorted=remaining?list.filter(f=>!kept.has(f.k)&&!flags.has(f.k)):list;
 deck=unsorted.length?unsorted:list;pos=0;moving=false;historyLog=[];dTitle=title;
 before=sum(flagged());
 renderDeck();
}
function card(f,under){
 if(!f)return '';
 const isVideo=f.type===2;
 return '<div class="photo '+(under?'under':'front')+'" '+(under?'aria-hidden="true"':'tabindex="0" role="button" aria-label="Open preview"')+'>'+
 photo(f.k,true,'backdrop')+photo(f.k,true,'main')+'<span class="expand">'+icon('expand',18)+'</span>'+
 (isVideo?'<span class="play">'+icon('play',26)+'</span>':'')+
 (flags.has(f.k)||kept.has(f.k)?'<span class="flagged">'+(flags.has(f.k)?'Flagged':'Kept')+'</span>':'')+
 '<div class="meta"><span><b>'+date(f.time)+'</b><small>'+(isVideo?'Video · '+dur(f.duration):f.type?'Screenshot':'Photo')+'</small></span><b style="font-size:15px">'+bytes(f.size)+'</b></div><span class="stamp left">FLAG</span><span class="stamp right">KEEP</span></div>';
}
function renderDeck(fromUndo=0){
 mode='deck';
 if(pos>=deck.length){
  layout(bar(dTitle)+empty('All caught up','You reviewed '+count(deck.length)+'. Nothing has been trashed.')+
  '<div class="bottom"><div class="counts" style="margin-bottom:22px;text-align:center"><span><b class="green">'+deck.filter(f=>kept.has(f.k)).length+'</b><small>Kept</small></span><span><b class="pink">'+deck.filter(f=>flags.has(f.k)).length+'</b><small>Flagged</small></span></div>'+
  (flags.size?btn('review','Review flagged · '+bytes(sum(flagged())),'btn'):btn('home','Back to gallery','btn'))+btn('undo',icon('undo',17)+' Undo last swipe','link')+'</div>');return;
 }
 layout(bar(dTitle,reviewChip(),(pos+1)+' of '+deck.length)+'<div id="progress" class="meter"><div style="width:'+(100*pos/deck.length)+'%"></div></div>'+
 '<div id="deck">'+card(deck[pos+1],true)+card(deck[pos],false)+'</div>'+
 '<div class="actions">'+btn('flag',icon('flag',23)+' Flag','action flag')+'<button class="round" aria-label="Undo" data-act="undo" '+(!historyLog.length?'disabled':'')+'>'+icon('undo',22)+'</button>'+btn('keep',icon('check',25,2.6)+' Keep','action')+'</div><div class="tip">'+icon('back',16)+' Left to flag &nbsp; · &nbsp; Right to keep '+icon('right',16)+'</div>');
 let front=app.querySelector('.front');
 if(fromUndo)front.animate([{transform:'translateX('+fromUndo*113+'%) rotate('+fromUndo*15+'deg)'},{transform:'none'}],{duration:300,easing:'cubic-bezier(.16,.75,.25,1)'});
 if(deck[pos+2]){let pre=new Image();pre.src='photo/'+deck[pos+2].k}
 front.onpointerdown=e=>{
  if(moving||gesture||!e.isPrimary)return;
  front.setPointerCapture(e.pointerId);
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};
  front.style.transition='none';
 };
 front.onpointermove=e=>{
  if(!gesture||gesture.id!==e.pointerId||moving)return;
  drag(front,e.clientX-gesture.x,e.clientY-gesture.y);
 };
 front.onpointerup=e=>{
  if(!gesture||gesture.id!==e.pointerId||moving)return;
  let x=e.clientX-gesture.x,y=e.clientY-gesture.y,speed=Math.abs(x)/Math.max(1,performance.now()-gesture.t);gesture=null;
  if(Math.abs(x)>front.clientWidth*.24||(Math.abs(x)>36&&speed>.55))choose(x>0?1:-1);
  else if(Math.hypot(x,y)<9)preview(deck[pos].k);
  else snap(front);
 };
 front.onpointercancel=()=>{gesture=null;if(!moving)snap(front)};
 front.onkeydown=e=>{if(e.key==='Enter')preview(deck[pos].k)};
}
function drag(front,x,y){
 let f=x/front.clientWidth;
 front.style.transform='translate3d('+x+'px,'+y*.3+'px,0) rotate('+f*19+'deg)';
 front.querySelector('.right').style.opacity=Math.min(1,Math.max(0,f*3.8));
 front.querySelector('.left').style.opacity=Math.min(1,Math.max(0,-f*3.8));
 let next=app.querySelector('.under');
 if(next){let t=Math.min(1,Math.abs(f)*1.7);next.style.transform='translateY('+(11*(1-t))+'px) scale('+(0.947+.053*t)+')';next.style.filter='brightness('+(.63+.37*t)+')'}
}
function snap(front){front.style.transition='transform .25s cubic-bezier(.2,.85,.2,1)';drag(front,0,0)}
function choose(dir){
 if(mode!=='deck'||moving||!deck[pos])return;
 const front=app.querySelector('.front');
 if(dir<0&&front.classList.contains('noImage')){
  snap(front);notify('Can’t preview this item. Keep it to skip it.');return;
 }
 moving=true;haptic();gesture=null;
 const next=app.querySelector('.under');
 if(next)next.style.transition='transform .22s ease,filter .22s ease';
 front.style.transition='transform .26s cubic-bezier(.3,.04,.65,.9)';
 drag(front,front.clientWidth*1.45*dir,-115);
 const k=deck[pos].k;
 historyLog.push({k,dir,f:flags.has(k),s:kept.has(k)});
 flags.delete(k);kept.delete(k);(dir>0?kept:flags).add(k);pos++;save();
 setTimeout(()=>{if(mode==='deck'&&moving){moving=false;renderDeck()}},270);
}
function undo(){
 if(mode!=='deck'||moving||!historyLog.length)return;
 const old=historyLog.pop();pos--;flags.delete(old.k);kept.delete(old.k);
 if(old.f)flags.add(old.k);if(old.s)kept.add(old.k);
 haptic();save();renderDeck(old.dir);
}
function tile(f,allow=true){
 let yes=flags.has(f.k);
 return '<div class="tile '+(yes?'selected':'')+'">'+btn('preview:'+f.k,photo(f.k)+'<span class="tag">'+(f.type===2?icon('play',11)+' ':'')+bytes(f.size)+'</span>','look','Preview '+date(f.time)+' '+bytes(f.size))+
 (allow?btn('toggleFlag:'+f.k,'<span>'+(yes?icon('check',18,3):'')+'</span>','mark '+(yes?'checked':''),yes?'Remove from review':'Add to review'):'')+'</div>';
}
function preview(k){
 let f=lookup.get(k);if(!f)return;
 if(f.type===2){Phone.movie(k);return}
 returnView=mode;peekKey=k;scrollY0=app.querySelector('.scroll')?.scrollTop||0;
 mode='preview';
 layout(bar(date(f.time),round('back','x','Close'),bytes(f.size))+'<div class="preview">'+photo(k,true,'fullImg')+'</div><div class="bottom">'+(returnView==='deck'?btn('back','Back to sorting','btn secondary'):btn('toggleFlag:'+k,flags.has(k)?'Remove from review':'Add to review','btn'))+'</div>');
}
function restoreView(which,y=0){
 if(which==='deck')renderDeck();
 else if(which==='review')review(y);
 else if(which==='dupes')matches(y);
 else home(y);
}
function review(y=0){
 mode='review';
 const picks=flagged();
 if(!picks.length){
  layout(bar('Review')+empty('No flags yet','Anything you flag will appear here for a final check.')+'<div class="bottom">'+btn('back','Back','btn')+'</div>');return;
 }
 const max=250;
 const batch=picks.slice(0,max);
 layout(bar('Review',btn('clear','Clear','link'))+'<div class="scroll"><div class="summary"><div class="eyebrow pink">'+picks.length+' flagged</div><div class="big">'+bytes(sum(picks))+'</div><p>Tap a check to keep an item. Tap a photo for a closer look.</p></div>'+
 (picks.length>max?'<div class="notice">Android will ask about the first '+max+' items in this batch. Review the rest afterward.</div>':'')+
 '<div class="tiles">'+picks.slice(0,reviewLimit).map(f=>tile(f)).join('')+'</div>'+
 (reviewLimit<picks.length?btn('more','Show more','link'):'')+'</div>'+
 '<div class="bottom">'+btn('trash',icon('trash',19)+' Move '+batch.length+' to Trash','btn danger')+'<small>Android will ask you to confirm.</small></div>');
 app.querySelector('.scroll').scrollTop=y;
}
function trashResult(keys,error){
 waiting=false;
 if(!keys.length){review(reviewScroll);notify(error?'Couldn’t start Trash. Refresh and try again.':'Canceled. Your files are unchanged.');return}
 const freed=sum(keys.map(k=>lookup.get(k)));
 const initial=sum(all);
 keys.forEach(k=>{flags.delete(k);kept.delete(k);lookup.delete(k)});
 save();all=all.filter(f=>lookup.has(f.k));
 stats={initial,freed,n:keys.length};
 result();
}
function result(){
 mode='result';let {initial,freed,n}=stats;
 layout(bar('Summary')+'<div class="scroll" style="display:flex;flex-direction:column"><div class="center" style="padding:20px 0"><div class="bigicon">'+icon('check',43)+'</div><h1>Moved to Trash</h1><p>'+count(n)+' · '+bytes(freed)+'</p><div class="summary" style="width:100%;text-align:left"><b>Visible library</b><div class="line">Before <b style="margin-left:auto">'+bytes(initial)+'</b></div><div class="line">After <b class="green" style="margin-left:auto">'+bytes(initial-freed)+'</b></div><p>Device storage may not free up until Android empties Trash.</p></div></div></div><div class="bottom">'+btn(flags.size?'continue':'home',flags.size?'Review remaining items':'Done','btn')+'</div>');
}
function analyze(type){
 task=type;mode='scanning';
 layout(bar(type==='duplicates'?'Duplicates':'Blurry photos')+'<div class="center"><div class="spin"></div><h2>'+(type==='duplicates'?'Checking exact matches':'Checking sharpness')+'</h2><p id="scanline">Working on your device…</p>'+btn('back','Cancel','link')+'</div>');
 Phone.analyze(type==='duplicates');
}
function scanned(result,skipped){
 if(mode!=='scanning')return;
 missed=skipped;
 if(task==='duplicates'){
  dupes=result.map(group=>group.map(k=>lookup.get(k)).filter(Boolean).sort((a,b)=>b.time-a.time)).filter(g=>g.length>1);
  dupeLimit=20;matches();
 }else{
  soft=result.map(k=>lookup.get(k)).filter(Boolean);
  mode='soft';
  layout(bar('Blurry photos')+'<div class="center"><div class="bigicon">'+icon('focus',38)+'</div><h1>'+count(soft.length,'possible match').replace('matchs','matches')+'</h1><p>Estimated from photo sharpness. Review each suggestion yourself.'+(missed?' '+missed+' unavailable.':'')+'</p></div><div class="bottom">'+btn(soft.length?'sortsoft':'home',soft.length?'Review photos':'Done','btn')+'</div>');
 }
}
function matches(y=0){
 mode='dupes';
 let groups=dupes.slice(0,dupeLimit),extra=dupes.reduce((n,g)=>n+g.length-1,0);
 layout(bar('Duplicates',reviewChip())+'<div class="scroll">'+(dupes.length?
 '<div class="summary"><span class="eyebrow green">Exact matches</span><h1 style="margin:7px 0">'+count(extra,'extra copy').replace('copys','copies')+'</h1><p>Flag the copies you don’t need. Leave at least one photo in each set.</p></div>':
 empty('No duplicates found','No exact photo matches in your current selection.'))+
 (missed?'<p>'+missed+' files could not be checked.</p>':'')+
 groups.map((g,i)=>'<div class="pair"><div class="between"><b>Set '+(i+1)+'</b><small>'+g.length+' identical · '+bytes(g[0].size)+' each</small></div><div class="tiles">'+g.map(f=>tile(f)).join('')+'</div></div>').join('')+
 (groups.length<dupes.length?btn('moreDupe','Show more sets','link'):'')+'</div>'+
 (flags.size?'<div class="bottom">'+btn('review','Review '+flags.size+' flagged','btn')+'</div>':''));
 app.querySelector('.scroll').scrollTop=y;
}
function toggleFlag(k){
 const was=flags.has(k),page=mode==='preview'?returnView:mode;
 if(!was&&(app.querySelector('.preview.noImage')||app.querySelector('.look.noImage img[src="tile/'+k+'"]'))){notify('Can’t flag this item without a preview.');return}
 if(!was&&page==='dupes'&&dupes.some(g=>g.some(f=>f.k===k)&&g.every(f=>f.k===k||flags.has(f.k)))){notify('Keep at least one photo in this set.');return}
 let y=mode==='preview'?scrollY0:app.querySelector('.scroll')?.scrollTop||0;
 if(was){flags.delete(k);kept.add(k)}else{flags.add(k);kept.delete(k)}
 haptic();save();restoreView(page,y);
}
function back(){
 if(waiting||moving)return true;
 if(mode==='home'||mode==='welcome'||mode==='loading'||mode==='error')return false;
 if(mode==='scanning')Phone.cancel();
 if(mode==='preview')restoreView(returnView,scrollY0);
 else if(mode==='review')restoreView(from);
 else if(mode==='reset')prefs();
 else home();
 return true;
}
app.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');
 if(!b||b.disabled||waiting||moving)return;
 const [a,k]=b.dataset.act.split(':');
 switch(a){
 case 'back':back();break;
 case 'home':home();break;
 case 'ask':Phone.access();break;
 case 'settings':Phone.permissions();break;
 case 'reload':Phone.reload();break;
 case 'prefs':prefs();break;
 case 'toggle':haptics=!haptics;save();haptic();prefs();break;
 case 'reset':prefs(true);break;
 case 'resetYes':flags.clear();kept.clear();save();home();notify('Sorting progress cleared.');break;
 case 'start':start(all,'Camera roll',true);break;
 case 'kept':start(all.filter(f=>kept.has(f.k)),'Kept');break;
 case 'month':start(all.filter(f=>{let d=new Date(f.time);return d.getFullYear()*12+d.getMonth()===Number(k)}),'By month',true);break;
 case 'shots':start(all.filter(f=>f.type===1),'Screenshots');break;
 case 'videos':start(all.filter(f=>f.type===2&&f.size>=videoLimit).sort((x,y)=>y.size-x.size),'Large videos');break;
 case 'duplicates':case 'blur':analyze(a);break;
 case 'sortsoft':start(soft,'Blurry photos');break;
 case 'keep':choose(1);break;
 case 'flag':choose(-1);break;
 case 'undo':undo();break;
 case 'moreDupe':dupeLimit+=20;matches(app.querySelector('.scroll').scrollTop);break;
 case 'more':reviewLimit+=90;review(app.querySelector('.scroll').scrollTop);break;
 case 'preview':preview(k);break;
 case 'toggleFlag':toggleFlag(k);break;
 case 'clear':flags.clear();save();home();notify('Flags cleared. No files changed.');break;
 case 'review':case 'continue':from=a==='continue'?'home':mode;reviewLimit=90;review();break;
 case 'trash':
    if(!flags.size)return;
    waiting=true;reviewScroll=app.querySelector('.scroll').scrollTop;
    Phone.trash(JSON.stringify([...flags].slice(0,250)));break;
 }
});
function apply(rows,level){
 grant=level;
 const previous=lookup;
 all=rows.filter(r=>/^[A-Za-z0-9_-]+$/.test(r[0])).map(([k,size,time,type,duration])=>({k,size,time,type,duration})).sort((a,b)=>b.time-a.time);
 lookup=new Map(all.map(f=>[f.k,f]));
 let changed=previous.size!==lookup.size||all.some(f=>!previous.has(f.k));
 for(let k of flags)if(!lookup.has(k))flags.delete(k);
 for(let k of kept)if(!lookup.has(k))kept.delete(k);
 save();
 if(mode==='result')return;
 if(mode==='scanning'){analyze(task);return}
 if(mode==='review'&&changed){from='home';review();return}
 if(mode==='home'||mode==='welcome'||mode==='loading'||mode==='error'||changed)home();
 else app.querySelectorAll('img').forEach(el=>{if(el.naturalWidth===0&&el.complete)el.src=el.src});
}
window.FlickApp={
 permission(){loadId++;permission()},
 denied(){denied=true;permission()},
 async load(level,revision){
   let n=++loadId;
   try{
    let response=await fetch('index?rev='+revision,{cache:'no-store'});
    let rows=await response.json();
    if(n===loadId)apply(rows,level);
   }catch(e){if(n===loadId)problem('Couldn’t load your photos.')}
 },
 progress(i,n){if($('scanline'))$('scanline').textContent=i+' of '+n+' candidates checked'},
 scanned,back,trashResult,problem
};
Phone.start();
