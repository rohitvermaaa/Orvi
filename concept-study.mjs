import {chromium} from 'playwright'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import * as L from 'lucide-react'
const folder='concepts/images'
mkdirSync(folder,{recursive:true})
const font=read('dist/assets/dm-sans-latin-wght-normal-Xz1IZZA0.woff2','base64')
const icon=(n,size=20,w=1.8)=>renderToStaticMarkup(createElement(L[n],{size,strokeWidth:w}))
const items=['Morning workout','Read 20 pages','Drink water','Meditate','Evening skincare']
const marks=['Dumbbell','BookOpen','Droplets','Flower2','Sparkles']
const meta=['3 times a week','Every day','Every day','Every day','Every day']
const colors=['#ef8557','#5fbc92','#71adef','#b698f8','#e887ac']
const names=['Horizon','Botanica','Tempo','Mochi','Grid']
const nav=(idx)=>'<footer>'+['Today','Calendar','Progress'].map((t,i)=>'<div>'+icon(['House','CalendarDays','ChartNoAxesColumn'][i],22)+'<span>'+t+'</span></div>').join('')+'</footer>'
const row=(a,b,cls='')=>'<div class="space '+cls+'">'+a+b+'</div>'
const profile=icon('CircleUserRound',23)+icon('SlidersHorizontal',20)
const plus='<b class="plus">'+icon('Plus',21)+'</b>'
const week='<div class="week">'+['M','T','W','T','F','S','S'].map((d,i)=>'<div><small>'+d+'</small><b>'+(14+i)+'</b></div>').join('')+'</div>'
const tick=i=>'<span class="tick '+(i<2?'yes':'')+'">'+(i<2?icon('Check',17,3):'')+'</span>'
const list=items.map((t,i)=>'<article style="--c:'+colors[i]+'"><div class="ico">'+icon(marks[i],24)+'</div><div class="desc"><b>'+t+'</b><small>'+meta[i]+'</small></div>'+tick(i)+'</article>').join('')
const base=`@font-face{font-family:dm;src:url(data:font/woff2;base64,${font})}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px dm;-webkit-font-smoothing:antialiased}main{height:900px;width:390px;position:relative;padding:0 22px;overflow:hidden}.space,header,.actions,.week,article,footer{display:flex;align-items:center;justify-content:space-between}header{height:79px}.brand{display:flex;align-items:center;font-size:26px;font-weight:800;letter-spacing:-1.3px;gap:7px}.actions{gap:15px}.plus,.tick,.ico{display:grid;place-items:center;flex:none}.plus{background:var(--a);color:var(--bg);border-radius:50%;width:37px;height:37px}.tick{width:28px;height:28px;border-radius:50%;border:1.6px solid color-mix(in srgb,var(--text) 27%,transparent)}.yes{background:var(--a);color:var(--bg);border:none}.week{padding:0 1px}.week div{text-align:center;width:42px;padding:10px 0;border-radius:17px}.week div:nth-child(6){color:var(--bg);background:var(--a)}.week div:nth-child(6) small{color:inherit}.week b{display:block;font-size:17px;margin-top:5px}small{display:block;color:var(--mut);font-size:13px}article{gap:14px;height:81px}.desc{flex:1}.desc b{font-size:16px;letter-spacing:-.35px;font-weight:650}.desc small{margin-top:4px}.ico{color:var(--a);width:46px;height:46px;border-radius:16px;background:var(--soft)}footer{position:absolute;bottom:0;height:78px;left:0;right:0;justify-content:space-around;border-top:1px solid var(--line);background:var(--panel)}footer div{display:grid;justify-items:center;gap:4px;min-width:70px;color:var(--mut);font-size:12px;font-weight:600}footer div:first-child{color:var(--a)}h1,h2,h3,p{margin:0}h2{font-size:22px;letter-spacing:-.8px}.head{height:67px}.caps{font-size:11px;letter-spacing:1.7px;font-weight:700;text-transform:uppercase}.bar{height:6px;background:var(--soft);border-radius:8px;overflow:hidden}.bar:before{content:'';display:block;background:var(--a);width:40%;height:100%;border-radius:inherit}`
function page(k,dark){
const colorset=[
[],[dark?'#1c241f':'#f8f6ed',dark?'#bada9a':'#426244',dark?'#283429':'#e9eddd'],
[dark?'#0c101c':'#f3f5fc',dark?'#97adff':'#344cdd',dark?'#202947':'#e1e6ff'],
[dark?'#201c31':'#f7f4ff',dark?'#c6acff':'#7546b8',dark?'#3f3554':'#ece2fb'],
[dark?'#101716':'#f7faf9',dark?'#64e1be':'#057760',dark?'#213833':'#d9f1e9']
][k]
const [bg,a,soft]=colorset
const theme='body{--bg:'+bg+';--a:'+a+';--soft:'+soft+';--panel:'+(dark?'#ffffff09':'#fff')+';--text:'+(dark?'#f6f6f1':'#1a2122')+';--mut:'+(dark?'#acb1b8':'#656a74')+';--line:'+(dark?'#ffffff1c':'#15211a18')+'}'
const header='<header><div class="brand">'+icon(['','Sprout','AudioLines','Orbit','Grid2X2'][k],26,2.3)+'Orvi</div><div class="actions">'+profile+plus+'</div></header>'
let css='',html=''
if(k===1){
let plant='<svg width="170" height="212" viewBox="0 0 170 212" style="position:absolute;overflow:visible;right:-2px;top:70px;color:var(--a)"><circle cx="103" cy="83" r="62" fill="'+(dark?'#5f513c':'#f3dfbd')+'"/><path d="M52 216Q38 136 115 38" fill="none" stroke="currentColor" stroke-width="2"/>'
for(const [x,y,r,s] of [[51,189,-68,1],[52,166,46,1.15],[58,146,-48,1.2],[65,123,58,1],[79,99,-32,1],[92,74,59,.9],[99,63,15,.92]]){
plant+='<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')"><path d="M0 0Q-35-33 0-76Q28-23 0 0" fill="currentColor" opacity=".85"/><path d="M0 0 Q-5-28 0-67 M-2-17L11-39M-3-29L-14-49" fill="none" stroke="var(--bg)" opacity=".65"/></g>'}
html='<div class="intro"><div class="caps">Saturday · Dec 19</div><h1>Today</h1><p>2 of 5 rituals complete</p><div class="bar"></div></div>'+plant+'</svg>'+week+row('<h2>Daily rituals</h2>','<small>Manage</small>','head')+list
css=`.brand,h1,h2{font-family:Georgia;font-weight:400;color:var(--a)}.brand{font-size:29px}.intro{padding-top:23px;height:205px}.caps{color:var(--a)}h1{font-size:62px;letter-spacing:-3.5px;margin:6px 0 12px}.intro p{font-size:14px}.bar{margin-top:12px;width:160px}.week{position:relative;background:var(--bg);padding-top:14px;border-top:1px solid var(--line)}.week div{border-radius:24px}h2{font-size:27px}.head{height:68px}article{height:76px;border-top:1px solid var(--line)}.ico{border-radius:50%;width:43px;height:43px}footer{background:var(--bg)}`
}
if(k===2){
html='<div class="sport"><div class="caps">SATURDAY, DEC 19</div><h1>Today</h1><p>2 / 5 completed</p><svg width="142" height="142" viewBox="0 0 150 150"><circle cx="75" cy="75" r="60" fill="none" stroke="#ffffff33" stroke-width="13"/><circle cx="75" cy="75" r="60" fill="none" stroke="#d3ff85" stroke-width="13" stroke-dasharray="150.8 380" stroke-linecap="round" transform="rotate(-90 75 75)"/><text x="75" y="84" font-size="31" letter-spacing="-1" text-anchor="middle" fill="white" font-weight="800">40%</text></svg></div>'+week+row('<h2>My habits</h2>','<small>Manage</small>','head')+list
css=`.brand svg{color:var(--a)}.sport{position:relative;overflow:hidden;color:white;background:repeating-radial-gradient(ellipse at 90% 170%,transparent 0 10px,#ffffff12 11px,transparent 12px),linear-gradient(115deg,#2139c7,#5368f7);border-radius:28px;height:181px;padding:32px 20px}.sport svg{position:absolute;right:8px;top:19px}.sport p{font-weight:550}h1{font-size:48px;letter-spacing:-3px;margin:5px 0}.week{margin-top:13px}.week div{border-radius:12px}article{background:var(--panel);padding:0 16px;margin-bottom:9px;height:73px;border-radius:20px;border:1px solid var(--line)}.ico{background:color-mix(in srgb,var(--c) 16%,var(--bg));color:color-mix(in srgb,var(--c) 77%,var(--text))}.tick{border-radius:10px}.head{height:58px}`
}
if(k===3){
const flower='<svg width="145" height="145" viewBox="-75 -75 150 150">'+Array.from({length:8},(_,i)=>'<ellipse cy="-35" rx="21" ry="28" fill="#ffd677" transform="rotate('+i*45+')"/>').join('')+'<circle r="35" fill="#fff1ba"/><g fill="#422c3d"><ellipse cx="-12" cy="-4" rx="3" ry="5"/><ellipse cx="12" cy="-4" rx="3" ry="5"/></g><path d="M-8 7Q0 16 8 7" stroke="#422c3d" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'
html='<section><p>Saturday, Dec 19</p><h1>Today</h1><b>2 of 5 complete</b>'+flower+icon('Sparkles',22)+'</section>'+week+row('<h2>My habits</h2>','<small>Manage</small>','head')+'<div class="cards">'+list+'</div>'
css=`.brand{color:var(--a)}section{position:relative;border-radius:32px;background:var(--soft);padding:24px;height:161px}section svg{position:absolute;right:7px;top:7px;transform:rotate(9deg)}section svg:last-child{right:143px;top:21px;color:var(--a)}section p{font-weight:550;font-size:14px}h1{font-size:43px;letter-spacing:-2.5px;margin:1px 0 8px}section b{background:var(--bg);color:var(--a);font-size:13px;border-radius:30px;padding:6px 12px}.week{margin-top:12px}.head{height:60px}.cards{display:grid;grid-template-columns:1fr 1fr;gap:12px}article{position:relative;display:block;height:144px;border-radius:26px;padding:17px 13px 10px 16px;background:color-mix(in srgb,var(--c) ${dark?'24':'34'}%,var(--panel))}.ico{background:none;display:flex;justify-content:start;height:44px;margin-bottom:12px}.ico svg{width:34px;height:34px;transform:rotate(-10deg)}.tick{position:absolute;top:18px;right:15px}.yes{color:var(--panel);background:var(--text)}.yes svg{color:var(--bg)}.desc b{font-size:15px}.desc small{color:inherit;opacity:.8;font-size:12px}article:last-child{grid-column:span 2;height:82px;display:flex;align-items:center}article:last-child .ico{margin:0;justify-content:center}article:last-child .tick{top:27px}.head h2{letter-spacing:-1px}`
}
if(k===4){
const data=['100101','111101','101110','010110','111011']
html='<small class="caps">SATURDAY   /   19 DEC</small>'+row('<h1>Today</h1>','<b class="percent">40%</b>')+'<div class="segments">'+('<i></i>'.repeat(5))+'</div>'+row('<small>2 habits done</small>','<small>3 remaining</small>')+row('<h2>Week overview</h2>','<span class="actions">'+icon('ChevronLeft',16)+'14 – 20 Dec'+icon('ChevronRight',16)+'</span>','head')+'<div class="matrix"><div class="days"><small>Habits</small>'+['M','T','W','T','F','S','S'].map((d,i)=>'<small>'+d+'<b>'+(14+i)+'</b></small>').join('')+'</div>'+items.map((t,i)=>'<section><div class="title">'+icon(marks[i],19)+['Workout','Read','Water','Meditate','Skincare'][i]+'</div>'+Array.from({length:7},(_,j)=>'<div class="cell '+(j===6?'future':j===5?'now':data[i][j]==1?'hit':'')+'">'+(j===5?tick(i):data[i][j]==1?icon('Check',15,2.5):'')+'</div>').join('')+'</section>').join('')+'</div>'+row('<small>Saturday · 19</small>','<small>Manage habits</small>','key')
css=`.brand svg,.percent,.title svg,.key small:last-child{color:var(--a)}.caps{margin:24px 0 5px}h1{font-size:47px;letter-spacing:-2.8px}.percent{font-size:37px;letter-spacing:-2px}.segments{display:flex;gap:5px;margin:13px 0 9px}.segments i{height:9px;border-radius:4px;flex:1;background:var(--soft)}.segments i:nth-child(-n+2){background:var(--a)}.head{margin:21px 0 3px;font-size:13px;font-weight:600}.head .actions{gap:7px}h2{font-size:19px}.days,section{display:grid;align-items:center;grid-template-columns:105px repeat(7,1fr);gap:4px;text-align:center}.days small{font-size:11px}.days small:first-child{text-align:left}.days b{display:block;font-size:13px;margin-top:4px;color:var(--text)}.days{height:54px}.days small:nth-child(7),.days small:nth-child(7) b{color:var(--a);font-weight:800}section{height:72px;border-top:1px solid var(--line)}.title{display:flex;gap:7px;align-items:center;font-weight:600;font-size:14px;letter-spacing:-.5px}.cell{border-radius:9px;display:grid;place-items:center;aspect-ratio:1;background:var(--soft)}.hit{background:color-mix(in srgb,var(--a) 23%,var(--bg));color:var(--a)}.future{background:transparent;border:1px dashed var(--line)}.now{background:none}.tick{border-radius:9px;border-color:var(--a)}.key{height:54px;border-top:1px solid var(--line)}`
}
return '<!doctype html><style>'+base+theme+css+'</style><main>'+header+html+nav(k)+'</main>'
}
import {preview} from 'vite'
const srv=await preview({configFile:false,preview:{host:'127.0.0.1',port:5197,strictPort:true}})
const b=await chromium.launch({channel:'msedge'})
try{
let gallery=''
for(let k=0;k<5;k++){
if(process.argv[2]&&Number(process.argv[2])!==k+1)continue
let pair=''
for(const mode of ['light','dark']){
const p=await b.newPage({viewport:{width:390,height:900},deviceScaleFactor:2,colorScheme:mode,reducedMotion:'reduce',serviceWorkers:'block'})
if(!k){
await p.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort())
await p.clock.setFixedTime(new Date(2026,11,19,12))
await p.goto('http://127.0.0.1:5197')
await p.waitForSelector('article',{timeout:12000})
}else await p.setContent(page(k,mode==='dark'))
await p.evaluate(()=>document.fonts.ready)
const file=(k+1)+'-'+names[k]+'-'+mode+'.png'
await p.screenshot({path:folder+'/'+file})
pair+='<a download href="images/'+file+'"><img src="images/'+file+'"></a>'
await p.close()
}
gallery+='<section><h2>0'+(k+1)+' &nbsp; '+names[k]+(k?'':' · Current')+'</h2><div>'+pair+'</div></section>'
const q=await b.newPage({viewport:{width:800,height:900}})
await q.setContent('<body style="margin:0;background:#c7c7c7;display:flex;justify-content:space-between">'+['light','dark'].map(mode=>'<img style="width:390px;height:900px" src="data:image/png;base64,'+read(folder+'/'+(k+1)+'-'+names[k]+'-'+mode+'.png','base64')+'">').join(''))
await q.screenshot({path:'concepts/'+(k+1)+'.png'})
await q.close()
}
if(!process.argv[2])write('concepts/index.html','<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Orvi · Design study</title><style>body{background:#ebeae6;color:#282a2b;font:16px system-ui;max-width:810px;margin:auto;padding:16px}div{display:flex;gap:15px}a{flex:1;min-width:0}img{width:100%;border-radius:20px}section{margin:45px 0}h2{font-size:18px}</style><h1>Orvi</h1>Light and dark · Select any screen to download it.'+gallery)
}finally{await b.close();srv.httpServer.close()}

