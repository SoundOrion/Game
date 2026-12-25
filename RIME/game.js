const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),c=canvas.getContext('2d')
let W,H,F,mode='menu',x=0,z=0,v=0,speed=13,air=0,spin=0,turn=0,best=0,enabled=false,ctx,gain,trail=[],keys={},touch=navigator.maxTouchPoints>0
try{best=+localStorage.rime||0}catch{}
const rnd=i=>{let n=Math.sin(i*137.12+11)*43758;return n-Math.floor(n)}
function poly(g,col,...pts){g.fillStyle=col;g.beginPath();for(let p of pts)g.lineTo(...p);g.closePath();g.fill()}
function dot(g,col,a,b,r){g.fillStyle=col;g.beginPath();g.arc(a,b,r,0,7);g.fill()}
let free=false,scene=0,elapsed=0,impact=0,landing=0,immune=0,night=0,dusk=0
let daily=false,dayKey='',points=0,chain=0,peak=0,windowLeft=0,closeAt=-10,feedback='',hold=0,topSpeed=0,hits=0,spins=0,clean=0,split=0,previousTime=0,scoredAt=-20,buffer=0,crashedInAir=false
const today=()=>{let d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()}
const clock=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')
function timeKey(){return 'rimeKm'+(free?'Free':'Race')}
function loadTime(){
 previousTime=0
 try{let q=JSON.parse(localStorage[timeKey()]);if(q.date===dayKey)previousTime=q.time}catch{}
}
let fast=false,first=true,wind,windGain,look=0,lean=0,focus=0,horizon=0,eye=0
function pov(){return first&&mode==='run'}
function view(on){
 first=on
 $('eyes').setAttribute('aria-pressed',String(on));$('chase').setAttribute('aria-pressed',String(!on))
 $('camera').textContent=on?'一人称':'後方'
 $('camera').setAttribute('aria-label',on?'後方視点へ切り替え':'一人称へ切り替え')
}
$('eyes').onclick=()=>view(true);$('chase').onclick=()=>view(false)
$('camera').onclick=()=>view(!first)
function lens(){
 let rush=Math.min(1,speed/45)
 focus=Math.min(W*.92,H*.95)*(1-.26*rush)
 let jumpHeight=4*air*(1-air)*(largeAir?7.5:bigAir?3.45:1.18)
 let ramp=0
 if(wild){
 let f=section(Math.floor(z/100)),t=(z%100-(f.large?24:39))/(f.large?24:9)
 if(f.type===1&&t>0&&t<1&&Math.abs(x-f.side*f.size*2.6)<(f.large?4:2.55))ramp=(f.large?4.2:1.35)*t*t
 }
 eye=1.59-.28*rush-.16*landing-.11*Math.abs(lean)+jumpHeight+ramp+(bigAir?(largeAir?4.2:1.35)*(1-air):0)+.012*Math.sin(z*1.48)
 horizon=H*(.40+.11*(slope(z)-.32)-.018*jumpHeight+.025*landing)
}
function snowfield(){
 const start=horizon+eye*focus/112,off=route(z)+x
 c.fillStyle='#dfeefa';c.fillRect(0,start,W,H)
 c.save();c.fillStyle=powder
 for(let y=Math.floor(start);y<H;y+=4){
 let depth=eye*focus/Math.max(1,y-horizon),next=eye*focus/Math.max(1,y+4-horizon)
 let scale=focus/depth,sx=scale*10/1024,sy=40/(1024*Math.max(.0001,depth-next))
 let tx=W*.5-look*focus-(off%10)*scale
 c.save();c.translate(tx,y);c.scale(sx,sy)
 let row=(z+depth)%10*1024/10
 c.translate(0,row);c.fillRect(-tx/sx-2,-row,W/sx+4,5/sy);c.restore()
 }
 c.restore()
 let haze=c.createLinearGradient(0,start,0,H)
 haze.addColorStop(0,'#e8f5fffa');haze.addColorStop(.14,'#f3faffad');haze.addColorStop(.6,'#ffffff38');haze.addColorStop(1,'#b7d9f530')
 c.fillStyle=haze;c.fillRect(0,start,W,H)
 // Grooves and snow crystals anchored to the slope.
 for(let i=Math.floor(z)+46;i>z+.1;i--){
 for(let a of [-5.3,-3.2,2.7,5.5]){
 let p=a+.45*Math.sin(i*.13+a),q=a+.45*Math.sin((i+1)*.13+a)
 poly(c,'#739ac738',project(p,i),project(q,i+1),project(q+.046,i+1),project(p+.046,i))
 poly(c,'#ffffff85',project(p+.046,i),project(q+.046,i+1),project(q+.09,i+1),project(p+.09,i))
 }
 }
 c.lineCap='round'
 for(let i=0;i<320;i++){
 let d=(rnd(i)*20-z%20+20)%20
 if(d<.6)continue
 let a=rnd(i*17+7)*17-8.5,p=project(a,z+d),q=project(a,z+d+.02+speed*.006)
 if(p[0]<0||p[0]>W||q[1]>H)continue
 c.strokeStyle=i%3?'#ffffffb8':'#7199b95c';c.lineWidth=Math.min(3,.009*p[2]);c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke()
 }
}
function glide(dt){
 let heading=(route(z+15)-route(z))/15
 look+=(heading+v*.012-look)*(1-Math.exp(-dt*6))
 lean+=(Math.max(-1,Math.min(1,v*.077+heading*.85))-lean)*(1-Math.exp(-dt*6))
}
function flying(){
 if(!pov())return
 let r=Math.max(0,(speed-16)/29)
 c.save()
 for(let i=0;i<56;i++){
 let d=((rnd(i)*14-z%14+14)%14)+.1
 let px=(rnd(i*9+8)-.5)*focus*9,py=(rnd(i*13+9)-.47)*focus*5
 let x1=W/2+px/d,y1=horizon+py/d
 if(x1<0||x1>W||y1<0||y1>H)continue
 c.strokeStyle='rgba(255,255,255,'+(.32*r)+')';c.lineWidth=1.4
 c.beginPath();c.moveTo(x1,y1);c.lineTo(W/2+px/(d+.07+speed*.006),horizon+py/(d+.07+speed*.006));c.stroke()
 }
 c.restore()
}

