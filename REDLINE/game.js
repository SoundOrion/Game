'use strict'
const $=id=>document.getElementById(id),cv=$('world'),g=cv.getContext('2d',{alpha:false}),map=$('map').getContext('2d')
const tau=Math.PI*2,mod=(v,l)=>(v%l+l)%l,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const noise=n=>mod(Math.sin(n*32.154+12.7)*43112,1)
const fmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(3).padStart(6,'0')
const tracks=[
 {name:'富士スカイライン',sky:0,top:322,max:428,scale:1,accent:'#ff483a',road:'#434956',edge:'#e93530',grass:'#6b993c',radius:485},
 {name:'東都ベイナイト',sky:1,top:360,max:498,scale:1.08,accent:'#fc48ae',road:'#192341',edge:'#07e6ff',grass:'#13162a',radius:535},
 {name:'オービット・ゼロ',sky:2,top:865,max:1280,scale:1.96,accent:'#19fff2',road:'#303653',edge:'#27faff',grass:null,radius:598}
]
let W,H,D,track=0,T=tracks[0],state='menu',kind='race',first=false,ready=false,muted=true,touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
let route=[],L=0,bounds=[],cars=[],keys={},images={},paints=[],shadow,clock=0,last=0,tick=0
let z=0,x=0,side=0,steer=0,speed=0,boost=100,thrust=false,padTime=0,hit=0,immunity=0,shake=0,lean=0,airflow=0,cd=3,lapTime=0,laps=[],peak=0,rank=8,toast='',life=0,lastPad=-1,braking=false,draft=false,rec=0,grip=0
let focal,skyline,camY,eye,roadWidth,camZ,heading,camX,camDepth,sceneTime=0
const rail=9
let dirty=true
let jumps=[],flight=null,lift=0,kick=0
function planJumps(){
 jumps=[]
 for(let i=0;i<3;i++){
 let best=Infinity,take
 for(let a=390+i*L/3;a<Math.min(L-300,850+i*L/3);a+=12){
 let cost=0
 for(let j=-60;j<210;j+=18)cost+=Math.abs(bend(a+j))*1000+Math.abs(sample(a+j).h-sample(a+j+18).h)*.38
 if(cost<best){take=a;best=cost}
 }
 jumps.push(take)
 for(let offset=-54;offset<72;offset++){
 let f=offset<0?(54+offset)/54:1-offset/72
 route[take+offset].h+=3.2*f*f
 }
 }
}
function iBeam(d){return jumps.some(a=>Math.abs(mod(d,L)-a-70)<1.6)}
function gap(d){
 let u=mod(d,L)
 return jumps.some(a=>u>=a&&u<a+72)
}
function airborne(d){
 let u=mod(d,L)
 for(let a of jumps)if(u>a&&u<a+105)return 40*(u-a)/105*(1-(u-a)/105)
 return 0
}
function jumpStep(prev,dt){
 kick=Math.max(0,kick-dt*3.5)
 if(!flight){
 let start=jumps.find(a=>mod(prev,L)<a&&mod(z,L)>=a)
 if(start===undefined)return
 let turbo=thrust
 flight={start:Math.floor(z/L)*L+start,length:turbo?147:105,height:turbo?16:10,turbo}
 speed=Math.max(speed,T.top*.86);note(520,.18)
 }
 let t=(z-flight.start)/flight.length
 lift=flight.height*4*t*(1-t)
 if(t>=1){
 let turbo=flight.turbo
 notify('LANDING  +'+(turbo?25:12)+' BOOST',1)
 boost=Math.min(100,boost+(turbo?25:12));padTime=turbo?.85:.4
 note(92,.23);kick=1;shake=.85;lift=0;flight=null
 }
}
function jumpLabel(){
 if(flight)return (flight.turbo?'SUPER AIR  ':'AIR  ')+Math.round((z-flight.start)*T.scale)+' m'
 let d=Math.min(...jumps.map(a=>mod(a-z,L)))
 return d<210?'JUMP   '+Math.ceil(d*T.scale)+' m   /   BOOST':''
}
function resize(){dirty=true;W=innerWidth;H=innerHeight;D=Math.min(1.75,devicePixelRatio,Math.sqrt(2300000/(W*H)));cv.width=W*D;cv.height=H*D;g.setTransform(D,0,0,D,0,0)}
window.onresize=resize;resize()
function poly(color,...pts){g.fillStyle=color;g.beginPath();for(let p of pts)g.lineTo(p[0],p[1]);g.closePath();g.fill()}
function rect(col,a,b,w,h){g.fillStyle=col;g.fillRect(a,b,w,h)}
function line(col,width,...pts){g.strokeStyle=col;g.lineWidth=width;g.beginPath();for(let p of pts)g.lineTo(p[0],p[1]);g.stroke()}
function glow(a,b,w,h,color){
 g.save();g.translate(a,b);g.scale(w,h);let k=g.createRadialGradient(0,0,0,0,0,1)
 k.addColorStop(0,color);k.addColorStop(1,color.slice(0,7)+'00');rect(k,-1,-1,2,2);g.restore()
}
function label(str,a,b,size,col='#fff',width=9999){
 g.fillStyle=col;g.textAlign='center';g.font='italic 900 '+Math.max(1,size)+'px Arial';g.fillText(str,a,b,width)
}
// Sample a closed curve at uniform intervals. The map, cars and camera share the same geometry.
function build(){
 let raw=[],len=0,n=3600
 for(let i=0;i<=n;i++){
 let a=tau*i/n,r=T.radius*(track===0?1+.19*Math.cos(3*a+.6)+.09*Math.cos(5*a-.35):track===1?1+.145*Math.cos(4*a)+.064*Math.sin(7*a):1+.22*Math.cos(3*a)+.052*Math.cos(6*a+.4))
 let X=r*Math.cos(a),Y=r*Math.sin(a)*(track===1?.82:.85)
 if(i)len+=Math.hypot(X-raw[i-1].X,Y-raw[i-1].Y)
 raw.push({X,Y,len})
 }
 L=Math.round(len/48)*48;route=[]
 for(let i=0,j=1;i<L;i++){
 let s=i/L*len;while(raw[j].len<s)j++
 let a=raw[j-1],b=raw[j],f=(s-a.len)/(b.len-a.len),u=i*tau/L
 route.push({x:a.X+(b.X-a.X)*f,y:a.Y+(b.Y-a.Y)*f,h:track===1?2*Math.sin(5*u):track===2?21*Math.sin(4*u)+8*Math.cos(7*u):10*Math.sin(3*u)+5*Math.cos(5*u)})
 }
 for(let i=0;i<L;i++){
 let a=route[mod(i-6,L)],b=route[(i+6)%L]
 route[i].dir=Math.atan2(b.y-a.y,b.x-a.x)
 }
 let xs=route.map(p=>p.x),ys=route.map(p=>p.y)
 planJumps();bounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]
}
const delta=(a,b)=>mod(a-b+Math.PI,tau)-Math.PI
function sample(d){
 let i=mod(Math.floor(d),L),a=route[i],b=route[(i+1)%L],t=d-Math.floor(d)
 return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,h:a.h+(b.h-a.h)*t,dir:a.dir+delta(b.dir,a.dir)*t}
}
function bend(d){return delta(sample(d+17).dir,sample(d-17).dir)/34}
function setupCamera(){
 let menu=state==='menu',hood=first&&!menu,v=speed/T.max
 camZ=z-(menu?10:hood?0:8.8+v*1.3)
 let a=sample(camZ),b=sample(camZ+24),pitch=(b.h-a.h)/24
 heading=sample(camZ+(hood?10:8)).dir+side*.003
 focal=Math.min(W*1.07,H*(menu?1.04:hood?1.02:.97))*(1-v*.205-(thrust?.045:0))
 eye=menu?1.95:hood?1.23:2.14
 if(W<H)eye*=Math.min(1.65,H/W)
 skyline=H*(menu?.383:hood?.416:.392)+pitch*focal
 camX=a.x-Math.sin(a.dir)*x;camDepth=a.y+Math.cos(a.dir)*x;camY=a.h+eye+lift*.83-kick*.34;skyline-=H*lift*.007;focal*=1-lift*.008
}
function project(s,lateral=0){
 let p=sample(s),dx=p.x-camX,dy=p.y-camDepth
 let depth=dx*Math.cos(heading)+dy*Math.sin(heading)
 let scale=focal/Math.max(1,depth)
 return {a:W*.5+(-dx*Math.sin(heading)+dy*Math.cos(heading)+lateral)*scale,b:skyline+(camY-p.h)*scale,q:scale,d:depth,s}
}
function at(p,u,h=0){return [p.a+u*p.q,p.b-h*p.q]}
function strip(col,p,q,a,b,h=0){
 poly(col,at(p,a,h),at(p,b,h),at(q,b,h),at(q,a,h))
}
function panel(col,p,q,offset,h1,h2){
 poly(col,at(p,offset,h1),at(q,offset,h1),at(q,offset,h2),at(p,offset,h2))
}
// 0 = automatic. Fixed choices follow the order morning, noon, sunset, night.
let timeMode=0,am=1,noon=0,pm=0,night=0,lamps=0,skyX=0,skyY=0,phaseIndex=0
const times=['自動','朝','昼','夕方','夜']
let worldStyle='space'
function chooseWorld(style){
 worldStyle=style==='standard'?'standard':'space';dirty=true
 for(let mode of ['standard','space'])$('world'+mode).setAttribute('aria-pressed',String(mode===worldStyle))
 $('worldSwitch').textContent=worldStyle==='space'?'宇宙':'標準'
 $('worldSwitch').setAttribute('aria-pressed',String(worldStyle==='space'))
 try{localStorage.setItem('redlineWorld',worldStyle)}catch{}
}
function nextWorld(){chooseWorld(worldStyle==='space'?'standard':'space')}
function chooseTime(i){
 timeMode=i;dirty=true
 for(let j=0;j<=4;j++)$('time'+j).setAttribute('aria-pressed',String(i===j))
 try{localStorage.setItem('redlineSky',String(i))}catch{}
 updateSky()
}
function updateSky(){
 let phase=timeMode?timeMode-1:mod(clock+(track===1?45:0),60)/15
 let n=Math.floor(phase),t=clamp((phase-n-.38)/.62,0,1)
 t=t*t*(3-2*t)
 let weights=[0,0,0,0];weights[n]=1-t;weights[(n+1)%4]=t
 ;[am,noon,pm,night]=weights
 lamps=night+.66*pm+.23*am
 phaseIndex=(n+(t>.5?1:0))%4
 let name=(timeMode?'':'自動 · ')+times[phaseIndex+1]
 if($('skySwitch').textContent!==name)$('skySwitch').textContent=name
}
function tint(a,b,t){
 let rgb=[16,8,0].map(i=>Math.round((a>>i&255)*(1-t)+(b>>i&255)*t))
 return 'rgb('+rgb.join(',')+')'
}
// An independent, animated panoramic sky. The track layout and physics do not change.
function cosmicBackground(){
 let img=images.cosmos, horizon=clamp(skyline,H*.24,H*.58)
 let w=Math.max(W*1.18,H*1.7,horizon*3/.79),h=w/3
 let px=(W-w)*.53+Math.sin(heading)*Math.min(W*.075,w*.047)
 if(W/H<.9)px=(W-w)*.74+Math.sin(heading)*W*.09
 let top=0
 let bg=g.createLinearGradient(0,0,0,H)
 bg.addColorStop(0,'#080c23');bg.addColorStop(.48,'#141632');bg.addColorStop(1,'#0a1020')
 rect(bg,0,0,W,H)
 g.drawImage(img,px,top,w,h)
 // Fade the panorama into the lower sky so elevated courses have no visible seam.
 let fade=g.createLinearGradient(0,top+h*.81,0,top+h)
 fade.addColorStop(0,'#0b102000');fade.addColorStop(1,'#141632')
 rect(fade,0,top+h*.81,W,h*.19)
 g.save()
 if(night>.001){g.globalAlpha=night*.22;rect('#010617',0,0,W,H);g.globalAlpha=1}
 g.globalCompositeOperation='screen'
 skyX=W*.83+Math.sin(heading)*W*.07;skyY=horizon*.72
 let u=Math.min(W,H)
 if(am>.001){g.globalAlpha=am*.7;glow(skyX,skyY,W*.59,H*.38,'#f6ac6277');glow(W*.18,horizon*.53,W*.54,H*.3,'#4297d45b')}
 if(noon>.001){g.globalAlpha=noon*.68;glow(W*.17,horizon*.35,W*.65,H*.45,'#4499ffad');glow(skyX,skyY,u*.6,u*.37,'#9ecaff55')}
 if(pm>.001){g.globalAlpha=pm*.8;glow(skyX,skyY,W*.61,H*.39,'#ff704baf');glow(W*.08,horizon*.32,W*.54,H*.42,'#b44ced8c')}
 // Sparse twinkling foreground stars; their drift is independent of track movement.
 for(let i=0;i<90;i++){
  let sx=mod(noise(i*13+64)*W+Math.sin(heading)*W*.092+clock*(.4+noise(i)*.65),W)
  let sy=noise(i*71+41)*horizon*.86, pulse=.5+.5*Math.sin(clock*(.6+noise(i*54)*1.7)+i*2.1)
  g.globalAlpha=(.16+pulse*.61)*(.9-.24*noon)
  let r=.45+noise(i*46)*1.1
  rect(i%5===0?'#a4edff':'#eef0ff',sx,sy,r,r)
 }
 // Small shooting stars fade in and out at different intervals, no repeated flashing.
 for(let i=0;i<3;i++){
  let interval=11+i*4, t=mod(clock+i*5.17,interval),f=t/1.7
  if(f>=1||state==='menu')continue
  let seed=Math.floor((clock+i*5.17)/interval)+i*143
  let a=W*(.08+noise(seed+44)*.66)+W*.23*f,b=horizon*(.02+noise(seed+23)*.47)+horizon*.3*f
  let len=Math.min(W,H)*(.055+noise(seed+18)*.13)
  let tail=[a-len,b-len*.43]
  let streak=g.createLinearGradient(tail[0],tail[1],a,b)
  streak.addColorStop(0,'#8dceff00');streak.addColorStop(.82,'#9ecbffaa');streak.addColorStop(1,'#f4f9ff')
  g.globalAlpha=Math.sin(Math.PI*f)*.86
  line(streak,1.4,tail,[a,b]);glow(a,b,9,6,'#afddff9e')
 }
 g.restore()
}
function background(){
 if(worldStyle==='space'&&images.cosmos){cosmicBackground();return}
 let w=Math.max(W*1.20,H*2.1),h=w/3
 let px=(W-w)/2+Math.sin(heading)*w*.09
 let sy=[1,421,841][track],top=Math.min(0,skyline-h*[.68,.61,.63][track])
 rect('#435272',0,0,W,H)
 let dayImage=track===0?images.sky:images.day
 g.drawImage(dayImage,0,sy,1254,410,px,top,w,h)
 g.save()
 if(track!==0){
 g.globalAlpha=track===1?Math.min(1,night+pm*.69):pm+night*.64
 g.drawImage(images.sky,0,[0,419,837][track],1254,413,px,top,w,h)
 }
 g.globalAlpha=1
 if(track===2){
 let sky=g.createLinearGradient(0,top+h*.78,0,H);sky.addColorStop(0,'#d9efff00');sky.addColorStop(.38,tint(0xceeafa,0xf09eac,pm));sky.addColorStop(1,'#46417f')
 rect(sky,0,top+h*.78,W,H)
 }
 // Light scattering above the horizon
 let warm=am+pm
 if(warm>.001){
 let sky=g.createLinearGradient(0,0,0,H*.45)
 sky.addColorStop(0,tint(0x99c8df,0x57385e,pm));sky.addColorStop(.49,tint(0xffcfb0,0xf56365,pm));sky.addColorStop(.85,tint(0xffecbf,0xff951b,pm));sky.addColorStop(1,'#fff2da')
 g.globalAlpha=am*.48+pm*.67;rect(sky,0,0,W,H)
 }
 if(night>0){
 g.globalAlpha=night*(track===1?.18:.83)
 let deep=g.createLinearGradient(0,0,0,H*.55)
 deep.addColorStop(0,'#010725');deep.addColorStop(.58,'#081139');deep.addColorStop(1,'#223b62')
 rect(deep,0,0,W,H)
 g.globalAlpha=night
 for(let i=0;i<260;i++){
 let a=mod(noise(i)*W+Math.sin(heading)*W*.12,W),b=noise(i*9+30)*H*.23
 let size=.4+noise(i*15)*1.6
 rect('#f0f6ffb3',a,b,size,size)
 }
 }
 skyX=W*(.5+.17*Math.sin(heading+.7)+.105*(am-pm))
 skyY=H*(.16+.025*Math.cos(heading*2)+pm*.05)
 let u=Math.min(W,H)
 g.globalCompositeOperation='screen'
 if(warm>0){
 g.globalAlpha=warm
 glow(skyX,skyY,u*.49,u*.44,pm>.5?'#ff963aff':'#fff0bdff')
 glow(skyX,skyY,u*.118,u*.118,'#ffdea3fc')
 glow(skyX,skyY,u*.52,u*.017,'#ffe9b89f')
 }
 if(night>0){
 g.globalAlpha=night;glow(skyX,skyY,u*.145,u*.145,'#a5d4ffa3')
 }
 g.globalAlpha=warm+night
 g.fillStyle=tint(0xfff8cf,0xc4def6,night);g.beginPath();g.arc(skyX,skyY,u*(.034-.011*night),0,tau);g.fill()
 g.restore()
}
function atmosphere(){
 g.save()
 if(worldStyle==='space'&&images.cosmos){
  // Reflected light from the fictional nebula on the scenery; keep the sky artwork crisp.
  let wash=g.createLinearGradient(0,Math.max(0,skyline-H*.06),0,H)
  wash.addColorStop(0,'#c6dbff');wash.addColorStop(.46,tint(0xbcc8f3,0xe2aec9,pm));wash.addColorStop(1,tint(0x9caee4,0xb8a0d1,pm))
  g.globalCompositeOperation='multiply';g.globalAlpha=.24+night*.40
  rect(wash,0,Math.max(0,skyline),W,H)
  g.globalCompositeOperation='screen';g.globalAlpha=.28+night*.24
  glow(skyX,skyline,H*.55,H*.24,pm>.45?'#ffa17f68':'#698cff63')
  g.restore();return
 }
 if(am+pm>.001){
 let filter=g.createLinearGradient(0,0,0,H)
 filter.addColorStop(0,'#ffffff');filter.addColorStop(.4,tint(0xffe4bd,0xff9783,pm));filter.addColorStop(1,tint(0xe3d9ee,0xb898bf,pm))
 g.globalCompositeOperation='multiply';g.globalAlpha=am*.75+pm*.92;rect(filter,0,0,W,H)
 g.globalCompositeOperation='screen';g.globalAlpha=am*.63+pm*.82
 glow(skyX,skyY,H*.39,H*.35,pm>.5?'#ff7439ba':'#ffe7b999')
 glow(skyX,H*.58,H*.20,H*.25,'#ffce8d38')
 glow(skyX,H*.55,H*.08,H*.14,'#ffe6b12c')
 }
 if(night>0){
 g.globalAlpha=night*(track===1?.54:1);g.globalCompositeOperation='multiply'
 let shadows=g.createLinearGradient(0,0,0,H)
 shadows.addColorStop(0,'#d4e2ff');shadows.addColorStop(.37,track===0?'#425382':'#879bd2');shadows.addColorStop(.6,'#7482b6');shadows.addColorStop(1,'#495884')
 rect(shadows,0,0,W,H)
 g.globalCompositeOperation='screen'
 g.globalAlpha=night*.7
 for(let s of [-1,1])glow(W*.5+s*H*.113,H*.626,H*.27,H*.165,'#a2cdff67')
 }
 g.restore()
}
function lightPools(){
 if(lamps<.02)return
 g.save();g.globalCompositeOperation='screen'
 for(let i=Math.floor(camZ/24)+4;i>=Math.ceil((camZ+2)/24);i--){
 let p=project(i*24)
 if(gap(i*24)||p.d<3||p.b>H*1.15)continue
 g.globalAlpha=lamps*.58
 for(let s of [-1,1]){
 let col=track===1?(s<0?'#ff398e94':'#39e4ff8c'):track===2?'#53eaff99':'#ffedba91'
 glow(p.a+6.7*s*p.q,p.b,3.8*p.q,Math.min(H*.22,p.q*1.6),col)
 }
 }
 g.restore()
}
function pad(s){
 let k=mod(Math.floor(s/384),10)
 return mod(s,384)>=198&&mod(s,384)<222&&mod(s,L)>100?[-4.1,3.9,0,3.7,-3.9][k%5]:null
}
function road(p,q){
 if(gap(p.s)){
 if(track!==2){
 let depth=g.createLinearGradient(0,skyline,0,H)
 depth.addColorStop(0,track===0?'#547ca2':'#435587');depth.addColorStop(.46,'#142247');depth.addColorStop(1,'#050919')
 rect(depth,0,q.b-1,W,p.b-q.b+2)
 if(iBeam(p.s))for(let side of [-1,1]){
 let a=p.a+side*8.9*p.q
 rect('#0c1730',a,p.b,p.q*.8,H)
 rect('#33ddfc',a,p.b,p.q*.09,H)
 }
 }
 return
 }
 let i=Math.floor(p.s/3),dark=mod(i,2),alt=mod(i,4)<2
 if(track!==2){
 rect(track===0?(worldStyle==='space'?(alt?'#38485b':'#3e5060'):(alt?'#66983d':'#709f45')):'#171932',0,q.b-1,W,p.b-q.b+2)
 }
 // overlapping slice edges keep the asphalt continuous on high-DPI displays
 let far={...q,b:q.b-2.5}
 
 strip(track===0?(dark?'#484d55':'#494e56'):track===1?(dark?'#20253e':'#1f253d'):(dark?'#343851':'#363952'),p,far,-rail,rail)
 surface(p,q)
 for(let s of [-1,1]){
 if(track===2||mod(i,5)<2)strip(track===2?'#a5b1df65':'#e2edf3ce',p,q,2.74*s,2.85*s)
 strip('#e7edfa',p,q,7.65*s,7.81*s)
 strip(alt?T.edge:track===0?'#f8f6e8':'#273657',p,q,s*7.86,s*8.95)
 if(track===2){
 strip('#111e3c',p,q,s*8.93,s*9.8)
 strip('#46f7ff',p,q,s*9.7,s*9.83)
 }
 if(track===0)strip('#75b1a8',p,q,8.96*s,10.4*s)
 }
 if(mod(i,7)===0&&track===2)strip('#0a1127',p,{...p,b:p.b-.08*p.q},-7.6,7.6)
 let dist=Math.min(...jumps.map(a=>mod(a-p.s,L)))
 if(dist<54){
 strip(alt?'#ff7822':'#ffb32c',p,far,-8.9,8.9)
 if(i%3===0)for(let j of [-5,0,5])poly('#fff5ca',at(p,j-2),at(q,j),at(p,j+2),at(p,j+1),at({...q,b:(p.b+q.b)/2},j),at(p,j-1))
 return
 }
 if(jumps.some(a=>Math.abs(mod(p.s,L)-a-75)<3))strip('#5dfff1',p,far,-9,9)
 let center=pad(p.s)
 if(center!==null){
 strip('#04dfda66',p,q,center-2,center+2)
 strip('#38ffff',p,q,center-2,center-1.86);strip('#38ffff',p,q,center+1.86,center+2)
 poly('#aaffff',at(p,center-1.8),at(q,center),at(p,center+1.8),at(p,center+1),at({...q,b:q.b+(p.b-q.b)*.38},center),at(p,center-1))
 }
 if(mod(i,L/3)===0){
 let mid=project(p.s+1.5)
 for(let j=0;j<24;j++){
 strip(j%2?'#fff':'#141623',p,mid,-7.8+j*.65,-7.15+j*.65)
 strip(j%2?'#141623':'#fff',mid,q,-7.8+j*.65,-7.15+j*.65)
 }}
}
function gantry(p,start=false){
 let {a,b,q}=p
 let col=start?'#d9ff30':T.accent
 for(let s of [-1,1]){
 rect('#192338',a+s*9.65*q-.27*q,b-7.15*q,.54*q,q*7.4)
 rect(col,a+s*9.65*q,b-6*q,.13*q,5*q)
 }
 rect('#101626',a-10*q,b-7.5*q,20*q,2.23*q)
 rect(col,a-10*q,b-5.38*q,20*q,.13*q)
 label(start?'R E D L I N E':track===2?'V E C T O R':track===1?'東 都   //   BAY':'A P E X   R A C I N G',a,b-5.86*q,1.37*q,'#ffffff',15*q)
 for(let j=0;j<3;j++)for(let s of [-1,1])rect(col,a+(s*8.6+j*.34-.44)*q,b-7.18*q,.19*q,1.43*q)
}
function foliage(){
 let tex=document.createElement('canvas');tex.width=340;tex.height=370
 let m=tex.getContext('2d')
 m.fillStyle='#413523';m.fillRect(162,150,14,220)
 for(let i=0;i<60;i++){
 let a=noise(i)*tau,r=Math.sqrt(noise(i+922))*122,cx=170+r*Math.cos(a),cy=162+r*Math.sin(a)*.92
 m.strokeStyle='#463c22';m.lineWidth=4;m.beginPath();m.moveTo(168,310);m.lineTo(cx,cy);m.stroke()
 }
 for(let i=0;i<145;i++){
 let a=noise(i)*tau,r=Math.sqrt(noise(i+922))*118,cx=170+r*Math.cos(a),cy=167+r*Math.sin(a)*.96
 let sun=clamp((cx*.6-cy+150)*.12,0,29)
 for(let j=0;j<95;j++){
 let b=noise(i*150+j)*tau,d=noise(i+j*45)*45,u=Math.floor(sun+noise(i*j+2)*9-d*.12-Math.sin(b)*9)
 m.fillStyle='hsl('+(103-u*.52)+',44%,'+Math.max(12,13+u)+'%)'
 m.beginPath();m.arc(cx+Math.cos(b)*d,cy+Math.sin(b)*d,2+noise(i*48+j)*6,0,tau);m.fill()
 }
 }
 return tex
}
function grandstand(){
 let tex=document.createElement('canvas');tex.width=768;tex.height=336
 let m=tex.getContext('2d')
 m.fillStyle='#19283e';m.fillRect(0,0,768,336)
 for(let i=0;i<9000;i++){
 let a=noise(i)*768,b=48+noise(i*7)*202
 m.fillStyle=['#dbe3eb','#484975','#dae7fd','#244893','#ce392e','#d5a485','#071126','#7495a8'][i%8]
 m.fillRect(a,b,3+noise(i+21)*4,5)
 }
 for(let i=0;i<8;i++){
 m.fillStyle='#121b34';m.fillRect(i*96,0,6,290)
 m.fillStyle='#d4e5ec';m.fillRect(i*96,0,3,290)
 }
 m.fillStyle='#d5e2ed';m.fillRect(0,0,768,17)
 m.fillStyle='#131d2b9c';m.fillRect(0,17,768,90)
 m.fillStyle='#b9cadd';m.fillRect(0,244,768,5)
 m.fillStyle='#e22c25';m.fillRect(0,259,768,70)
 m.fillStyle='#fff';m.font='italic 900 44px Arial';m.fillText('REDLINE     ///     MOTORSPORT',30,310)
 return tex
}
let oak,stand
function pillars(p){
 let i=Math.floor(mod(p.s,L)/3)
 for(let s of [-1,1]){
 if(track===2&&!gap(p.s)&&i%15===0){
 let a=p.a+s*18*p.q,u=p.q
 poly('#263357',[a,p.b+24*u],[a-s*4*u,p.b-13*u],[a,p.b-18*u],[a+s*5*u,p.b+25*u])
 const point=(dx,y)=>[a+s*dx*u,p.b+y*u]
 poly('#101837',point(-4,-13),point(-1,-11),point(3,24),point(0,24))
 poly('#7185ae',point(-4,-13),point(0,-18),point(-1,-11))
 poly('#405681',point(0,-18),point(5,25),point(3,24),point(-1,-11))
 line('#89b7e5',.07*u,point(0,-18),point(5,25))
 line('#44fff7',.22*u,point(-3.3,-12),point(-.7,11))
 line('#44fff7',.12*u,point(-3.3,-12),point(-.55,-15.4))
 glow(...point(-3.3,-12),1.7*u,1.7*u,'#49fff7bc')
 for(let j=0;j<5;j++)line('#99cfff',.12*u,point(-2.5+j*.19,-8+j*1.6),point(-1.4+j*.19,-8.8+j*1.6))
 }
 }}
function scenery(p,q){
 if(gap(p.s))return
 let i=Math.floor(mod(p.s,L)/3),alt=i%6<3
 for(let s of [-1,1]){
 let offset=s*(track===0?11:9.4),color=s===1?T.edge:track===1?'#ff347e':T.edge
 if(track===0&&i%96<32){
 let [a,b]=at(p,s*15,8.2),[d,e]=at(q,s*15,8.2)
 if(s>0)wall(stand,(7-i%8)*96,0,96,336,d,e,8.3*q.q,a,b,8.3*p.q)
 else wall(stand,i%8*96,0,96,336,a,b,8.3*p.q,d,e,8.3*q.q)
 }else if(track===0&&i%3===0){
 let u=p.q,w=(7+noise(i+s)*5)*u,a=p.a+s*(18+noise(i)*6)*u
 if(a+w>0&&a-w<W)g.drawImage(oak,a-w*.5,p.b-w*1.07,w,w*1.09)
 }
 panel(track===0?(alt?'#e1e6e5':'#bdc6c8'):'#121933',p,q,offset,0,1.14)
 panel(track===0?(i%12<5?'#cd2336':'#2b4466'):color,p,q,offset,.66,.91)
 panel('#060c1c8f',p,q,offset,0,.19)
 panel('#ffffff50',p,q,offset,.96,1.02)
 strip('#08132355',p,q,offset,offset-s*.62)
 if(track!==0&&p.d<84){
  panel(color+'4a',p,q,offset,.48,1.03)
  panel('#ffffffba',p,q,offset,.79,.85)
  if(i%2===0){
   const [a,b]=at(p,offset,.78)
   glow(a,b,p.q*1.8,p.q*.65,color+'88')
  }
 }
 if(track!==0)panel('#e3feff',p,q,offset,1.05,1.12)
 if(i%3===0&&track===0){
 line('#273e4c',.07*p.q,at(p,offset,1),at(p,offset,3.35))
 for(let h of [1.6,2.35,3.25])line('#293b4f99',Math.max(.5,.025*p.q),at(p,offset,h),at(project(p.s+9),offset,h))
 }
 if(track!==2&&i%8===0){
 let u=p.q,[a,b]=at(p,offset,0),k=a-2.6*s*u
 line('#27324b',.16*u,[a,b],[a,b-7.2*u],[k,b-7.6*u])
 rect('#e7edfa',k-.5*u,b-7.68*u,u,.17*u)
 g.save();g.globalAlpha*=lamps;glow(k,b-7.6*u,3*u,2.5*u,track===1?color+'bf':'#fff1abda')
 glow(k,b-7.6*u,u*1.5,u*.3,'#fffffffa');g.restore()
 }
 if(i%5===0&&track===0&&i%96>=36){
 let [a,b]=at(p,offset,0),u=p.q
 rect('#22374c',a,b-5.5*u,.055*u,5.5*u)
 rect(alt?'#fa3e2f':'#0c2853',a,b-5.5*u,.85*u,2.85*u)
 }
 let k=bend(p.s)
 if(i%4===0&&Math.abs(k)>.0045&&s*k<0){
 let [a,b]=at(p,offset,2),u=p.q
 rect('#151925',a-u,b-u,2*u,2*u)
 line('#ffce31',.32*u,[a+s*.45*u,b-.72*u],[a-s*.4*u,b],[a+s*.45*u,b+.72*u])
 }
 }
 if(i===0||i%144===66)gantry(p,i===0)
}
function vehicle(a,b,w,idx,fire,angle,stop){
 if(w<2||a<-w||a>W+w)return
 let jet=track===2,ours=idx===0
 g.save();g.translate(a,b)
 if(!ours||!flight){
  glow(0,0,w*.74,w*.112,'#010413fd')
  if(!jet){
   g.fillStyle='#030510b5';g.beginPath();g.ellipse(0,-w*.013,w*.46,w*.044,0,0,tau);g.fill()
   for(let s of [-1,1]){
    glow(s*w*.39,w*.007,w*.14,w*.034,'#000107ff')
    if(track===1||stop)glow(s*w*.27,w*.034,w*.21,w*.10,stop?'#ff123a99':'#fc18485c')
   }
  }
 }
 if(jet)g.translate(0,w*(-.1+.016*Math.sin(clock*4+idx)))
 g.rotate(angle)
 let top=-w*.47
 if(track||jet)glow(0,-w*.015,w*.67,w*.11,jet?'#22fffaa8':'#fa234763')
 if(fire){
 for(let s of [-1,1]){
 let off=s*w*(jet?.21:.092),y=-w*(jet?.207:.095)
 let len=w*(.27+.16*noise(tick+s))
 poly('#30caff75',[off-w*.06,y],[off+w*.06,y],[off*1.36,y+len])
 glow(off,y+w*.09,w*.1,w*.28,'#0aeaffee')
 }}
 g.drawImage(paints[idx],-w*.5,top,w,w*.5)
 
 for(let s of [-1,1]){
 let a=s*w*(jet?.21:.335),b=-(jet?.169:.228)*w
 if(jet||stop||lamps>.02){g.save();if(!jet&&!stop)g.globalAlpha*=lamps;glow(a,b,w*.17,w*.09,jet?'#00ffffb9':stop?'#ff1616ed':'#ff001dd5');g.restore()}
 if(!jet&&(lamps>.2||stop)){
  g.save();g.globalCompositeOperation='screen';g.globalAlpha*=stop?1:lamps*.8
  glow(s*.254*w,-.226*w,w*.19,w*.036,'#ff001bdf')
  line('#ffb6a2',w*(stop?.009:.004),[s*.133*w,-.221*w],[s*.33*w,-.228*w],[s*.389*w,-.25*w])
  g.restore()
 }
 if(fire){
 let off=s*w*(jet?.21:.092),y=-w*(jet?.173:.091)
 glow(off,y,w*.12,w*.125,'#00adfffd');glow(off,y,w*.065,w*.075,'#fffffffe')
 }}
 g.restore()
}
function speedFX(){
 let rush=clamp(speed/T.max+lift*.024+kick*.25,0,1)
 if(rush<.35)return
 let alpha=(rush-.35)*(thrust||flight?.96:.55)
 for(let i=0;i<54;i++){
 let r=mod(noise(i)*2+airflow*.012,1),l=(.42+r*.58),u=noise(i*8)*2-1
 let dx=(i%2?-1:1)*W*.67,dy=u*H*.83
 if(i%4===0){dx=u*W*.6;dy=H*.81}
 let a=W/2,b=H*.4
 line('rgba(209,244,255,'+alpha*r+')',.6+r*1.6,[a+dx*l,b+dy*l],[a+dx*(l+.12*rush),b+dy*(l+.12*rush)])
 }
 if(thrust){
 let v=g.createRadialGradient(W*.5,H*.45,0,W*.5,H*.45,Math.hypot(W,H)*.56)
 v.addColorStop(.48,'#00cfff00');v.addColorStop(1,'#00ceff73');rect(v,0,0,W,H)
 }
}
function bonnet(){
 const f=track===2
 let base=H*(f?.94:.89)+Math.sin(z*.83)*Math.min(1,speed/250)
 let tint=g.createLinearGradient(0,base-14,0,H)
 let paint=f?['#ffffff','#8fbad7','#344267','#0a1228']:['#ff9367','#d71917','#860615','#1f0312']
 paint.forEach((v,i)=>tint.addColorStop([0,.28,.52,1][i],v))
 if(!f){
 g.beginPath();g.moveTo(0,H);g.lineTo(0,base+12)
 g.bezierCurveTo(W*.17,base-14,W*.35,base+24,W*.5,base+20)
 g.bezierCurveTo(W*.65,base+24,W*.83,base-14,W,base+12)
 g.lineTo(W,H);g.fillStyle=tint;g.fill()
 }
 for(let s of [-1,1]){
 poly(tint,[W*(.5+s*.06),H],[W*(.5+s*.26),base+5],[W*(.5+s*.38),base-9],[W*(.5+s*.52),base+9],[W*(.5+s*.56),H])
 poly('#080e1a',[W*(.5+s*.19),H],[W*(.5+s*.32),base+12],[W*(.5+s*.36),base+6],[W*(.5+s*.31),H])
 for(let i=0;i<5;i++)line(f?'#25e7ff':'#435064',2,[W*(.5+s*(.315-i*.017)),base+17+i*8],[W*(.5+s*(.351-i*.008)),base+12+i*8])
 line('#ffffffa1',1.7,[W*(.5+s*.1),H],[W*(.5+s*.265),base+5],[W*(.5+s*.38),base-9])
 if(f){
 glow(W*(.5+s*.32),base+18,W*.13,32,'#0affff90')
 line('#baffff',2,[W*(.5+s*.08),H],[W*(.5+s*.32),base+18])
 }
 }
 if(!f)for(let i=0;i<2;i++)poly('#dfe6eaee',[W*(.45+i*.035),base+21],[W*(.477+i*.035),base+21],[W*(.466+i*.045),H],[W*(.43+i*.045),H])
}