function info(){
 $('rules').hidden=fast
 if(fast){
 $('desc').textContent='障害物なし　自動加速・左右でターン'
 $('record').hidden=true;$('sound').style.marginLeft='auto';return
 }
 if(daily){
 dayKey=today();loadTime()
 $('desc').textContent='今日の1km　'+(free?'衝突後も続行':'衝突で終了')+(previousTime?'　自己ベスト '+clock(previousTime):'')
 }else $('desc').textContent=free?'ぶつかっても減速だけで続行':'衝突で終了・自己ベストに挑戦'
 $('record').hidden=free||daily
 $('sound').style.marginLeft=free||daily?'auto':''
}
let high=0,statId='',displayed=''
function savePoints(){
 if(demoState)return
 if(points<=high)return
 high=points
 try{localStorage[statId]=String(high)}catch{}
}
function newStats(){
 points=chain=peak=windowLeft=hold=hits=spins=clean=split=buffer=0
 closeAt=scoredAt=-20;topSpeed=13;feedback='';crashedInAir=false
}
function flash(txt,len=1){feedback=txt;hold=len}
function score(label,amount){
 if(immune>0||impact>0)return
 chain=Math.min(5,chain+1);peak=Math.max(chain,peak);windowLeft=5
 points+=amount*chain
 flash(label+'　+'+(amount*chain).toLocaleString())
 beep(440+85*chain)
}
function collision(){
 hits++;chain=windowLeft=hold=0;clean=z;crashedInAir=!!air
}
function result(reason,won=false){
 savePoints()
 let record=false
 if(daily&&won){
 record=!previousTime||elapsed<previousTime
 if(record){previousTime=elapsed;try{localStorage[timeKey()]=JSON.stringify({date:dayKey,time:elapsed})}catch{}}
 }else if(!daily&&!free){
 record=Math.floor(z)>best;best=Math.max(best,Math.floor(z))
 try{localStorage[wild?'rimeWild':'rime']=best}catch{}
 }
 let metric=won?clock(elapsed):Math.floor(z)+' m'
 let line=daily?(previousTime?'今日のベスト '+clock(previousTime):'残り '+Math.ceil(1000-z)+' m'):'最長 '+best.toLocaleString()+' m'
 panel('over',metric,(record?'自己ベスト更新！　':'')+reason+'<br>'+line+'<br>'+summary(), '同じコースで再挑戦')
 if(won){beep(659);setTimeout(()=>beep(830),140);setTimeout(()=>beep(988),280)}else beep(78)
}
function summary(){
 if(fast)return '高速滑走　'+clock(elapsed)+'<br>最高 '+Math.round(topSpeed*3.6)+' km/h'
 return '<b>'+points.toLocaleString()+' pt　最大 ×'+peak+'</b>ベストスコア '+high.toLocaleString()+' pt<br>最高 '+Math.round(topSpeed*3.6)+' km/h　回転 '+spins+' 回　衝突・転落 '+hits+' 回'
}
function scoring(dt,before,list,landed){
 hold=Math.max(0,hold-dt);windowLeft=Math.max(0,windowLeft-dt)
 if(!windowLeft)chain=0
 topSpeed=Math.max(topSpeed,speed)
 if(!immune&&!impact){
 if(landed&&!crashedInAir){
 if(landed.large){if(landed.rot)spins++;score(landed.rot?'LARGE HILL 360°':'LARGE HILL',landed.rot?600:350)}
  else if(landed.rot){spins++;score(landed.big?'BIG 360°':'360°',landed.big?300:160)}
 else if(landed.big)score('BIG AIR',120)
 }
 for(let [a,b,r,stone] of list){
 if(Math.abs(a)>8.6||b+.72<=before||b+.72>z||z-closeAt<5)continue
 let margin=Math.abs(a-x)-(stone?1.12:.74)
 if(air&&stone&&margin<0){closeAt=z;score('岩越え',80);break}
 if(!air&&margin>0&&margin<.72&&speed>9){closeAt=z;score('ギリギリ回避',100);break}
 }
 if(z-clean>=100){clean+=100;score('無傷で100 m',50)}
 }
 if(daily&&Math.floor(z/250)>split&&z<1000){split++;flash(split*250+' m　'+clock(elapsed),1.5)}
}
function hud(){
 if(fast){
 $('telemetry').innerHTML='<small>DOWNHILL</small>'+Math.floor(z).toLocaleString()+' <em>m</em>'
 $('trick').textContent=''
 $('hud').innerHTML=Math.round(speed*3.6)+' <em>km/h</em><small>↘ '+Math.round(Math.atan(slope(z))*180/Math.PI)+'°</small>'+guide()
 return
 }
 $('trick').textContent=impact>0?'減速':hold>0?feedback:spin?'360°':''
 let text='<small>'+(daily?'1 KM  /  '+clock(elapsed):free?'FREE RUN':'CHALLENGE')+'</small>'+points.toLocaleString()+' <em>PT</em>'+(chain?' <b>×'+chain+'</b>':'')+'<i style="width:'+windowLeft*20+'%"></i>'
 if(text!==displayed){$('telemetry').innerHTML=text;displayed=text}
 let left=1000-z
 let h=(daily?'<em>残り </em>'+Math.ceil(left):Math.floor(z))+' m<small>'+Math.round(speed*3.6)+' KM/H　↘ '+Math.round(Math.atan(slope(z))*180/Math.PI)+'°</small>'+(daily&&left<65?'<span id="notice">FINISH</span>':guide())
 if($('hud').innerHTML!==h)$('hud').innerHTML=h
}
function radar(list){
 let w=Math.min(W<540?72:105,H*.22),h=w*1.36,range=58
 c.save();c.translate(W-w-14,Math.max(70,H*.16));c.scale(w/100,h/136)
 c.fillStyle='rgba(6,25,47,.63)';c.beginPath();c.roundRect(0,0,100,136,14);c.fill()
 const point=(a,d)=>[50+(a+route(z+d)-route(z)) * 2.35,119-d*1.82]
 for(let d=range;d>0;d--){
 let l=-edge(z+d,-1),r=edge(z+d,1),m=-edge(z+d-1,-1),n=edge(z+d-1,1)
 poly(c,'#dcebf5',point(l,d),point(r,d),point(n,d-1),point(m,d-1))
 if(r<7.6||l>-7.6)dot(c,'#ff663a',...point(r<7.6?r:l,d),1.7)
 }
 for(let [a,b,r,stone] of list)if(Math.abs(a)<8.5&&b>=z&&b-z<range)dot(c,stone?'#425578':'#0c5859',...point(a,b-z),stone?2.65:2)
 for(let i=Math.floor(z/100);wild&&i<=Math.floor((z+range)/100);i++){
 let f=section(i),d=i*100+48-z
 if(f.type===1&&d>=0&&d<range){let [px,py]=point(f.side*f.size*2.6,d);c.fillStyle=f.large?'#8b42e8':'#038be4';c.fillRect(px-(f.large?9:6),py,f.large?18:12,6)}
 }
 if(daily&&1000-z<range){let [px,py]=point(0,1000-z);c.fillStyle='#111';c.fillRect(px-17,py,34,3)}
 let [px,py]=point(x,0)
 dot(c,'#fff',px,py,6);poly(c,'#ff4c1c',[px,py-7],[px-5,py+4],[px+5,py+4]);c.restore()
}
function finishLine(){
 if(!daily||z<920)return
 let [a,b,q]=project(0,1000)
 c.fillStyle='#133351'
 for(let s of [-1,1])c.fillRect(a+s*7*q,b-4.6*q,.13*q,4.6*q)
 for(let j=0;j<2;j++)for(let i=0;i<28;i++){
 c.fillStyle=(i+j)%2?'#fcfcfc':'#12253d'
 c.fillRect(a+(i*.5-7)*q,b+(j*.5-4.6)*q,.51*q,.51*q)
 }
 c.fillStyle='#ff5124';c.fillRect(a-3*q,b-4.65*q,6*q,1.1*q)
 c.fillStyle='white';c.textAlign='center';c.font='bold '+(.9*q)+'px Arial';c.fillText('FINISH',a,b-3.78*q)
}
function choose(f,s){
 free=f;scene=s
 ;['race','free','auto','day','dusk','night'].forEach((id,i)=>$(id).setAttribute('aria-pressed',i<2?String(i===Number(f)):String(i-2===s)))
 info()
}
$('free').onclick=()=>choose(true,scene)
$('race').onclick=()=>choose(false,scene)
;['auto','day','dusk','night'].forEach((id,i)=>$(id).onclick=()=>choose(free,i))
const photos={},assets=['alpine','powder','fir','rock','rider']
let ready=false,shadow=[],pine=[],powder
function sprite(src,sx,sw,height){
 let image=document.createElement('canvas')
 image.width=sw;image.height=height
 image.getContext('2d').drawImage(src,sx,0,sw,height,0,0,sw,height)
 return image
}
function prepare(){
 pine=[[46,390],[460,587],[1088,430]].map(([a,w])=>sprite(photos.fir,a,w,1024))
 shadow=[...pine,photos.rider].map(p=>{
 let s=sprite(p,0,p.width,p.height),g=s.getContext('2d')
 g.globalCompositeOperation='source-in';g.fillStyle='#294673';g.fillRect(0,0,s.width,s.height);return s
 })
 let tex=document.createElement('canvas');tex.width=tex.height=1024
 let g=tex.getContext('2d')
 for(let i of [-1,1])for(let j of [-1,1]){
 g.setTransform(i,0,0,j,512,512);g.drawImage(photos.powder,0,0,512,512)
 }
 powder=c.createPattern(tex,'repeat');ready=true
 $('start').disabled=false;$('start').firstChild.textContent='滑走スタート '
}
function light(){
 let phase=elapsed/24%4,idx=Math.floor(phase),mix=Math.min(1,Math.max(0,(phase-idx-.52)/.48))
 mix=mix*mix*(3-2*mix)
 let src=scene?scene-1:[0,1,2,1][idx],dst=scene?src:[1,2,1,0][idx]
 night=(src===2?1-mix:0)+(dst===2?mix:0);dusk=(src===1?1-mix:0)+(dst===1?mix:0)
 let w=pov()?Math.max(W*1.32,H*1.57):Math.max(W*1.1,H*1.42),h=w*809/1942
 let offset=Math.min(0,project(x,z+70)[1]-h*.81)
 c.fillStyle='#c0d7e7';c.fillRect(0,0,W,H);c.drawImage(photos.alpine,(W-w)/2+(pov()?-Math.max(-.15*w,Math.min(.15*w,look*focus*.6)):-x*F*.003+v*F*.0018),offset,w,h)
}
function lighting(){
 c.save()
 if(dusk>0){
 c.globalCompositeOperation='multiply'
 let sunset=c.createLinearGradient(0,0,0,H)
 for(let [a,b] of [[0,'#9b759b'],[.23,'#ff9666'],[.42,'#ffd082'],[.68,'#edb7a7'],[1,'#9f90ae']])sunset.addColorStop(a,b)
 c.globalAlpha=dusk;c.fillStyle=sunset;c.fillRect(0,0,W,H)
 c.globalCompositeOperation='screen'
 let sun=c.createRadialGradient(W*.78,H*.26,0,W*.78,H*.26,F*.54)
 sun.addColorStop(0,'#ffb24f');sun.addColorStop(.36,'#f460324c');sun.addColorStop(1,'#ff805000')
 c.fillStyle=sun;c.fillRect(0,0,W,H)
 }
 if(night>0){
 c.globalAlpha=night;c.globalCompositeOperation='multiply'
 let low=c.createLinearGradient(0,0,0,H)
 low.addColorStop(0,'#07112e');low.addColorStop(.36,'#294879');low.addColorStop(1,'#7197be')
 c.fillStyle=low;c.fillRect(0,0,W,H);c.globalCompositeOperation='screen'
 for(let i=0;i<185;i++)dot(c,i%4?'#ffffff87':'#fff',W*rnd(i),H*.16*rnd(i+13),rnd(i*4)+.23)
 let a=W*.74,b=H*.113,r=Math.min(F*.025,H*.029)
 let halo=c.createRadialGradient(a,b,r*.6,a,b,r*6);halo.addColorStop(0,'#aadbff');halo.addColorStop(1,'#96ccff00')
 dot(c,halo,a,b,r*6);dot(c,'#e6f3ff',a,b,r)
 }
 c.restore()
 let frame=c.createRadialGradient(W*.5,H*.47,F*.26,W*.5,H*.45,Math.hypot(W,H)*.6)
 frame.addColorStop(0,'#112c4100');frame.addColorStop(1,'#0a244954');c.fillStyle=frame;c.fillRect(0,0,W,H)
}
function resize(){
 W=innerWidth;H=innerHeight;F=Math.min(H*.93,W*1.12);let d=Math.min(touch?1.5:2,devicePixelRatio,Math.sqrt(2800000/(W*H)))
 canvas.width=W*d;canvas.height=H*d;c.setTransform(d,0,0,d,0,0)

 $('hint').textContent=touch?'◀ ▶ ターン　 加速・減速は長押し　 JUMP':'←  →  ターン　 ↑ 加速　 ↓ 減速　 SPACE  ジャンプ　　 P  一時停止'
}
onresize=resize;resize();choose(false,0)
// Vertical drop in metres, integrated from the course gradient.
function drop(s){return .34*s-5.1*Math.cos(s/31)+.78*Math.sin(s/15)}
function slope(s){return .34+5.1/31*Math.sin(s/31)+.052*Math.cos(s/15)}
// Each 600 m pack contains all six features, in a seeded order.
let wild=true,seed=1,sections=new Map(),bigAir=false,largeAir=false
const kinds=['カーブ','ジャンプ台','崖沿い','S字','岩の分岐','スラローム']
function section(i){
 if(!sections.has(i)){
 let group=Math.floor(i/6),order=[0,1,2,3,4,5]
 for(let j=5;j>0;j--){
 let k=Math.floor(rnd(seed+group*97+j)*(j+1))
 ;[order[j],order[k]]=[order[k],order[j]]
 }
 for(let j=0;j<6;j++){
 let n=group*6+j
 sections.set(n,{i:n,type:fast?[0,1,3,0,1,3][order[j]]:order[j],side:rnd(seed+n*19+21)<.5?1:-1,large:rnd(seed+n*73+941)<.35,size:rnd(seed+n*37+812)})
 }
 }
 return sections.get(i)
}
function course(on,km=false,flow=false){
 fast=flow;sections.clear()
 $('fast').setAttribute('aria-pressed',String(flow))
 daily=km;info();$('daily').setAttribute('aria-pressed',String(km))
 wild=on
 $('wild').setAttribute('aria-pressed',String(on&&!km&&!flow));$('practice').setAttribute('aria-pressed',String(!on))
 best=0;try{best=Number(localStorage[on?'rimeWild':'rime'])||0}catch{}
 $('best').textContent=best.toLocaleString()+' m'
}
$('daily').onclick=()=>course(true,true)
$('wild').onclick=()=>course(true)
$('practice').onclick=()=>course(false)
$('fast').onclick=()=>{course(true,false,true);view(true)}
view(true);course(true,false,true)
function route(b){
 if(!wild||b<=0)return 0
 let f=section(Math.floor(b/100)),t=b%100/100
 let amount=fast?[7.7,1.1,0,3.4][f.type]:[9.2+f.size*2,1.4,3,5,1,2][f.type]
 return f.side*amount*Math.sin(Math.PI*t)**2*(f.type===3?Math.sin(2*Math.PI*t)*1.6:1)
}
function edge(b,side){
 if(!wild||b<0)return 7.6
 let f=section(Math.floor(b/100)),t=b%100
 if(f.type===2&&f.side===side){
 let k=Math.max(0,Math.min(1,(t-12)/23,(88-t)/23))
 return 7.6-(6.2+f.size*2.5)*k*k*(3-2*k)
 }
 return 7.6
}
function outline(){
 // Project the same course boundaries used by the collision checks.
 for(let side of [-1,1]){
 // Clip the valley once per exposed ledge.
 for(let i=Math.max(0,Math.floor((z-4)/100));i<=Math.floor((z+76)/100);i++){
 let f=section(i)
 if(f.type!==2||f.side!==side)continue
 let first=Math.max(i*100+12,Math.floor(z)-3),last=Math.min(i*100+88,Math.floor(z)+76)
 if(first>=last)continue
 c.save();c.beginPath()
 for(let b=first;b<=last;b++){
 let p=project(side*edge(b,side),b)
 c.lineTo(p[0],p[1])
 }
 let end=side>0?W+2:-2
 c.lineTo(end,project(7.6*side,last)[1]-H*.018)
 c.lineTo(end,project(7.6*side,first)[1]+H*.12)
 c.closePath();c.clip()
 c.drawImage(photos.alpine,0,H*.09,W,H*1.16)
 c.fillStyle='#18365866';c.fillRect(0,0,W,H);c.restore()
 }
 let prev=null
 for(let b=Math.floor(z)+76;b>z-4;b--){
 let width=edge(b,side),p=project(side*width,b),u=p[2]
 if(prev){
 let [a,y,q]=prev
 poly(c,'#527aab44',p,prev,[a+side*q*.7,y],[p[0]+side*u*.7,p[1]])
 if(width<7.6||edge(b+1,side)<7.6){
 poly(c,'#263854',p,prev,[a+side*.42*q,y+.29*q],[p[0]+side*.42*u,p[1]+.29*u])
 }
 poly(c,width<7.6?'#ff5427':'#358cc3aa',p,prev,[a-side*q*.12,y],[p[0]-side*u*.12,p[1]])
 }
 if(b%6===0&&b>z-3){
 let [px,py]=p
 c.fillStyle='#29435c';c.fillRect(px,py-u*1.3,Math.max(1,.05*u),1.3*u)
 poly(c,width<7.6?'#ff4d1c':'#0986bf',[px,py-u*1.3],[px+side*u*.52,py-u*1.14],[px,py-u*.94])
 }
 prev=p
 }
 }
 for(let n=Math.floor((z+76)/100);n>=Math.floor((z-6)/100);n--){
 let f=section(n),b=n*100+48
 if(f.type!==1||b<z-1||b>z+76)continue
 let a=f.side*f.size*2.6
 let len=f.large?24:9,w=f.large?4:2.55,col=f.large?'#8b42e8':'#1379b8'
  let point=(l,t)=>project(a+l,b-len+len*t,(f.large?4.2:1.35)*t*t)
 for(let j=11;j>=0;j--){
 let t=j/12,k=(j+1)/12
 if(b-len+len*t<z-1)continue
 poly(c,j===11?(f.large?'#b54cff':'#e65021'):j%2?'#edf7ff':'#deedfa',point(-w,t),point(w,t),point(w,k),point(-w,k))
 for(let s of [-1,1])poly(c,col,point(s*w,t),point(s*(w-.2),t),point(s*(w-.2),k),point(s*w,k))
 }
 for(let t of [.36,.62,.86])if(b-len+len*(t-.11)>z-1)
 poly(c,col,point(-1.4,t-.06),point(0,t+.05),point(1.4,t-.06),point(1.4,t-.11),point(0,t),point(-1.4,t-.11))
 }
}
function guide(){
 if(!wild)return ''
 if(largeAir)return '<span id="notice">LARGE HILL / SUPER AIR</span>'
 let f=section(Math.floor((z+14)/100)),s=f.side>0?'右':'左',t=z-f.i*100
 let label=[s+'カーブ', (f.large?'ラージヒル ':'ジャンプ台 ')+(f.size<.38?'中央':s),s+'に崖',s+'から S字','岩を左右に回避','スラローム'][f.type]
 let ahead=[13,48,24,12,44,27][f.type]-t
 if(f.type===1&&t>48&&!bigAir)label='着地区間'
 return '<span id="notice">'+(f.type===1&&bigAir?'BIG AIR':label+(ahead>0?'　'+Math.ceil(ahead)+' m':''))+'</span>'
}
function finish(reason){collision();result(reason)}
function features(before){
 let f=section(Math.floor(z/100)),lip=f.i*100+48
 if(fast){
 let dt=(z-before)/speed
 if(Math.abs(v)<1&&!air)x*=Math.exp(-dt*.5)
 x=Math.max(-6.35,Math.min(6.35,x))
 }else x-=route(z)-route(before)
 if(f.type===1&&before<lip&&z>=lip&&!air&&Math.abs(x-f.side*f.size*2.6)<(f.large?4:2.55)){
 crashedInAir=false;bigAir=true;largeAir=f.large;air=.001;spin=0;turn=0;beep(620)
 }
 for(let side of [-1,1]){
 let e=edge(z,side)
 if(e<7.6&&x*side>e&&!air){
 if(!free){finish('崖から転落しました');return}
 collision();x=side*(e-3);v=-side*3;impact=1;immune=1.5;speed=Math.max(4,speed*.45);beep(82)
 }
 }
 if(Math.abs(x)>7.55){x=Math.sign(x)*7.55;speed=Math.max(4,speed*.94);v=-Math.sign(x)*2}
}