function draw(){
 if(!ready)return
 updateSky();setupCamera()
 let menu=state==='menu',hood=first&&!menu
 let angle=menu?0:lean+shake*Math.sin(tick*1.1)*.008
 let mag=Math.cos(angle)+Math.abs(Math.sin(angle))*Math.max(H/W,W/H)
 g.save();g.translate(W*.5,H*.5);g.rotate(angle);g.scale(mag,mag);g.translate(-W*.5,-H*.5)
 background()
 let list=[],lastY=H*10
 for(let d=Math.floor(camZ/3)*3+1.5;d<camZ+342;d+=3){
 let p=project(d)
 if(p.d<1)continue
 if(list.length&&p.d<list[list.length-1].d)break
 list.push(p)
 }
 if(track===1){
  for(let i=list.length-1;i>=0;i--){
   const p=list[i],j=Math.floor(mod(p.s,L)/3)
   if(p.d>255)continue
   g.globalAlpha=clamp((255-p.d)/135,0,1)
   for(let s of [-1,1])if(j%10===(s<0?2:7)&&noise(j+s)>.35)tower(p,s,j)
  }
  g.globalAlpha=1
 }
 if(track===2)for(let i=list.length-1;i>=0;i--)pillars(list[i])
 if(track!==2)rect(track===0?(worldStyle==='space'?'#354358':'#597943'):'#14162b',0,Math.min(...list.map(p=>p.b)),W,H)
 for(let i=list.length-2;i>=0;i--){
 let p=list[i],q=list[i+1];if(p.b>=q.b)road(p,q)
 }
 // Fill the near plane up to the camera, including portrait screens.
 let near=project(camZ+.55)
 if(near.b>list[0].b)road(near,list[0]);lightPools()
 for(let i=0;i<(touch?260:470);i++){
 let d=mod(noise(i+87)*92-camZ,92)+1.3
 let lateral=(noise(i*13)-.5)*15.4,p=project(camZ+d,lateral)
 if(p.b>H+80||p.a<0||p.a>W)continue
 if(gap(camZ+d))continue
 let q=project(camZ+d+.055+speed*.00055,lateral)
 line(i%4?'#12192a36':'#e4eaf522',Math.min(2,p.q*.024),[p.a,p.b],[q.a,q.b])
 }
 let others=[]
 for(let car of cars){
 let dist=mod(car.z-camZ+5,L)-5
 if(dist<1||dist>310)continue
 let p=project(camZ+dist,car.x)
 p.b-=airborne(car.z)*p.q;if(p.d>1)others.push({p,car})
 }
 others.sort((a,b)=>a.p.s-b.p.s)
 for(let i=list.length-2;i>=0;i--){
 let p=list[i],q=list[i+1]
 if(p.d<240){
 g.globalAlpha=clamp((240-p.d)/102,0,1)
 scenery(p,q);g.globalAlpha=1
 }
 while(others.length&&others[others.length-1].p.s>=p.s){
 let {p:h,car}=others.pop()
 if(h.b>skyline-H*.22)vehicle(h.a,h.b,h.q*2.68,car.id,car.fire,0,car.slow)
 }
 }
 atmosphere()
 if(!menu)speedFX()
 g.restore()
 if(hit>.05){
 for(let j=0;j<30;j++){
 let sign=Math.sign(x)||1,dy=H*(.48+noise(j)*.55),ax=W*(sign>0?1:0)-sign*noise(tick+j)*W*.24
 line(j%2?'#ffe583':'#ffffff',hit*3,[ax,dy],[ax-sign*W*.06*hit,dy+noise(j)*40])
 }}
 if(!hood){
 let w=Math.min(W*(menu?.6:.54),H*(menu?.46:.40))
 let b=H*(menu?(H>W*1.15?.633:.644):.811)
 if(H<540&&menu){b=H*.60;w*=.81}
 b-=H*lift*.009;w*=1-lift*.009;vehicle(W*.5+steer*Fsize()*.022,b,w,0,thrust,-steer*.035+lean*.38,braking)
 }else{
 bonnet()
 }
 finishLight()
 if(menu){
 let shade=g.createLinearGradient(0,0,0,H);shade.addColorStop(0,'#050d2d44');shade.addColorStop(.46,'#050d2d00');shade.addColorStop(.63,'#050d2d14');shade.addColorStop(1,'#030712e8');rect(shade,0,0,W,H)
 }
 if(hit>.05){rect('rgba(255,60,20,'+hit*.22+')',0,0,W,H)}
}
function Fsize(){return Math.min(W,H)}
function minimap(){
 let [x0,y0,x1,y1]=bounds,s=Math.min(318/(x1-x0),238/(y1-y0))
 const xy=p=>[180+(p.x-(x0+x1)/2)*s,140+(p.y-(y0+y1)/2)*s]
 map.clearRect(0,0,360,280)
 map.beginPath()
 for(let i=0;i<L;i+=10)map.lineTo(...xy(route[i]))
 map.closePath();map.lineWidth=18;map.strokeStyle='#0c1525c9';map.stroke();map.lineWidth=6;map.strokeStyle='#ffffffd9';map.stroke()
 for(let o of [...cars,{z,id:0}]){
 let [a,b]=xy(sample(o.z));map.beginPath();map.arc(a,b,o.id?6:11,0,tau);map.fillStyle=o.id?'#ff703b':'#d9ff30';map.fill();map.lineWidth=2;map.strokeStyle='#101522';map.stroke()
 }
}
function notify(msg,d=1){toast=msg;life=d}
function topSpeed(){return T.top/T.scale/3.6}
function opponents(dt){
 draft=false
 for(let bot of cars){
 let dist=bot.z-z,k=bend(bot.z+44),local=mod(dist+L/2,L)-L/2
 let avoid=0
 for(let other of cars){
 if(other!==bot&&other.z>bot.z&&other.z<bot.z+15&&Math.abs(other.x-bot.x)<2.55)avoid=bot.x>other.x?2.9:-2.9
 }
 let aim=clamp(bot.lane+Math.sin(bot.z*.007+bot.id)*1.2+avoid+clamp(k*270,-2,2),-6.4,6.4)
 bot.x+=(aim-bot.x)*dt*1.65
 let target=T.top*(.876+bot.skill+clamp(-dist*.00041,-.045,.122))*clamp(1-Math.abs(k)*18,.65,1)
 bot.fire=mod(clock+bot.id*2.81,14)<1.18;bot.slow=target<bot.v-15
 bot.v+=clamp((target+(bot.fire?T.top*.17:0)-bot.v)*1.7,-135*T.scale,(54+bot.id)*T.scale)*dt
 bot.z+=bot.v/3.6/T.scale*dt
 if(local>3&&local<35&&Math.abs(bot.x-x)<1.85)draft=true
 if(!flight&&!airborne(bot.z)&&Math.abs(local)<3.65&&Math.abs(bot.x-x)<2.24&&immunity<=0){
 let s=x>bot.x?1:-1
 side=s*7.6;bot.x=clamp(bot.x-s*.95,-6.4,6.4)
 speed*=.82;hit=.52;immunity=.68;shake=1;note(74,.16);notify('CONTACT',.5)
 }
 }
 rank=1+cars.filter(bot=>bot.z>z).length
}
function step(dt){
 if(state==='count'){
 let prev=Math.ceil(cd);cd-=dt
 if(prev!==Math.ceil(cd))note(cd>0?420:880,.14)
 if(cd<=0){state='run';cd=-.6;notify('GO!',.72)}
 return
 }
 if(state!=='run')return
 clock+=dt;life-=dt;immunity-=dt;hit=Math.max(0,hit-dt*1.9);shake=Math.max(0,shake-dt*3);padTime-=dt
 let turn=Number(!!(keys.right||keys.ArrowRight||keys.KeyD))-Number(!!(keys.left||keys.ArrowLeft||keys.KeyA))
 if(demoState){
 const ahead=Math.min(...jumps.map(a=>mod(a-z,L)))
 const target=1.7*Math.sin(z*.023)+clamp(bend(z+23)*360,-2,2)
 turn=clamp((target-x)*.47-side*.064,-1,1)
 keys={nitro:boost>0&&(ahead<60||(!flight&&boost>55&&Math.abs(bend(z+45))<.002))}
 }
 braking=!!(keys.ArrowDown||keys.KeyS||keys.brake)
 let throttle=keys.up||keys.ArrowUp||keys.KeyW||touch||kind==='cruise'
 let vel=speed/T.top,k=bend(z+9)
 steer+=(turn-steer)*(1-Math.exp(-dt*(turn?10:15)))
 // Mild steering assistance, with more lateral load in fast corners.
 let pull=clamp(k*760,-8,8)*vel*vel*(kind==='cruise'?.24:1)
 let target=steer*(7.8+4*vel)-pull
 if(!turn)target-=x*(kind==='cruise'?.88:.15)
 side+=(target-side)*(1-Math.exp(-dt*(braking?11:8)))
 x+=side*dt*clamp(vel*4,0,1)
 lean+=((clamp(k*6,-.079,.079)*(track===2?1.75:.65)-steer*.029)*Math.min(1,vel)-lean)*dt*4.5
 if(Math.abs(x)>7.25){
 x=Math.sign(x)*7.22;side=-Math.sign(x)*3
 if(immunity<=0){speed*=kind==='cruise'?.94:.62;shake=1;hit=.58;immunity=.63;note(64,.15);notify('WALL',.5)}
 }
 let manual=(keys.Space||keys.nitro||keys.ShiftLeft)&&boost>0&&!braking
 thrust=!!(manual||padTime>0)&&!braking
 if(manual&&padTime<=0)boost=Math.max(0,boost-dt*27)
 else if(!(keys.Space||keys.nitro||keys.ShiftLeft))boost=Math.min(100,boost+dt*(draft?22:5.6))
 let limit=thrust?T.max:T.top*(throttle?1:.943)
 let accel=braking?-148:(hit>.22&&kind!=='cruise')?-18:thrust?131:limit<speed?-66:(throttle?76:62)*(1-.62*Math.min(1,vel))
 speed=clamp(speed+dt*T.scale*(accel-Math.abs(steer)*vel*7),0,T.max)
 if(!braking&&Math.abs(speed-limit)<1.6*T.scale)speed=limit
 if(thrust)shake=Math.max(shake,.18)
 if(flight)speed=Math.max(speed,T.top*.82)
 let prev=z;z+=speed/3.6/T.scale*dt;airflow+=speed*dt/T.scale
 jumpStep(prev,dt);peak=Math.max(peak,speed);opponents(dt)
 let strip=pad(Math.floor(z/3)*3),n=Math.floor(z/384)
 if(!flight&&strip!==null&&Math.abs(x-strip)<2.23&&lastPad!==n){
 lastPad=n;padTime=1.35;boost=Math.min(100,boost+18);note(760,.16);notify('BOOST PAD',.8)
 }
 if(Math.floor(prev/L)!==Math.floor(z/L)){
 if(demoState){first=!first;show()}
 laps.push(clock-lapTime);lapTime=clock
 if(kind!=='cruise'&&laps.length===(kind==='trial'?1:2)){finish();return}
 notify('LAP '+laps.length+'   '+fmt(laps[laps.length-1]),1.9);note(720,.22)
 }
}
let audio,master,motor,high,rumble,whoosh
function sound(){
 if(muted||!window.AudioContext)return
 if(!audio){
 audio=new AudioContext();master=audio.createGain();master.gain.value=0;master.connect(audio.destination)
 motor=audio.createOscillator();motor.type='sawtooth';high=audio.createOscillator();high.type='triangle'
 rumble=audio.createBiquadFilter();rumble.type='lowpass'
 motor.connect(rumble);high.connect(rumble);rumble.connect(master);motor.start();high.start()
 let buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 let src=audio.createBufferSource();src.buffer=buf;src.loop=true;whoosh=audio.createGain()
 let filter=audio.createBiquadFilter();filter.frequency.value=1120;src.connect(filter);filter.connect(whoosh);whoosh.connect(master);src.start()
 }
 audio.resume()
}
function note(hz,len){
 if(!audio||muted)return
 let o=audio.createOscillator(),v=audio.createGain();o.frequency.value=hz;v.gain.value=.11;v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+len);o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+len)
}
function mix(){
 if(!audio)return
 let now=audio.currentTime,r=speed/T.top,gear=Math.min(5,Math.floor(r*5.65))
 let freq=track===2?88+r*137:48+r*101+(r*5.65-gear)*44
 motor.frequency.setTargetAtTime(freq,now,.05);high.frequency.setTargetAtTime(freq*(track===2?2.49:1.51),now,.06)
 rumble.frequency.setTargetAtTime(230+350*r,now,.1);whoosh.gain.setTargetAtTime(r*r*(thrust?3.4:1.72),now,.05)
 master.gain.setTargetAtTime(!muted&&(state==='run'||state==='count')?.069:0,now,.025)
}
function toggleSound(){
 muted=!muted;sound();mix();note(510,.15)
 $('speaker').setAttribute('d',muted?'m17 9 6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q6 7 0 14')
}
function recordKey(){return 'redlineJump-'+track+'-'+kind}
function records(){
 rec=0;try{rec=Number(localStorage.getItem(recordKey()))||0}catch{}
}
function select(i,mode){
 if(starting)return;
 flight=null;lift=kick=0;dirty=true;track=i;T=tracks[i];kind=mode;build();records()
 for(let j=0;j<3;j++)$('c'+j).setAttribute('aria-pressed',String(i===j))
 for(let m of ['race','trial','cruise'])$(m).setAttribute('aria-pressed',String(kind===m))
 if(ready&&paints[0]!== (track===2?images.jet:images.gt))paint()
 z=track===0?105:track===1?278:132;speed=steer=x=side=lean=hit=shake=0;cars=[];thrust=braking=false
 $('go').textContent=ready?'スタート　↗':'準備中'
 $('hint').textContent=touch?'自動加速　｜　左右で操舵・減速とブーストは長押し':'← →　ステアリング　　 ↑　加速　　 ↓　ブレーキ　　 SPACE　ブースト　　 C　視点　　 B　背景　　 P　停止'
}
for(let i=0;i<=4;i++)$('time'+i).onclick=()=>chooseTime(i)
function nextSky(){chooseTime((timeMode+1)%5)}
$('skySwitch').onclick=nextSky
$('worldSwitch').onclick=nextWorld
$('worldstandard').onclick=()=>chooseWorld('standard')
$('worldspace').onclick=()=>chooseWorld('space')
let savedWorld='standard'
try{savedWorld=localStorage.getItem('redlineWorld')||'standard'}catch{}
chooseWorld(savedWorld)
let savedTime=0
try{savedTime=Number(localStorage.getItem('redlineSky'))}catch{}
chooseTime([0,1,2,3,4].includes(savedTime)?savedTime:0)
let demoState=null
$('demo').onclick=()=>{
 if(!ready||starting||state!=='menu')return
 demoState={kind,first};select(track,'cruise');start()
}
$('stopDemo').onclick=home
function show(){
 $('demo').hidden=state!=='menu';$('stopDemo').hidden=!demoState||state==='pause'

 dirty=true
 let menu=state==='menu'
 $('skySwitch').hidden=menu;$('worldSwitch').hidden=menu;$('menu').hidden=!menu;$('help').hidden=!menu;$('badge').hidden=!menu
 $('camera').style.marginLeft=menu?'0':'auto'
 $('hud').hidden=menu||state==='result';$('pause').hidden=menu
 $('ctrl').hidden=!!demoState||!touch||state==='pause'
 $('shade').hidden=!['pause','result','help'].includes(state)
 $('camera').textContent=first?'車載':'後方'
 $('map').hidden=kind==='cruise'&&!demoState
 mix()
}
let starting=false, colorRivals=false;
try{colorRivals=localStorage.getItem('redlineColorRivals')==='true'}catch{}
function rivalToggle(){
 $('rivalMode').textContent='色違い：'+(colorRivals?'ON':'OFF');
 $('rivalMode').setAttribute('aria-pressed',String(colorRivals));
 $('rivalStatus').textContent='';
}
$('rivalMode').onclick=()=>{if(starting)return;colorRivals=!colorRivals;try{localStorage.setItem('redlineColorRivals',String(colorRivals))}catch{};rivalToggle()};
rivalToggle();
async function start(){
 if(!ready||starting)return;
 if((kind==='race'||demoState)&&!colorRivals){
 starting=true;const oldState=state,oldTrack=track,oldKind=kind;
 $('go').disabled=true;$('rivalStatus').textContent='対戦車両を読み込み中…';
 let ok=false;try{ok=await prepareRivals()}finally{starting=false;$('go').disabled=false}
 if(state!==oldState||track!==oldTrack||kind!==oldKind)return;
 if(!ok){colorRivals=true;rivalToggle();paint()}
 $('rivalStatus').textContent='';
 }else paint();
 sound();keys={};flight=null;lift=kick=0;state='count';cd=3;boost=100
 z=x=speed=steer=side=hit=lean=immunity=shake=life=clock=lapTime=padTime=peak=airflow=0
 lastPad=-1;braking=thrust=draft=false;cars=[];laps=[];rank=(kind==='race'||demoState)?8:1
 if(kind==='race'||demoState)for(let i=0;i<7;i++){
 cars.push({x:(i%2?1:-1)*3.25,z:8+i*7.4,v:0,lane:(i%3-1)*4.25,skill:i*.019,slow:false,fire:false,id:i+1})
 }
 show();note(420,.14);hud()
}
function dialog(id,title,body,button){
 state=id;keys={};show()
 $('tag').textContent=T.name+'　/　'+(kind==='race'?'RACE':kind==='trial'?'TIME ATTACK':'FREE RUN')
 document.querySelector('h2').textContent=title;$('stats').innerHTML=body
 $('resume').textContent=button;$('again').hidden=id!=='pause'
}
function finish(){
 let win=!rec||clock<rec
 if(win){rec=clock;try{localStorage.setItem(recordKey(),String(rec))}catch{}}
 let title=kind==='race'?(rank===1?'優勝！':rank+' 位 / 8'):'FINISH'
 dialog('result',title,'<strong>'+fmt(clock)+'</strong>'+(win?'　<b>自己ベスト</b>':'')+'<br>最速ラップ　'+fmt(Math.min(...laps))+'<br>最高速度　'+Math.round(peak)+' km/h<br>コース自己ベスト　'+fmt(rec),'もう一度走る')
 note(783,.4)
}
let resumeState
function pause(){
 if(state==='pause'){state=resumeState;show();return}
 if(!['count','run'].includes(state))return
 resumeState=state
 dialog('pause','一時停止','走行距離　'+(z*T.scale/1000).toFixed(2)+' km<br>最高速度　'+Math.round(peak)+' km/h<br>経過時間　'+fmt(clock)+(rec?'<br>自己ベスト　'+fmt(rec):''),'レースに戻る')
}
function help(){
 dialog('help','遊び方','自動で加速します。PCでは ↑ でさらに加速。<br>← → または A・D で操舵。↓ または S で減速。<br>Space 長押しでブースト。水色の加速帯に乗ると残量も回復。前の車のすぐ後ろでは回復が速くなります。<br>スマホは画面下のボタンを長押し。<br>C で視点切替、P で一時停止。<br>T または時間帯ボタンで景色を変更。自動は60秒で一周します。<br>B または背景ボタンで標準／宇宙を切替。<br>オレンジの踏切で自動ジャンプ。直前にブーストで飛距離アップ。<br>フリー走行は他車なしで何周でも走れます。DEMOは対戦相手7台と自動走行します。','スタート')
}
function home(){if(demoState){kind=demoState.kind;first=demoState.first;demoState=null}state='menu';clock=0;keys={};select(track,kind);show()}
function camera(){first=!first;show();if(state==='run')notify(first?'ON BOARD':'CHASE',.72)}
function hud(){
 let lap=laps.length+1
 $('pos').innerHTML=demoState?'<b>'+rank+'</b> / 8<small>DEMO　LAP '+lap+'</small>':kind==='race'?'<b>'+rank+'</b> / 8<small>LAP　'+Math.min(lap,2)+' / 2</small>':kind==='trial'?'<small>TIME ATTACK</small>'+((L-z)*T.scale/1000).toFixed(2)+' km':'<small>FREE RUN</small>'+(z*T.scale/1000).toFixed(2)+' km'
 $('timer').innerHTML=fmt(clock)+'<small>'+(rec?'BEST　'+fmt(rec):kind==='cruise'?'MAX　'+Math.round(peak)+' KM/H':T.name)+'</small>'
 $('km').textContent=Math.round(speed);$('fill').style.width=boost+'%';$('fill').style.background=thrust?'#32ffff':'#d9ff30'
 $('charge').textContent='BOOST　'+Math.floor(boost)+'%'
 $('count').textContent=state==='count'?Math.ceil(cd):''
 let k=bend(z+Math.max(28,speed/T.scale*.27))
 $('alert').textContent=jumpLabel()||(life>0?toast:thrust?'BOOST':draft?'SLIPSTREAM':Math.abs(k)>.005&&speed>T.top*.71?(k>0?'右カーブ　❯❯':'❮❮　左カーブ'):'')
 if(kind!=='cruise'||demoState)minimap()
}
function paint(){
 if(!oak){oak=foliage();stand=grandstand()}
 let base=track===2?images.jet:images.gt;
 paints=[base];
 if(!colorRivals)return;
 for(let i=1;i<=7;i++){
 let item=document.createElement('canvas');item.width=512;item.height=256;
 let p=item.getContext('2d');
 p.filter='hue-rotate('+[0,194,57,128,262,321,36,160][i]+'deg) saturate(1.35)';
 p.drawImage(base,0,0,512,256);paints.push(item);
 }
}
async function prepareRivals(){
 const k=track===2?'jet':'gt',base=images[k];
 const selected=new URL(base.assetPath||base.src,location.href).href;
 const names=await assetNames(k);
 const paths=names.map(n=>'assets/'+k+'/'+encodeURIComponent(n)).filter(p=>new URL(p,location.href).href!==selected);
 const candidates=(await Promise.all(paths.map(async path=>{try{const im=new Image();im.src=assetURL(path);await im.decode();return im}catch{return null}}))).filter(Boolean);
 if(!candidates.length||images[k]!==base||(track===2?'jet':'gt')!==k)return false;
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 let result=[base];while(result.length<8)result.push(...shuffle([...candidates]).slice(0,8-result.length));
 paints=result;return true;
}
for(let i=0;i<3;i++){
 track=i;T=tracks[i];build()
 $('c'+i).querySelector('span').textContent=(L*T.scale/1000).toFixed(2)+' km　/　'+T.max+' km/h'
 $('c'+i).onclick=()=>select(i,kind)
}
for(let m of ['race','trial','cruise'])$(m).onclick=()=>select(track,m)
$('go').onclick=$('again').onclick=start;$('home').onclick=home
$('audio').onclick=toggleSound;$('camera').onclick=camera;$('pause').onclick=pause;$('help').onclick=help
$('resume').onclick=()=>state==='pause'?pause():start()
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}}
for(let id of ['left','right','brake','nitro']){
 let b=$(id)
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[id]=true}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys[id]=false
}
window.onblur=()=>{keys={};if(state==='run'||state==='count')pause()}
document.onvisibilitychange=()=>{if(document.hidden)window.onblur()}
window.onkeydown=e=>{
 if($('assetDialog').open||starting)return
 let k=e.code
 if(!/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Key[WASDPCMTB]|Space|ShiftLeft|Enter|Escape)$/.test(k))return
 if(e.target.tagName==='BUTTON'&&k==='Enter'&&state==='menu')return
 e.preventDefault();keys[k]=true;if(e.repeat)return
 if(demoState&&k==='Escape'){home();return}
 if(k==='KeyT')nextSky()
 else if(k==='KeyB')nextWorld()
 else if(k==='KeyM')toggleSound()
 else if(k==='KeyC')camera()
 else if(k==='KeyP'||k==='Escape'){if(state==='help'||state==='result')home();else pause()}
 else if(state==='menu'&&k.startsWith('Arrow'))select(mod(track+(k==='ArrowLeft'||k==='ArrowUp'?-1:1),3),kind)
 else if(k==='Enter'||k==='Space'){
 if(state==='pause')pause()
 else if(['menu','help','result'].includes(state))start()
 }
}
window.onkeyup=e=>keys[e.code]=false
function frame(time){
 let dt=Math.min(.095,(time-last)/1000);last=time
 if(state==='run'||state==='count'){
 let n=Math.ceil(dt/.009)
 for(let i=0;i<n;i++)step(dt/n)
 tick++;hud();mix()
 }
 if(state==='menu'){
 if(dirty){draw();dirty=false}
 }else if(['run','count'].includes(state)||dirty){draw();dirty=false}
 requestAnimationFrame(frame)
}
select(0,'race');show()
const files={sky:'assets/sky/default.webp',day:'assets/day/default.webp',jet:'assets/jet/default.webp',gt:'assets/gt/default.webp',cosmos:'assets/cosmos/default.webp'}
document.documentElement.style.setProperty('--sky','url("'+assetURL(files.sky)+'")')
Promise.all(Object.entries(files).map(([key,path])=>new Promise((ok,bad)=>{
 let i=images[key]=new Image();i.onload=ok;i.onerror=bad;i.assetPath=path;i.src=assetURL(path)
}))).then(async()=>{await locker(images,k=>{if(k==='sky'||k==='day')chooseWorld('standard');if(k==='cosmos')chooseWorld('space');document.documentElement.style.setProperty('--sky','url("'+images.sky.src+'")');paint();dirty=true});ready=true;$('go').disabled=false;select(track,kind);requestAnimationFrame(frame)}).catch(()=>{$('go').disabled=false;$('go').textContent='再読み込み';$('go').onclick=()=>location.reload()})