function bank(a,b){return Math.max(0,Math.abs(a)-7)**1.32*(.15+.06*Math.sin(b*.09+a*.13))}
function project(a,b,h=0){
 if(pov()){
 let d=Math.max(.38,b-z+.38),u=focus/d
 return [W*.5+(a-x+route(b)-route(z)-look*d)*u,horizon+(eye-h)*u,u]
 }
 let d=b-z,q=1/(d+6),g=slope(z)
 let rise=drop(b)-drop(z)-g*d+bank(x,z)-bank(a,b)
 if(wild)rise*=.34
 return [W/2+(a-x+route(b)-route(z)+v*.08)*F*q,H*(.669+(rise*.37-d*(.264+.19*(g-.34)))*q)-h*F*q,F*q]
}
function terrain(){
 if(pov()){snowfield();if(wild)outline();return}
 
 let start=project(x,z+70)[1]
 c.save();c.beginPath();c.moveTo(0,H)
 for(let j=0;j<=60;j++){
 let f=j/60;c.lineTo(W*f,start-H*.033*(f-.5)**2+H*.004*Math.sin(f*11+z*.014))
 }
 c.lineTo(W,H);c.clip();start-=H*.017
 c.fillStyle='#d5e3f2';c.fillRect(0,start,W,H-start)
 // Sample the snow in world space along each projected contour.
 c.save();c.fillStyle=powder

 for(let y=Math.floor(start);y<H+6;){
 let step=y<H*.58?3:touch?6:4
 let d=Math.max(-3.6,Math.min(90,1.62/(Math.max(.018,y/H-.399))-6))
 let scale=F/(d+6),sz=scale*18/1024
 let dz=Math.max(.015,1.62*step/H/Math.pow(Math.max(.018,y/H-.399),2))
 let sy=step*18/(dz*1024),tx=W*.5+(-x+v*.08)*scale
 c.save();c.translate(tx,y);c.scale(sz,sy)
 c.translate(0,(z+d)%18*1024/18)
 c.fillRect(-tx/sz-1,-(z+d)%18*1024/18,(W+2)/sz,(step+1)/sy)
 c.restore();y+=step
 }
 c.restore()
 let fog=c.createLinearGradient(0,start,0,H)
 fog.addColorStop(0,'#deeaf6ef');fog.addColorStop(.19,'#eff6ffd0');fog.addColorStop(.66,'#f9fdff69');fog.addColorStop(1,'#dceaff24')
 c.fillStyle=fog;c.fillRect(0,start,W,H-start)
 c.restore()
 if(wild){outline();return}
 for(let i=Math.floor(z/12)+6;i>=Math.floor(z/12);i--){
 let b=i*12
 if(b<z-3)continue
 for(let side of [-1,1]){
 let a=side*(7.6+.37*Math.sin(b/10)),[px,py,u]=project(a,b)
 if(px<-u||px>W+u)continue
 c.fillStyle='#465369';c.fillRect(px,py-u*.91,.044*u,u*.91)
 c.fillStyle='#fa5320';c.fillRect(px,py-u,.052*u,u*.32)
 }}
}
function contact(a,b,w,h,opacity){
 c.save();c.translate(a,b);c.scale(w,h)
 let blur=c.createRadialGradient(0,0,0,0,0,1)
 blur.addColorStop(0,'#142b4f');blur.addColorStop(1,'#12376700')
 c.globalAlpha*=opacity;dot(c,blur,0,0,1);c.restore()
}
function variety(l,d){return Math.floor(rnd(l*17+d)*3)}
function cast(list){
 for(let [l,d,r,stone] of list){
 if(d<z-(pov()?0:3)||d>z+45)continue
 let [a,b,q]=project(l,d),u=q*r
 if(a<-u||a>W+u*2)continue
 contact(a,b,u*(stone?1.32:.31),u*(stone?.22:.044),.52)
 if(stone)continue
 c.save();c.translate(a,b);c.transform(1,0,.87+dusk*.6,-.144,0,0)
 c.globalAlpha=.19*Math.min(1,(z+45-d)/20)
 c.drawImage(shadow[variety(l,d)],-.23*u,-u,.46*u,u)
 c.restore()
 }}
function rider(t){
 let [a,b]=project(x,z)
 let lift=largeAir?(1.5+5.5*air)*(1-air):bigAir?(.85+3.7*air)*(1-air):4*air*(1-air),u=Math.min(H*(mode==="run"?.219:.265),W*.41)
 if(wild&&!air){
 let f=section(Math.floor(z/100)),t=(z%100-(f.large?24:39))/(f.large?24:9)
 if(f.type===1&&t>0&&t<1&&Math.abs(x-f.side*f.size*2.6)<(f.large?4:2.55))lift=(f.large?1.5:.85)*t*t
 }
 let phase=(air-turn)/(1-turn),rot=spin*2*Math.PI*phase*phase*(3-2*phase)
 c.save();c.translate(a,b);c.transform(1,-.13,.86+dusk*.45,-.34,0,0)
 c.globalAlpha=Math.max(0,.26-lift*.12);c.drawImage(shadow[3],-u*.5,-u*(.92+lift*.4),u,u);c.restore()
 c.save();c.translate(a,b);c.rotate(-.23+.023*v)
 contact(-u*.05,-u*.025,u*.56,u*.05,Math.max(0,.7-lift*.64));c.restore()
 c.save();c.translate(a,b+u*.075-H*.17*lift+impact*u*.05)
 c.rotate(.023*v+.08*impact*Math.sin(t*.043)+.02*Math.sin(z*.38))
 c.scale(Math.cos(rot)*.84+.16*Math.sign(Math.cos(rot)),1-landing*.1-lift*.07)
 c.drawImage(photos.rider,-u*.50,-u,u,u)
 c.restore()
}
function objects(){
 let list=[]
 for(let i=Math.floor(z/3)-2;i<z/3+32;i++){
 let b=i*3
 for(let j of [-1,1]){
 if(wild&&edge(b,j)<7.6)continue
 let a=j*(9+8*rnd(i*j+8+(wild?seed:0)))
 if(i===3&&!fast)a=j*7.9
 list.push([a,b,3+5*rnd(i*7+j),false],[j*(16+12*rnd(i+j)),b+1,8,false])
 }
 if(fast)continue
 if(wild){
 if(b<18)continue
 let f=section(Math.floor(b/100)),d=b%100
 if(f.type===4&&d>=43&&d<55){
 list.push([0,b,1.18,true])
 if(d>=46&&d<=51)list.push([-1.6,b,.98,true],[1.6,b,.98,true])
 }else if(f.type===5&&[9,14,19,24].includes(Math.floor(d/3))){
 let sign=f.side*(Math.floor(d/3)%2?1:-1)
 for(let k=0;k<3;k++)list.push([sign*(k*2.25+.4),b,k===1?3:.94,k!==1])
 }else if(f.type===1&&!f.large&&d>38&&d<43){
 list.push([f.side*f.size*2.6-3.6,b,.81,true],[f.side*f.size*2.6+3.6,b,.81,true])
 }else if(f.type!==1&&f.type!==5&&i%5===0){
 let side=f.type===2?-f.side:rnd(i+seed)<.5?1:-1
 let stone=rnd(i+seed+47)<.6
 list.push([side*(4.3+2.1*rnd(i+seed+23)),b,stone?.93:3.8,stone])
 }
 continue
 }
 if(i>=5&&i%2===1)list.push([(rnd(i+100)-.5)*17,b,rnd(i)<.42?.92:3.7,rnd(i)<.42])
 }
 return daily?list.filter(o=>o[1]<985||Math.abs(o[0])>8.5):list
}
function draw(t){
 if(!ready)return
 if(pov())lens()
 let angle=pov()?-lean*.093:-v*.004+impact*.025*Math.sin(t*.064)
 let scale=Math.cos(angle)+Math.abs(Math.sin(angle))*Math.max(W/H,H/W)
 c.save();c.translate(W/2,H/2);c.rotate(angle);c.scale(scale,scale);c.translate(-W/2,-H/2)
 light();terrain()
 let list=objects().reverse();if(mode==='run')finishLine()
 cast(list)
 if(!pov())for(let i=1;i<trail.length;i++){
 let [a,b]=trail[i-1],[e,f]=trail[i];if(b<z-4||f-b>1.4)continue
 if(photos.rider.assetPath?.includes('/ski/')){
 for(let j of [-.19,.19])poly(c,'#91bbdeaa',project(a+j-.05,b),project(a+j+.05,b),project(e+j+.05,f),project(e+j-.05,f))
 }else poly(c,'#aacfea99',project(a-.13,b),project(a+.13,b),project(e+.13,f),project(e-.13,f))
 }
 let drawn=pov()
 for(let [l,d,r,stone] of list){
 if(d<z&&!drawn){rider(t);drawn=true}
 if(d<=z-(pov()?0:2.5))continue
 let [a,b,u]=project(l,d);u*=r
 if(a+u*1.2<0||a-u*1.2>W)continue
 c.globalAlpha=Math.min(1,(d-z+2.5)/2.5,Math.max(0,1-(d-z-12)/74))*(immune>0&&Math.abs(l-x)<2.8&&d<z+2?.08:1)
 if(stone)c.drawImage(photos.rock,a-u*1.14,b-u*.93,u*2.28,u*1.14)
 else{
 let k=variety(l,d),w=u*[.39,.57,.42][k]
 c.drawImage(pine[k],a-w*.5,b-u*.982,w,u)
 }
 if(night>0&&d>z+2&&d<z+62&&Math.abs(l)>8){
 c.globalAlpha*=night*.75;let glow=c.createRadialGradient(a,b,0,a,b,u*.38)
 glow.addColorStop(0,'#ffdf99');glow.addColorStop(1,'#ffa64d00')
 dot(c,glow,a,b,.38*u);dot(c,'#fff8ce',a,b,.014*u)
 }
 c.globalAlpha=1
 }
 if(!drawn)rider(t)
 let [a,b]=project(x,z)
 if(!air&&!pov())for(let i=0;i<30+speed+Math.abs(v)*5+landing*80;i++){
 let f=(rnd(i)+t*(mode==='menu'?.0012:.0018))%1
 dot(c,'#ffffffce',a+F*((rnd(i+12)-.5)*.2-v*.012)*f,b+F*(f*.11-Math.sin(f*3.14)*rnd(i+2)*.086),F*(1-f)*(.002+.00015*Math.abs(v)+landing*.004))
 }
 flying();c.restore();lighting()
 if(mode==='run'&&!fast)radar(list)
 for(let i=0;i<35;i++)dot(c,'#fff9',(W*rnd(i)+t*.009)%W,(H*rnd(i*5)+t*(.013+.014*rnd(i)))%H,1+rnd(i))
}
function audio(){
 if(!enabled||typeof AudioContext==="undefined")return
 if(!ctx){
 ctx=new AudioContext();gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination)
 let buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 let src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();src.buffer=buf;src.loop=true;filter.frequency.value=850;
 wind=ctx.createBiquadFilter();wind.type='lowpass';wind.frequency.value=320
 windGain=ctx.createGain();windGain.gain.value=0;src.connect(wind);wind.connect(windGain);windGain.connect(ctx.destination);src.connect(filter);filter.connect(gain);src.start()
 }ctx.resume()
}
function beep(hz){
 if(!ctx||!enabled)return
 let o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=hz;g.gain.value=.11;g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.31);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.32)
}
$('sound').onclick=()=>{enabled=!enabled;audio();beep(620);$('wave').setAttribute('d',enabled?'M17 8q4 4 0 8m3-11q6 7 0 14':'M17 9l5 6m0-6-5 6')}
let demoState=null
$('demo').onclick=()=>{
 if(!ready||mode!=='menu')return
 demoState={wild,daily,fast,first}
 course(true,false,true);start()
}
$('stopDemo').onclick=()=>reset('menu')
function show(m){
 $('demo').hidden=m!=='menu';$('stopDemo').hidden=!demoState||m!=='run'

 mode=m;keys={};$('camera').hidden=m!=='run';$('telemetry').hidden=m!=='run';$('logo').hidden=m==='run'
 $('record').hidden=m!=='menu'||free||daily
 $('next').hidden=!wild||daily||m!=='over'
 $('restart').hidden=m!=='pause'
 $('sound').style.marginLeft=(free||daily||m!=='menu')?'auto':''
 if(m==='menu')info()
 if(m==='run')hud()
 $('best').textContent=best.toLocaleString()+' m'
 for(let id of ['title','bottom','help'])$(id).hidden=m!='menu'
 for(let id of ['hud','pause','pad'])$(id).hidden=m!='run'||id=='pad'&&(!touch||!!demoState)
 $('panel').hidden=m=='menu'||m=='run';$('trick').textContent=''
 if(gain){gain.gain.value=0;windGain.gain.cancelScheduledValues(ctx.currentTime);windGain.gain.value=0}
}
function reset(m,retry=false){
 savePoints();newStats()
 if(m==='menu'&&demoState){
 const prev=demoState;demoState=null;course(prev.wild,prev.daily,prev.fast);view(prev.first)
 }
 if(m==='run'&&wild){
 if(!retry){if(daily){dayKey=today();loadTime()}seed=daily?dayKey:Math.floor(Math.random()*10000000)}
 sections.clear()
 }
 statId='rimePts'+(daily?'Daily':wild?'Wild':'Practice')+(free?'Free':'Race')
 high=0;try{high=Number(localStorage[statId])||0}catch{}
 look=lean=0;bigAir=largeAir=false;turn=0;elapsed=landing=impact=immune=0;x=z=v=air=spin=0;speed=fast?19:13;trail=[];show(m)}
function start(retry=false){if(!ready)return;reset('run',retry===true);audio();beep(440)}
function panel(m,title,info,label){
 show(m);document.querySelector('h2').textContent=title;document.querySelector('p').innerHTML=info;$('ok').textContent=label
}
function pause(){savePoints();if(mode=='run')panel('pause','一時停止',Math.floor(z)+' m 滑走中<br>'+summary(),'再開する');else if(mode=='pause')show('run')}
$('start').onclick=start;$('pause').onclick=pause;$('home').onclick=()=>reset('menu')
$('next').onclick=()=>start()
$('restart').onclick=()=>start(true)
$('ok').onclick=()=>mode=='pause'?show('run'):start(mode==='over')
$('help').onclick=()=>panel('help','遊び方','高速滑走は障害物なし。視点は C キーか右上のボタンで変更。<br>左右でターン、↑で加速、↓で減速。<br>Space / JUMP で岩を跳び越え、空中で左右を押すと一回転。青い台は自動ジャンプ。<br>右の地図は58 m先まで表示。崖はオレンジ、通常ジャンプ台は青、ラージヒルは紫です。<br>回転着地・岩越え・すれすれの回避・無傷の100 mで加点。5秒以内に続けると最大5倍！<br>今日の1kmは端末の日付でコースが変わります。タイムはモード別に保存。','滑走スタート')
function jump(){
 if(mode!=='run')return
 if(air){if(air>.82)buffer=.19;return}
 crashedInAir=false;air=.001;turn=spin=0;beep(320)
}
onkeydown=e=>{
 if($('assetDialog').open)return
 if(demoState&&e.code==='Escape'){reset('menu');return}
 if(e.code==='KeyC'&&!e.repeat&&mode==='run'){view(!first);return}
 if(mode==='menu'&&e.target?.tagName==='BUTTON'&&e.code==='Enter')return
 if(!['ArrowLeft','ArrowRight','KeyA','KeyD','ArrowUp','ArrowDown','KeyW','KeyS','Space','KeyP','Escape','Enter'].includes(e.code))return
 e.preventDefault();keys[e.code]=true;if(e.repeat)return
 if(e.code=='Space'||e.code=='Enter'){if(mode=='run')jump();else if(mode=='pause')pause();else start(mode==='over')}
 if(e.code=='KeyP'||e.code=='Escape')pause()
}
onkeyup=e=>keys[e.code]=false
onpagehide=savePoints
onblur=()=>{keys={};if(mode=='run')pause()}
for(let id of ['left','right','jump','up','down']){
 let b=$(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[id]=true;if(id=='jump')jump()}
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>keys[id]=false
}
let beat=0
function update(dt){
 let landed=null
 buffer=Math.max(0,buffer-dt);if(!air&&buffer){buffer=0;jump()}
 elapsed+=dt;impact=Math.max(0,impact-dt*2);immune=Math.max(0,immune-dt);landing=Math.max(0,landing-dt*4)
 if(enabled&&ctx&&!fast){
 beat-=dt
 if(beat<=0){
 beat=.36
 let n=Math.floor(ctx.currentTime/.36)%16
 let key=[0,7,12,14,16,14,12,7,-3,4,9,12,14,12,9,4][n]
 let o=ctx.createOscillator(),g=ctx.createGain()
 o.frequency.value=164.81*2**(key/12);g.gain.value=.034;g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.84);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.85)
 }
 }

 let dir=Number(!!(keys.right||keys.ArrowRight||keys.KeyD))-Number(!!(keys.left||keys.ArrowLeft||keys.KeyA))
 if(demoState){
 const f=section(Math.floor((z+30)/100))
 const goal=f.type===1?f.side*f.size*2.6:2.5*Math.sin(z*.036)
 dir=Math.max(-1,Math.min(1,(goal-x)*.42-v*.055))
 keys={up:true}
 if(!air&&Math.floor(elapsed/16)!==Math.floor((elapsed-dt)/16))view(!first)
 }
 v+=(dir*(air?6:9.8)-v)*(1-Math.exp(-dt*(air?6:dir?10:14)));x=Math.max(-9,Math.min(9,x+v*dt));let push=keys.up||keys.ArrowUp||keys.KeyW,brake=keys.down||keys.ArrowDown||keys.KeyS
 let gravity=9.81*Math.sin(Math.atan(slope(z)))
 if(fast&&!air)speed=Math.max(6,Math.min(45,speed+dt*(gravity+3.4+(brake?-23:push?8:0)-.0058*speed*speed-Math.abs(v)*.056)))
 else if(!air)speed=Math.max(4,Math.min(32,speed+dt*(gravity+(brake?-12:push?6:0)-.010*speed*speed-Math.abs(v)*.09)))
 let before=z;z+=speed*dt
 if(wild){features(before);if(mode!=='run')return}
 glide(dt)
 if(wild&&Math.floor(z/100)%6===2&&sections.size>24)for(let k of sections.keys())if(k<z/100-8)sections.delete(k)
 if(air){
 air+=dt/(largeAir?(fast?2.35:2.8):bigAir?1.76:1.04);if(!fast&&dir&&air<.32&&!spin){spin=dir;turn=air}
 if(air>=1){landed={big:bigAir,large:largeAir,rot:spin};bigAir=largeAir=false;landing=1;air=0;spin=0;beep(154)}
 }else{trail.push([x,z]);if(trail.length>120)trail.shift()}
 let list=fast?[]:objects()
 if(gain){
 gain.gain.value=enabled?(air?.009:.055+Math.abs(v)*.011):0
 wind.frequency.setTargetAtTime(220+speed*14,ctx.currentTime,.11)
 windGain.gain.setTargetAtTime(enabled?(.018+.36*(speed/45)**2+(air?.05:0)):0,ctx.currentTime,.08)
 }
 for(let [a,b,r,stone] of list){
 if(Math.abs(b-z)<.67&&Math.abs(a-x)<(stone?1.12:.74)&&(!stone||Math.sin(air*Math.PI)<.48)){
 if(free){
 if(!immune){collision();impact=1;immune=1.45;speed=Math.max(4,speed*.48);v=x>a?4:-4;beep(82)}
 continue
 }
 finish((stone?'岩':'木')+'に衝突しました');return
 }}
 if(fast){topSpeed=Math.max(speed,topSpeed);return}
 scoring(dt,before,list,landed)
 if(daily&&z>=1000){elapsed-=(z-1000)/speed;z=1000;result('1 km 完走',true);return}
}
let last=0,previousWidth=0
function frame(t){
 let dt=Math.min(.09,(t-last)/1000);last=t
 if(mode=='run'){let n=Math.ceil(dt/.016);for(let i=0;i<n&&mode==='run';i++)update(dt/n)}
 if(mode==='run')hud()
 if(mode==='run'||mode==='menu'||canvas.width!==previousWidth)draw(t);previousWidth=canvas.width
 requestAnimationFrame(frame)
}
show('menu')
Promise.all(assets.map(name=>new Promise((resolve,reject)=>{
 let img=photos[name]=new Image()
 img.onload=resolve;img.onerror=reject;img.assetPath='assets/'+name+'/'+(name==='rider'?'rider.webp':'default.webp');img.src=assetURL(img.assetPath)
}))).then(()=>{prepare();locker(photos,k=>{prepare();if(k==='rider'||photos.rider.assetPath?.includes('/ski/'))view(false)});requestAnimationFrame(frame)}).catch(()=>{$('start').textContent='読み込み失敗・再読み込み';$('start').disabled=false;$('start').onclick=()=>location.reload()})
