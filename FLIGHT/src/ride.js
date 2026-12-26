'use strict'
const $=s=>document.getElementById(s),canvas=$('ride'),c=canvas.getContext('2d',{alpha:false}),chart=$('chart').getContext('2d')
let prices=[39154.85,37869.51,37667.41,38468.63,38525.95,39101.82,38126.33,35909.70,31458.42,34675.46,35089.62,34831.15,35025,36232.51,36442.43,36726.64,38062.67,37388.62,38062.92,37951.80,38211.01,38364.27,38110.22,38288.62,38371.76,38362.53,38647.75]
let dates='0724 0725 0726 0729 0730 0731 0801 0802 0805 0806 0807 0808 0809 0813 0814 0815 0816 0819 0820 0821 0822 0823 0826 0827 0828 0829 0830'.split(' ')
const {sin,cos,atan,hypot,PI,floor,abs,min,max}=Math,clamp=(x,a,b)=>max(a,min(b,x)),rand=i=>((sin(i*17.37+24)*45678)%1+1)%1
const original=prices.slice(),originalDates=dates.map(x=>'2024.'+x.slice(0,2)+'.'+x.slice(2))
dates=originalDates.slice()
let elevation=1,span=86,end=26*span,low=31458.42,high=39154.85,scale=.04,scene=0,custom=false
function parseData(raw){
 const rows=raw.replace(/^\uFEFF/,'').split(/\r\n?|\n/),values=[],days=[]
 let dated,prev=0
 rows.forEach((row,idx)=>{
 let line=row.trim(),bad=msg=>{throw Error((idx+1)+'行目　'+msg)}
 if(!line||line.startsWith('#'))return
 if(!values.length&&/^(日付|年月日|date|終値|close|price)(?:[,\s;]|$)/i.test(line.replaceAll('"','')))return
 let m=line.match(/^"?(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})"?[\s,;]+(.+)$/)
 if(dated!==undefined&&dated!==!!m)bad('日付の有無を統一してください')
 dated=!!m
 if(m){
 let y=+m[1],mo=+m[2],d=+m[3],stamp=Date.UTC(y,mo-1,d),t=new Date(stamp)
 if(t.getUTCFullYear()!==y||t.getUTCMonth()+1!==mo||t.getUTCDate()!==d)bad('日付を確認してください')
 if(values.length&&stamp<=prev)bad('日付は重複なしで古い順にしてください')
 prev=stamp;days.push(t.toISOString().slice(0,10).replaceAll('-','.'));line=m[4].trim()
 }else days.push('#'+(values.length+1))
 line=line.replace(/^"([^"]+)"$/,'$1')
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(line))bad('終値を数値で指定してください')
 let n=Number(line.replaceAll(',',''))
 if(!(n>0&&n<=1e9))bad('終値の範囲を確認してください')
 values.push(n)
 if(values.length>10000)bad('最大10,000件です')
 })
 if(values.length<2)throw Error('2件以上の終値を入力してください')
 return [values,days]
}
function restart(values,days,isCustom){
 prices=values;dates=days;custom=isCustom
 low=min(...prices);high=max(...prices)
 let biggest=prices.reduce((a,v,i)=>max(a,abs(v-prices[max(i-1,0)])),0)
 scale=custom?min(310/(high-low||1),178/(biggest||1)):.04
 span=max(86,Math.ceil(960/(prices.length-1)));end=span*(prices.length-1)
 cache.clear();z=time=0;speed=39;
 
}


const wave=v=>v*2*PI/end
function height(v){let t=wave(v);return 105+Math.sqrt(elevation)*(17*sin(2*t)+6*sin(5*t)+3*cos(3*t))}
function path(v){let t=wave(v),a=[3,2,3,4][track];return (end/2236)**.55*(36*sin(a*t)+10*sin((a+3)*t))}
function frameAt(z,roll=1){
 let x=path(z),y=height(z),yaw=atan((path(z+1)-path(z-1))/2),pitch=atan((height(z+1)-height(z-1))*.5*cos(yaw))
 let bank=roll*clamp((path(z+10)+path(z-10)-2*x)*.42,-.7,.7)
 let a=cos(yaw),b=sin(yaw),u=cos(pitch),v=sin(pitch),g=cos(bank),h=sin(bank)
 return {x,y,z,pitch,yaw,bank,r:[a*g+b*v*h,-u*h,-b*g+a*v*h],up:[a*h-b*v*g,u*g,-b*h-a*v*g],f:[b*u,v,a*u]}
}
let W,H,F,cam,z=0,speed=39,time=0,rate=1,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,sky=new Image()
function resize(){let d=min(devicePixelRatio,1.6,Math.sqrt(1900000/(innerWidth*innerHeight)));W=canvas.width=Math.round(innerWidth*d);H=canvas.height=Math.round(innerHeight*d)}
window.onresize=resize;resize()
function point(x,y,z){
 let a=x-cam.x,b=y-cam.y,d=z-cam.z
 let dot=t=>a*t[0]+b*t[1]+d*t[2],depth=dot(cam.f)
 if(depth<.25)return null
 let k=F/depth
 return [W/2+dot(cam.r)*k,H*.49-dot(cam.up)*k,k]
}
function poly(color,...p){
 if(p.includes(null))return
 c.beginPath();for(let v of p)c.lineTo(v[0],v[1]);c.closePath();c.fillStyle=color;c.fill()
}
function line(color,w,a,b){
 if(!a||!b)return
 c.strokeStyle=color;c.lineWidth=max(.35,w);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()
}
function side(p,s,h=0){return point(...['x','y','z'].map((k,i)=>p[k]+p.r[i]*s+p.up[i]*h))}
const cache=new Map()
function flightFrame(i){
 if(!cache.has(i)){
 if(cache.size>2400)cache.clear()
 cache.set(i,frameAt(i))
 }
 return cache.get(i)
}
const names=['TOKYO','FUJI','PACIFIC','TOKYO NIGHT'];let worlds=new Image()

function tunnel(v){let t=(v+end)%end;return [0.32,0.78].some(n=>abs(t-n*end)<min(65,end*.052))}
function tube(i,p,q,k,sub){
 const n=16
 function ring(frame){
 let pts=[]
 for(let j=0;j<n;j++)pts.push(side(frame,12*cos(2*PI*j/n),12*sin(2*PI*j/n)))
 return pts
 }
 let a=ring(p),b=ring(q)
 let gate=!tunnel(i-1)||!tunnel(i+1)
 for(let j=0;j<n;j++){
 let l=(j+1)%n
 let col=['#354251','#3e4957','#4c5b6a','#374450','#293641','#364152','#30394b','#2a3649','#303b4a','#253241','#202b3c','#1a2435','#192334','#202b3c','#283343','#303a47'][j]
 let light=0.13+0.07*cos(i*.25)
 poly(col,a[j],a[l],b[l],b[j])
 if(j>=2&&j<=6)poly('rgba(6,10,19,'+light+')',a[j],a[l],b[l],b[j])
 line(col,k*.05,a[j],a[l])
 if(!sub&&(i%6===0||gate)){
 line('#111d2a',k*(gate?.55:.16),a[j],a[l])
 line(gate?'#ffe6ae':'#637580',k*.044,a[j],a[l])
 }
 if(j===1||j===7||j===9||j===15){
 line('#0f1b2c',k*.38,a[j],b[j])
 line(j>8?'#ffb15a':'#71c8ff',k*.13,a[j],b[j])
 line('#fffcec',k*.047,a[j],b[j])
 }else line('#142233',k*.034,a[j],b[j])
 }
}

function skybox(){
 c.save();c.translate(W/2,H*.49);c.rotate(cam.bank)
 let m=hypot(W,H),pitchOffset=F*cam.pitch*.64
 let edge=(H*abs(cos(cam.bank))+W*abs(sin(cam.bank)))*.54
 let w=max(m*1.57,H*2.9,(edge-pitchOffset)/.256),h=w*.4,top=pitchOffset-h*.34
 let day=scene===1||scene===2||scene>=4
 let zenith=['#050c25','#1260bc','#79557c','#091f63'][scene]||"#254467",ground=['#08122c','#224338','#05475a','#0c152e'][scene]||"#122334"
 c.fillStyle=zenith;c.fillRect(-m,-m,2*m,2*m)
 if(extra()){
 const [im,sy,sh]=extra()
 c.drawImage(im,0,sy,im.width,sh,-w*.5-cam.yaw*w*.205,top,w,h)
 }else if(scene>=4){
  const {img,row,count}=backgrounds[scene],part=img.height/count
  const sw=min(img.width,(part-4)*2.5),sh=sw/2.5
  c.drawImage(img,(img.width-sw)/2,row*part+(part-sh)/2,sw,sh,-w*.5-cam.yaw*w*.205,top,w,h)
 }
 else if(!scene)c.drawImage(sky,-w*.5-cam.yaw*w*.205,top,w,h)
 else c.drawImage(worlds,1,(scene-1)*418+3,1252,411,-w*.5-cam.yaw*w*.205,top,w,h)
 let fade=c.createLinearGradient(0,top,0,top+h*.21)
 fade.addColorStop(0,zenith);fade.addColorStop(1,zenith+'00')
 c.fillStyle=fade;c.fillRect(-m,top-2,2*m,h*.21+2)
 c.fillStyle='#bedbffb0'
 if(!day)for(let i=0;i<420;i++){
 let y=top+h*(.14-rand(i+18)*1.6)
 if(y>-m&&y<m)c.fillRect((rand(i)-.5)*2*m-cam.yaw*F*.5,y,1.6,1.6)
 }
 let a=c.createLinearGradient(0,top+h*.89,0,top+h);a.addColorStop(0,'#04112c00');a.addColorStop(1,ground)
 c.fillStyle=a;c.fillRect(-m,top+h*.89,2*m,2*m+h);c.restore()
}
function tower(i,s,j){
 let n=i*377+s*71+j*1321,zz=i*32+rand(n)*8,xx=path(zz)+s*(26+rand(n+2)*15+j*41),w=7+rand(n+1)*4
 let y=max(8,height(zz)*(j?.45:.58)+rand(n+9)*(j?179:142)-56)
 let a=point(xx-w,y,zz),b=point(xx+w,y,zz),d=point(xx+w,-25,zz),e=point(xx-w,-25,zz)
 if(!a||!b||!d||!e)return
 if(min(a[0],b[0],d[0],e[0])>W*1.25||max(a[0],b[0],d[0],e[0])<-W*.25)return
 let inner=xx-s*w,l=point(inner,y,zz+22),r=point(inner,-25,zz+22)
 c.globalAlpha=clamp(1-(zz-z-32)/285,.02,1)*.74
 poly('#101e3c',a,b,d,e);poly('#07152e',s>0?a:b,l,r,s>0?e:d)
 let tint=rand(n+88)>.55?'#80dcff':'#ffbd85'
 let step=max(a[2]<2?10:4,Math.ceil(y/44))
 for(let k=3;k<y+15;k+=step){
 let p=point(xx-w,y-k,zz),q=point(xx+w,y-k,zz)
 if(!p||!q)continue
 line('#314360',a[2]*1.6,p,q)
 if(a[2]>3)for(let j=0;j<7;j++){
 if(rand(n+k*7+j)>.68){
 let f=(j+.15)/7,g=(j+.85)/7
 line(rand(n+j+k)>.6?tint:'#7792b1',a[2]*1.22,[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f],[p[0]+(q[0]-p[0])*g,p[1]+(q[1]-p[1])*g])
 }}
 else if(rand(n+k)>.7)line(tint,a[2],p,q)
 if(j===0)line('#283e65',a[2],s>0?p:q,point(inner,y-k,zz+22))
 }
 for(let k=-.7;k<1;k+=.38)line('#0a1731',a[2]*1.3,point(xx+k*w,y,zz),point(xx+k*w,-25,zz))
 poly('#263454',a,b,point(xx+w,y,zz+22),point(xx-w,y,zz+22))
 line(i%3?'#69cfff':'#fb5480',a[2]*.65,a,b)
 if(i%3===0)line('#ff386c',a[2]*.5,a,e)
 c.globalAlpha=1
}
function airspace(){
 if(scene===2){
  const horizon=H*.49+F*cam.pitch*.64
  c.save();c.translate(W/2,horizon);c.rotate(cam.bank)
  const water=c.createLinearGradient(0,0,0,H)
  water.addColorStop(0,'#337aa200');water.addColorStop(.34,'#156389de');water.addColorStop(1,'#022c4a')
  c.fillStyle=water;c.fillRect(-W*2,0,W*4,H*3);c.restore()
 }

 const start=floor(z)-16
 let upcoming=gates.filter(g=>g.d>=z-16&&g.d<=z+285)
 if(z+285>=end)upcoming.push(...gates.filter(g=>g.d+end<=z+285).map(g=>({...g,d:g.d+end})))
 let planes=rivals.map(r=>({...r,d:z+((r.distance-distance+end*20+10)%end)-10})).filter(r=>r.d>z-8&&r.d<z+285).sort((a,b)=>a.d-b.d)
 for(let i=start+302;i>=start;i--){
  const p=flightFrame(i),mid=side(p,0),k=mid?min(mid[2],350):1
  c.globalAlpha=clamp((start+302-i)/100,0,1)
  if(tunnel(i)){
   if(i%3===0||!tunnel(i-1)){
    let stride=3-((i%3+3)%3)
    while(stride>1&&!tunnel(i+stride-1))stride--
    tube(i,p,flightFrame(i+stride),k,0)
   }
   if(!tunnel(i-1))ring(p,12,'#ff6034',0)
  }else{
   if(i%5===0)for(let s of [-1,1]){
    line('#07183099',k*.18,side(p,s*8,-4),side(flightFrame(i+4),s*8,-4))
    line('#9dfbff',k*.08,side(p,s*8,-4),side(flightFrame(i+4),s*8,-4))
    if(i%20===0)line('#ff7036',k*.26,side(p,s*8,-4),side(p,s*8,-1.8))
   }
  if(scene===2&&i%5===0){
   for(let j=0;j<6;j++){
    let x=path(i)+(rand(i*11+j)-.5)*180
    line('#b3ffff99',k*.074,point(x,24,i),point(x+rand(j+i)*3,24,i))
   }
  }
  if(i%37===0&&i>z+15){
   const s=rand(i)>.5?1:-1,ox=s*(12+rand(i+9)*40)
   for(let j=0;j<6;j++){
    let m=side(p,ox+rand(i+j)*21-10,-9+rand(j+i*4)*11)
    if(!m)continue
    let r=m[2]*(4+rand(j)*9)
    if(r>W*2||m[0]+r<0||m[0]-r>W)continue
    const g=c.createRadialGradient(m[0],m[1],0,m[0],m[1],r)
    g.addColorStop(0,scene===0||scene===3?'#acb6eb26':'#ffffff52')
    g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(m[0]-r,m[1]-r,2*r,2*r)
   }
  }

  }
  while(upcoming.length&&floor(upcoming.at(-1).d)===i){
    let g=upcoming.pop();ring(frameAt(g.d),g.finish?9:4.5,g.finish?'#fff4bf':'#49fff0',g.x,g.finish)
  }
  while(planes.length&&floor(planes.at(-1).d)===i){
   let r=planes.pop(),b=racerFrame(r.d,r.lane)
   b.y+=r.alt
   if(r.d<z+5)c.globalAlpha*=clamp((r.d-z+7)/12,.1,1)
   aircraft(b,r.model,r.color)
  }
 }
 c.globalAlpha=1
}
function chaseCamera(){
 const body= racerFrame(z,lane),angle=.14
 cam=racerFrame(z,lane,.28)
 const up=cam.up.slice()
 for(let i=0;i<3;i++){
  cam[['x','y','z'][i]]+=4.16*up[i]-13.5*body.f[i]
  cam.f[i]=body.f[i]*cos(angle)-up[i]*sin(angle)
  cam.up[i]=up[i]*cos(angle)+body.f[i]*sin(angle)
 }
 cam.pitch-=angle
 return banked(body,lean*.48)
}
function aircraft(b,model,override){
 if(pictures.has(model)){
  const pos=point(b.x,b.y,b.z),img=pictures.get(model)
  if(!pos)return
  const width=min(pos[2]*10,H*.49*img.width/img.height,W*.8),height=width*img.height/img.width
  c.save();c.translate(pos[0],pos[1]);c.rotate(-Math.asin(clamp(b.r[1],-1,1))-(cam.bank||0))
  c.drawImage(img,-width/2,-height/2,width,height);c.restore();return
 }
 if(model==='jet')return fighter(b,override)
 const jet=model==='jet',bi=model==='bi',paper=model==='paper'
 const paint=override|| (jet?'#b6cddd':bi?'#ffb800':'#ed3018'),shade=jet?'#354962':bi?'#a44109':'#830e1d',glint=jet?'#fff':bi?'#fff477':'#ff8253'
 const P=(x,d,h=0)=>point(...['x','y','z'].map((k,i)=>b[k]+b.r[i]*x+b.up[i]*h+b.f[i]*d))
 const center=P(0,0);if(!center||!P(0,4)||!P(0,-5))return;const K=center[2]
 for(let s of [-1,1]){
  const tip=paper?4.4:jet?4.6:5
  let x=tip*s,d=paper?-2:jet?-1.9:.3
  if(!paper)for(let j=0;j<16;j++){
   let f=j/16,t=(j+1)/16
   line('rgba(243,255,255,'+(.66*(1-f))+')',K*(.038+.09*f),P(x+s*f*.45,d-9*f,.2+.08*sin(j*.4-time*7)),P(x+s*t*.45,d-9*t,.2+.08*sin((j+1)*.4-time*7)))
  }
  if(paper){
   poly(s>0?'#f9faf7':'#d8eafa',P(0,4),P(x,-2,.34),P(s*.26,-2.8))
   poly('#87aacf',P(0,4),P(s*.26,-2.8),P(0,-3,-.8))
   poly(override||'#f34c24',P(x,-2,.34),P(x*.8,-.8,.27),P(x*.78,-2.17,.26))
   continue
  }
 }
 if(paper)return
 if(!jet){
  const hub=P(0,3.35,.12);if(!hub)return
  c.save();c.globalAlpha=.23;c.fillStyle='#fbfffc';c.beginPath();c.arc(hub[0],hub[1],hub[2]*1.85,0,2*PI);c.fill()
  for(let j=0;j<9;j++){
   let a=time*41+j*2*PI/3+j*.06
   line('#192736',K*.13,hub,P(1.8*cos(a),3.35,1.8*sin(a)))
  }
  c.restore()
 }
 function wing(y){
  for(let s of [-1,1]){
   const edge=(t,front)=>P(s*t*(jet?4.6:5),front?(jet?2.7-t*4.35:1.56-.63*t):(jet?-1.52-.62*t:-.61+.38*t),y+t*.23)
   poly(shade,edge(0,1),edge(1,1),edge(1,0),edge(0,0))
   for(const [a,d,col] of [[0,.63,paint],[.63,.74,'#fcf6e2'],[.74,.79,paint],[.79,.83,'#fffcf1'],[.83,1,paint]]){
    poly(col,edge(a,1),edge(d,1),edge(d,0),edge(a,0))
   }
   line(glint,K*.056,edge(0,1),edge(1,1));line(shade,K*.075,edge(0,0),edge(1,0))
   line(s<0?'#ff3d28':'#30ffbd',K*.09,edge(1,1),edge(1,0))
  }
 }
 wing(-.08)
 function loft(rings,colors){
  for(let j=1;j<rings.length;j++){
   function v(t,l){const [d,r,h]=rings[t];return P(r*cos(l*PI/10),d,h+r*sin(l*PI/10))}
   for(let l=0;l<10;l++){
    let col=colors[l];const pts=[v(j-1,l),v(j-1,l+1),v(j,l+1),v(j,l)]
    poly(col,...pts);line(col,1,pts[0],pts[3])
   }
  }
 }
 loft([[3.5,.1,0],[2.5,.62,0],[.2,.72,0],[-1.7,.5,0],[-3.4,jet?.48:.19,.12]],[shade,shade,paint,paint,paint,glint,glint,paint,paint,shade])
 loft([[1.7,.12,.54],[.64,.51,.61],[-.3,.47,.59],[-1.14,.1,.53]],['#06172a','#112f49','#205574','#4b91b0','#89d6ed','#dcfaff','#4289b6','#24658a','#10395f','#051223'])
 if(bi){
  for(let s of [-1,1])for(let x of [1.4,3.9])line('#342f26',K*.068,P(s*x,.05,.12),P(s*x,1.1,1.35))
  wing(1.2)
 }
 for(let s of [-1,1]){
  poly(paint,P(0,-1.93,.25),P(2.14*s,-2.96,.31),P(2.02*s,-3.6,.28),P(0,-3.47,.21))
  line(shade,K*.055,P(2.02*s,-3.6,.28),P(0,-3.47,.21))
  let x=jet?s*.51:s*.08
  poly(s===1?paint:shade,P(0,-1.85,.24),P(x,-3,1.55),P(x,-3.51,1.52),P(x,-3.56,.18))
  line('#fff3d5',K*.07,P(x,-3.54,.45),P(x,-3.51,1.34))
 }
 if(jet){
  let m=P(0,-3.5,.04);if(!m)return;c.fillStyle='#273750';c.beginPath();c.arc(...m.slice(0,2),K*.47,0,7);c.fill()
  line('#ffae4d',K*.42,m,P(0,-4.7-.3*sin(time*45),.05))
 }
}
function cockpit(mode){
 const metal=mode==='bi'?'#ec9e09':mode==='jet'?'#8192aa':'#db3925'
 c.save();c.translate(W/2,H);const a=min(W/1.6,H)
 if(mode==='paper'){
  for(let s of [-1,1])poly(s<0?'#d8ecff':'#fff',[0,-a*.3],[s*a*.44,0],[0,0])
  c.restore();return
 }
 if(mode!=='jet'){
  c.globalAlpha=.2
  for(let j=0;j<3;j++){
   const r=time*39+j*2*PI/3
   line('#122335',a*.027,[0,-a*.16],[a*.45*cos(r),a*(-.16+.45*sin(r))])
  }c.globalAlpha=1
 }
 function arc(rx,ry,color){
  c.beginPath();c.ellipse(0,0,a*rx,a*ry,0,PI,2*PI);c.fillStyle=color;c.fill()
 }
 arc(.71,.253,metal);arc(.66,.235,'#42546a');arc(.65,.222,'#101d2b')
 for(let j=-2;j<=2;j++){
  c.save();c.translate(a*j*.174,-a*(.114-.011*j*j))
  let r=a*(j?.068:.086)
  c.fillStyle='#030c18';c.beginPath();c.arc(0,0,r,0,2*PI);c.fill();c.strokeStyle='#7697ae';c.lineWidth=2;c.stroke()
  for(let i=0;i<30;i++){let u=i*PI/15;line('#e1f8ff',1,[r*.9*cos(u),r*.9*sin(u)],[r*(i%5?.81:.7)*cos(u),r*(i%5?.81:.7)*sin(u)])}
  let t=-3+(j===0?speed*.028:1.24+j*.4+cam.pitch)
  line('#ff7537',3,[0,0],[r*.68*cos(t),r*.68*sin(t)])
  c.restore()
 }
 c.restore()
}
let ac,vol,filter,hum,enabled=false
$('audio').onclick=()=>{
 if(!ac){
 ac=new AudioContext();let buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 let src=ac.createBufferSource();src.buffer=buf;src.loop=true;filter=ac.createBiquadFilter();vol=ac.createGain();vol.gain.value=0
 src.connect(filter).connect(vol).connect(ac.destination);src.start()
 hum=ac.createOscillator();hum.type="triangle";let amp=ac.createGain();amp.gain.value=.17;hum.connect(amp).connect(vol);hum.start()
 }
 ac.resume();enabled=!enabled;$('sound').setAttribute('d',enabled?'M17 8q4 4 0 8m3-11q6 7 0 14':'m17 10 5 5m0-5-5 5');mix()
}
function mix(){if(!ac)return
 let t=ac.currentTime;vol.gain.setTargetAtTime(enabled&&!paused&&!document.hidden ? .32 : 0,t,.06)
 filter.frequency.setTargetAtTime((mode!=='free'&&tunnel(z)?.45:1)*(300+speed*speed*.32),t,.06);hum.type=$('vehicle').value==='paper'?'sine':'triangle';hum.frequency.setTargetAtTime($('vehicle').value==='paper'?0:($('vehicle').value==='jet'?102:43)+speed*.74+sin(time*21)*3,t,.03)
}
let drafting=false;let track=0,mode='race',state='menu',lane=0,lean=0,boost=100,distance=0,elapsed=0,cd=0,clock=0,last=0,peak=0,hits=0,combo=0,life=0,flash=0,turbo=false,lock=false,ready=false
let rivals=[],gates=[],laps=[],next=0,section=0,keys=new Set(),courses=[[original,originalDates]],recordKey='',best=0
const all=s=>[...document.querySelectorAll(s)],fmt=t=>new Date(Math.round(t*1000)).toISOString().slice(t>=3600?11:14,23),rank=()=>1+rivals.filter(r=>r.distance>distance).length
const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=col;c.fill()}
function banked(b,a){
 let {r,up}=b
 return {...b,r:r.map((v,i)=>v*cos(a)-up[i]*sin(a)),up:up.map((v,i)=>v*cos(a)+r[i]*sin(a))}
}
function racerFrame(d,l,roll=1){
 let b=frameAt(d,roll)
 for(let i=0;i<3;i++)b[['x','y','z'][i]]+=b.r[i]*l
 return b
}
function ring(b,r,col,x,finish){
 const P=(a,R)=>side(b,x+R*cos(a),R*sin(a)),center=side(b,x)
 if(!center)return
 const k=center[2]
 for(let j=0;j<48;j++){
  let a=j*PI/24,u=a+PI/24,p=P(a,r),q=P(u,r)
  line('#081933',k*.4,p,q)
  line(finish?(j%2?'#0d1528':'white'):j%12<2?'#ff6b29':col,k*.24,p,q)
  if(!finish){line(col+'55',k*.62,p,q);line('#ffffff',k*.055,p,q)}
  if(j%12===0)poly(col,P(a-.095,r-.2),P(a+.095,r-.2),P(a,r-.78))
 }
}
function fighter(b,accent='#ff5420'){
 const P=(x,d,h=0)=>point(b.x+x*b.r[0]+d*b.f[0]+h*b.up[0],b.y+x*b.r[1]+d*b.f[1]+h*b.up[1],b.z+x*b.r[2]+d*b.f[2]+h*b.up[2])
 let o=P(0,0);if(!o||!P(0,-5))return
 let k=o[2],steel='#667e9e',dark='#102039',white='#f5faff',hot=turbo||state==='menu'
 function face(col,...v){poly(col,...v.map(a=>P(...a)))}
 for(let s of [-1,1]){
  let tip=P(s*5,-1.8,.19)
  line('#e5ffff65',k*.035,tip,P(s*5.4,-14,.24))
  face(steel,[s*.4,3],[s*5,-1.6,.18],[s*5,-2.3,.13],[s*.5,-1.8])
  face(white,[s*.4,3,.07],[s*5,-1.6,.2],[s*5,-2.14,.16],[s*.5,-1.53,.1])
  face(dark,[s*.6,2.9,.1],[s*4.1,-1.93,.19],[s*2.4,-1.65,.17],[s*.6,.4,.16])
  face(accent,[s*1,2.42,.12],[s*5,-1.6,.22],[s*5,-2.16,.2],[s*4.38,-2.06,.2])
  face(dark,[s*5,-1.6,.2],[s*5.22,-2.45,.72],[s*5,-2.2,.15])
  line('#ffd7ac',k*.045,P(s*.6,2.8),tip)
  if(tip)dot(...tip.slice(0,2),k*.052,s>0?'#55ffdd':'#ff3812')
 }
 function shell(x,rows,colors){
  for(let j=1;j<rows.length;j++){
   function v(i,a){let [d,r,h]=rows[i];return P(x+r*cos(a),d,h+r*sin(a))}
   for(let i=0;i<colors.length;i++){
    let a=PI*i/colors.length,u=PI*(i+1)/colors.length
    let p=v(j-1,a),q=v(j,a)
    poly(colors[i],p,q,v(j,u),v(j-1,u));line(colors[i],.95,p,q)
   }
  }
 }
 shell(0,[[5.8,.03,.05],[3,.56,.1],[1,.88,.13],[-2,.78,.05],[-3.8,.24,.05]],[dark,steel,'#a4b8ce',white,accent,accent,'#ffd0a1',white,'#b7cbe0',dark])
 shell(0,[[3.6,.08,.48],[2.1,.48,.65],[1,.54,.72],[.1,.28,.84]],['#041325','#0a253f','#215a81','#469ec0','#c5f9ff','#367798','#112d49','#071322'])
 for(let s of [-1,1]){
  face(steel,[s*.65,-1.5],[s*2.86,-3.8,.16],[s*2.72,-4.3,.12],[s*.5,-3.58])
  face(white,[s*.65,-1.45,.12],[s*2.86,-3.8,.2],[s*2.72,-4.18,.18],[s*.5,-3.45,.09])
  face(accent,[s*1.1,-2,.17],[s*2.86,-3.8,.2],[s*2.72,-4.18,.18])
  shell(s*.79,[[1.95,.18,.1],[.6,.55,.1],[-2.55,.53,.05],[-3.34,.42,.04]],[dark,steel,'#b7c2d8',white,white,'#adc0d5',steel,dark])
  face(dark,[s*.83,-.6,.52],[s*1.67,-3.08,2.22],[s*1.72,-3.7,2.23],[s*1.05,-3.25,.23])
  face(accent,[s*.83,-.6,.52],[s*1.67,-3.08,2.22],[s*1.72,-3.7,2.23],[s*1.57,-3.55,1.76])
  line(white,k*.055,P(s*1.33,-2.7,1.42),P(s*1.5,-3.51,1.5))
  const m=P(s*.79,-3.4,.04),tail=P(s*.79,-(hot?8:4.3)-.26*sin(44*time),.04)
  if(!m)continue
  let [x,y,K]=m
  for(let [r,col] of [[.45,dark],[.38,steel],[.32,'#031123'],[.255,hot?'#34cbff':'#ff6934'],[.16,'#fff7dd']])dot(x,y,K*r,col)
  if(tail){
   let flame=c.createLinearGradient(x,y,tail[0],tail[1])
   flame.addColorStop(0,'#fff');flame.addColorStop(.32,hot?'#42edffcf':'#ffa94c99');flame.addColorStop(1,'#128aff00')
   poly(flame,P(s*.79-.24,-3.4),P(s*.79+.24,-3.4),tail)
   let halo=c.createRadialGradient(x,y,0,x,y,K*1.1)
   halo.addColorStop(0,hot?'#6dffffcf':'#ffab5abb');halo.addColorStop(1,'#00aaff00');dot(x,y,K*1.1,halo)
  }
 }
}
function photo(ctx,w,h,id,pan=0){
 let img=id?worlds:sky,sw=img.width,sh=id?411:img.height,y=id?(id-1)*418+3:0
 let f=max(w/sw,h/sh),x=(w-sw*f)*([.12,.8,.08,.97][id]+pan)
 ctx.drawImage(img,0,y,sw,sh,x,(h-sh*f)*.5,sw*f,sh*f)
}
function lobby(){
 const portrait=W<=H,model=$('vehicle').value
 if(extra()){
 const [im,y,h]=extra(),scale=max(W/im.width,H/h)
 c.drawImage(im,0,y,im.width,h,(W-im.width*scale)/2,(H-h*scale)/2,im.width*scale,h*scale)
 }else photo(c,W,H,scene,.025*sin(clock*.27))
 if(model==='none')return
 let a=.43+.06*sin(clock*.46),p=.63+.04*cos(clock*.7)
 cam={x:0,y:0,z:0,r:[1,0,0],up:[0,1,0],f:[0,0,1]}
 F=(portrait?W*.092:min(W*.047,H*.079))*20
 let b=banked({x:0,y:0,z:20,r:[cos(a),0,-sin(a)],up:[-sin(a)*sin(p),cos(p),-cos(a)*sin(p)],f:[sin(a)*cos(p),sin(p),cos(a)*cos(p)]},-.3+.07*sin(clock*.81))
 c.save();c.translate(portrait?0:W*.238,H*(portrait?-.059:-.056)+H*.01*sin(clock*1.4))
 aircraft(b,model);c.restore()
}
function guide(){
 const g=gates[next]
 if(!g||g.finish||cd>0||state==='finish')return
 const w=min(W*.27,H*.35),y=H*(W<H?.69:.78),k=w/16
 c.save()
 c.translate(W/2,y)
 line('#001329aa',k*.57,[-w/2,0],[w/2,0])
 line('#fff9',k*.07,[-w/2,0],[w/2,0])
 line('#51ffeb',k*.32,[(g.x-2.55)*k,0],[(g.x+2.55)*k,0])
 poly('#06152c',[lane*k,-.76*k],[(lane-.61)*k,.55*k],[(lane+.61)*k,.55*k])
 poly('#fff',[lane*k,-.59*k],[(lane-.43)*k,.36*k],[(lane+.43)*k,.36*k])
 c.restore()
}
function render(){
 if(mode==='free'&&state!=='menu')return drawFlight()
 if(state==='menu')return lobby()
 cam=racerFrame(z,lane)
 let surge=clamp((speed-35)/68,0,1)
 F=min(W*.9,H*1.02)*(1-.22*surge)
 const body=$('view').textContent==='後方視点'?chaseCamera():null
 if(!body)for(let i=0;i<3;i++)cam[['x','y','z'][i]]+=cam.up[i]*.52
 skybox()
 if((!scene||scene===3)&&!(tunnel(z-18)&&tunnel(z+42)))for(let i=floor(z/32)+11;i>=floor(z/32)-1;i--)for(let j=1;j>=0;j--)for(let s of [-1,1])tower(i,s,j)
 airspace()
 if(flash>0){c.fillStyle='rgba(89,255,237,'+flash*.6+')';c.fillRect(0,0,W,H)}
 for(let i=0;i<(turbo?92:32);i++){
  let angle=rand(i)*PI*2,r=.32+((rand(i+232)+time*1.8)%1)*.45,x=W*cos(angle),y=H*sin(angle),l=turbo?.22:.075
  line(turbo?'#b5fcff95':'#ffffff36',1.5,[W/2+x*r,H/2+y*r],[W/2+x*(r+l),H/2+y*(r+l)])
 }
 let model=$('vehicle').value
 if(model!=='none'){if(body)aircraft(body,model);else cockpit(model)}
 guide()
}
function beep(f,d=.1){
 if(!enabled||!ac)return
 let source=ac.createOscillator(),gain=ac.createGain()
 source.frequency.value=f;gain.gain.value=.08;gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d)
 source.connect(gain).connect(ac.destination);source.start();source.stop(ac.currentTime+d)
}
function resetInput(){releaseStick();keys.clear();all('.held').forEach(b=>b.classList.remove('held'))}
function setScreen(v){
 state=v;paused=v!=='run';resetInput();mix()
 $('menu').hidden=$('veil').hidden=$('demo').hidden=v!=='menu'
 $('hud').hidden=$('pause').hidden=v==='menu'
 $('help').hidden=v!=='menu'
 $('touch').hidden=mode==='demo'||mode==='free'
 $('flightUI').hidden=mode!=='free'
 $('hud').className=mode==='free'?'flying':''
 canvas.style.pointerEvents=mode==='free'&&state==='run'?'auto':'none'
 $('chart').height=mode==='free'?600:100
 $('chart').width=mode==='free'?600:720
 $('toast').hidden=true;$('count').textContent=''
 $('charge').style.color='white'
 $('panel').close()
 if(v==='run')document.activeElement?.blur()
}
function start(m){
 if(!ready)return
 mode=m;scene=track;rate=+$('speed').value;elevation=+$('elevation').value
 restart(...courses[+$('course').value],!!+$('course').value)
 lane=lean=distance=elapsed=hits=combo=peak=life=flash=next=section=speed=0
 drafting=turbo=lock=false;boost=100;laps=[];cd=m==='demo'?0:3
 gates=[]
 for(let i=0,d=94;d<end-55;i++,d+=118){
  if(!tunnel(d))gates.push({d,x:4.3*sin(i*1.81+track*2)})
 }
 gates.push({d:end,x:0,finish:true})
 const palette=['#3dacff','#ffce18','#34eab6','#ae77ff','#ff891a','#ef53bd','#4496ff']
 let own=$('vehicle').value
 rivals=['race','demo'].includes(m)?palette.map((color,i)=>({distance:18+floor(i/2)*16,lane:(i%2?1:-1)*4.3,alt:i%2?1:-1,model:$('colors').checked&&own!=='none'?own:['bi','jet','standard','paper'][i%4],color})):[]
 recordKey=['sky2',track,end,elevation,mode].join('-');best=0
 try{best=Number(localStorage.getItem(recordKey))||0}catch{}
 if(m==='free'){resetFlight();cd=0;rate=1}
 setScreen('run');beep(450);hud()
}
function notice(msg){life=.95;$('toast').textContent=msg}
function step(dt){
 if(mode==="free")return fly(dt)
 if(cd>0){
  let was=Math.ceil(cd);cd=max(0,cd-dt)
  if(Math.ceil(cd)!==was)beep(cd?440:900,.18)
  return
 }
 let auto=mode==='demo',target=gates[next],steer=auto?clamp((target.x-lane)*1.8,-1,1):Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
 lean+=(steer-lean)*min(1,dt*9);lane=clamp(lane+lean*dt*11,-5.7,5.7)
 let brake=keys.has('ArrowDown')&&!auto
 if(boost>18)lock=false
 turbo=!brake&&!lock&&(auto?sin(elapsed*1.27)>.24:keys.has('Space'))
 boost=clamp(boost+dt*(turbo?-30:4),0,100)
 if(!boost)lock=true
 const draft=rivals.some(r=>r.distance>distance+7&&r.distance-distance<38&&abs(r.lane-lane)<1.9)
 if(draft&&!turbo)boost=min(100,boost+dt*9)
 drafting=draft
 speed+=((brake?27:turbo?115:auto||keys.has('ArrowUp')?(draft?85:79):(draft?67:61))-speed)*min(1,dt*(brake?4:1.65))
 peak=max(peak,speed)
 dt=min(dt,(end-z)/speed)
 elapsed+=dt;time+=dt;life-=dt;flash=max(0,flash-dt);distance+=dt*speed;z+=dt*speed
 rivals.forEach((r,i)=>{
  r.distance+=dt*(1-Math.exp(-elapsed*1.6))*(64+2.6*i+7*sin(elapsed*.77+i*2))
  r.lane=(i%2?1:-1)*(3.9+1.2*sin(elapsed*.96+i))
 })
 if(z>=target.d&&!target.finish){
  if(abs(lane-target.x)<=2.55){
   hits++;combo++;boost=min(100,boost+19);flash=.16
   notice('GATE  ×'+combo+'   /   +19 BOOST');beep(730+min(8,combo)*55)
  }else{combo=0;notice('MISS')}
  next++
 }
 if(z>=end-1e-7){
  laps.push(elapsed);z=next=0;distance=laps.length*end
  if(mode==='race'&&laps.length===2||mode==='time'){finish();return}
  if(laps.length>500&&['free','demo'].includes(mode)){laps=[];distance-=501*end;rivals.forEach(r=>r.distance-=501*end)}
  notice('LAP '+(laps.length+1));beep(1080)
 }
 if(floor(z*4/end)!==section){
  section=floor(z*4/end)
  if($('random').checked)scene=(scene+1+floor(Math.random()*3))%4
 }
}
function hud(){
 if(mode==="free")return instruments()
 $('count').textContent=cd?Math.ceil(cd):elapsed<.7?'GO!':''
 $('toast').hidden=life<=0
 $('pos').innerHTML=(rivals.length?'<b>'+rank()+'</b> / 8':'<b>SOLO</b>')+'<br>'+ (mode==='demo'?'AUTO DEMO':'LAP '+(state==='finish'?laps.length:laps.length+1)+(mode==='race'?' / 2':mode==='time'?' / 1':''))
 $('timer').innerHTML='<b>'+fmt(elapsed)+'</b><br>'+(best?'BEST　'+fmt(best):'GATES　'+hits)
 $('place').textContent=tunnel(z)?'TUNNEL':names[scene]
 $('km').textContent=Math.round(speed*3.6)
 $('charge').textContent='BOOST　'+Math.round(boost)+'%'
 $('charge').style.color=drafting?'#5cfff4':'white'
 $('fuel').value=boost
 $('routeName').textContent=names[track]+'  /  '+floor((state==='finish'?1:z/end)*100)+'%'
 chart.clearRect(0,0,720,100)
 const Y=t=>50-(height(t*end)-105)/Math.sqrt(elevation)*1.4
 for(let pass of [0,1]){
  chart.beginPath()
  for(let i=0;i<=180;i++)chart.lineTo(10+i*700/180,Y(i/180))
  chart.strokeStyle=pass?'#b2d8fa':'#031027';chart.lineWidth=pass?5:11;chart.stroke()
 }
 function marker(t,r,color){chart.beginPath();chart.arc(10+t*700,Y(t),r,0,7);chart.fillStyle=color;chart.fill();chart.strokeStyle='#081528';chart.lineWidth=3;chart.stroke()}
 for(let r of rivals)marker((r.distance%end)/end,8,'#ff8240')
 marker(state==='finish'?1:z/end,11,'#48fff0')
}
function panel(tag,title,msg,actions=false){
 $('tag').textContent=tag;$('title').textContent=title;$('stats').textContent=msg
 $('options').hidden=tag!=='SETTINGS'
 $('again').hidden=$('home').hidden=!actions
 $('resume').textContent=state==='finish'?'もう一度飛ぶ':actions?'再開':'戻る'
 $('again').hidden=state!=='pause'
 $('panel').showModal()
}
function finish(){
 setScreen('finish');beep(1240,.45)
 let mark=''
 if(rate===1&&(!best||elapsed<best)){
  try{localStorage.setItem(recordKey,elapsed);best=elapsed;mark='　NEW BEST'}catch{}
 }
 panel(names[track]+mark,mode==='race'?rank()+' 位  /  8 機':'FINISH','合計　'+fmt(elapsed)+'\n'+laps.map((t,i)=>'LAP '+(i+1)+'　'+fmt(t-(laps[i-1]||0))).join('\n')+'\n最高速度　'+Math.round(peak*3.6)+' km/h\nゲート通過　'+hits+' / '+(gates.length-1)*laps.length,true)
}
function toggle(){
 if(state==='run'){setScreen('pause');panel('FLIGHT PAUSED','一時停止',names[track]+'　'+fmt(elapsed)+(mode==='free'?'\n飛行距離　'+(distance/1000).toFixed(2)+' km　 高度　'+Math.round(ship.y)+' m':''),true)}
 else if(state==='pause')setScreen('run')
}
$('pause').onclick=toggle
$('resume').onclick=()=>state==='finish'?start(mode):state==='pause'?toggle():$('panel').close()
$('panel').oncancel=e=>{if(state!=='menu'){e.preventDefault();toggle()}}
$('again').onclick=()=>start(mode)
$('home').onclick=()=>{scene=track;turbo=false;setScreen('menu')}
$('view').onclick=()=>{$('view').textContent=$('view').textContent==='後方視点'?'操縦席':'後方視点'}
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('settings').onclick=()=>panel('SETTINGS','フライト設定','')
$('help').onclick=()=>panel('PILOT GUIDE','自由飛行','左右で360°旋回、上下で上昇・下降。画面をドラッグしても操縦できます。スマホは下の「旋回・昇降」を押すと平行移動に切り替わります。手を離すと今の方角で水平飛行します。\n\nW / S　加速・減速（停止まで）\nA / D　左右へ水平移動\nR / F　垂直上昇・下降\nSpace　急加速　 H　出発地点に戻る\nC　視点　 M　音声　 P　一時停止\n\nレーダー上の橙色の点が出発地点です。\n\nレースとタイムアタックではコースに沿って飛びます。左右でゲートを狙い、↑で加速、↓で減速、Spaceでブースト。デモはレースの自動飛行です。')
for(let v of [.5,1,1.5,2,5,10,50,100])$('speed').add(new Option(v,v))
$('speed').value='1';$('course').add(new Option('日経平均（内蔵）',0))
$('file').onchange=async e=>{
 let f=e.target.files[0];if(!f)return
 try{
  let bytes=await f.arrayBuffer(),raw
  try{raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{raw=new TextDecoder('shift_jis').decode(bytes)}
  let data=parseData(raw);courses.push(data);$('course').add(new Option(f.name,courses.length-1));$('course').value=courses.length-1;$('warnings').textContent=''
 }catch(err){$('warnings').textContent=err.message}
 e.target.value=''
}
for(let selector of ['[data-id]','[data-mode]'])for(let b of all(selector))b.onclick=()=>{
 for(let t of all(selector))t.classList.toggle('on',t===b)
 if(b.dataset.id!==undefined)scene=track=+b.dataset.id
 if(b.dataset.mode){
 const free=b.dataset.mode==='free'
 $('hint').textContent=free?'← →　旋回　　 ↑ ↓　上昇・下降　　 W S　加速・減速　　 C　視点　　 P　停止':'← →　左右移動　　 ↑　加速　　 ↓　減速　　 SPACE　ブースト　　 C　視点　　 P　停止'
 $('go').textContent=free?'飛び立つ　↗':'スタート　↗'
 }
}
$('go').onclick=()=>start(document.querySelector('nav .on').dataset.mode)
$('demo').onclick=()=>start('demo')
window.onkeydown=e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('select,input'))return
 if(state==='run'&&mode==='free'&&e.code==='KeyH'){if(!e.repeat)resetFlight();return}
 if(state==='run'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight','KeyR','KeyF'].includes(e.code)){e.preventDefault();keys.add(e.code);return}
 if(e.repeat)return
 if(e.code==='KeyP'||e.code==='Escape'&&state==='run'){e.preventDefault();toggle()}
 if($('panel').open)return
 if(e.code==='KeyC'||e.code==='KeyV')$('view').click()
 if(e.code==='KeyM')$('audio').click()
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{resetInput();if(state==='run'&&mode!=='demo')toggle()}
document.onvisibilitychange=()=>{if(document.hidden&&state==='run')toggle();mix()}
for(let b of all('[data-key]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);b.classList.add('held')}
 b.onlostpointercapture=b.onpointercancel=()=>{keys.delete(b.dataset.key);b.classList.remove('held')}
}
function loop(t){
 let dt=last?min(.1,(t-last)/1000):0;last=t
 if(state==='menu'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){clock+=dt;time+=dt}
 if(state==='run'){
  let left=dt*rate
  while(left>0&&state==='run'){let slice=min(left,1/90);step(slice);left-=slice}
  hud();mix()
 }
 render();requestAnimationFrame(loop)
}
// Free flight uses world coordinates in metres. North is +Z.
const TAU=2*PI,ship={},stick={x:0,y:0,id:null},city=()=>scene===0||scene===3
const wrapAngle=a=>((a%TAU)+TAU)%TAU
const terrainCache=new Map()
function releaseStick(){
 stick.id=null;stick.x=stick.y=0
 $('stick').firstElementChild.style.transform=''
}
for(const pad of [canvas,$('stick')]){
 pad.onpointerdown=e=>{
  if(mode!=='free'||state!=='run'||stick.id!==null)return
  const r=pad.getBoundingClientRect(),fixed=pad!==canvas
  Object.assign(stick,{id:e.pointerId,cx:fixed?r.x+r.width/2:e.clientX,cy:fixed?r.y+r.height/2:e.clientY,scale:fixed?r.width*.39:min(110,innerHeight*.2)})
  pad.setPointerCapture(stick.id);pad.onpointermove(e)
 }
 pad.onpointermove=e=>{
  if(e.pointerId!==stick.id)return
  const dx=(e.clientX-stick.cx)/stick.scale,dy=(stick.cy-e.clientY)/stick.scale
  let len=hypot(dx,dy),gain=clamp((len-.08)/.92,0,1)/max(.001,len)
  stick.x=dx*gain;stick.y=dy*gain
  $('stick').firstElementChild.style.transform='translate('+stick.x*32+'px,'+-stick.y*32+'px)'
 }
 pad.onlostpointercapture=pad.onpointercancel=e=>{if(e.pointerId===stick.id)releaseStick()}
}
let translateMode=false
function controlMode(v){
 translateMode=v
 $('motion').textContent=v?'平行移動':'旋回・昇降'
 $('motion').setAttribute('aria-pressed',String(v))
}
$('motion').onclick=()=>controlMode(!translateMode)
function resetFlight(){
 controlMode(false)
 terrainCache.clear()
 Object.assign(ship,{x:0,y:city()?224:scene===1?255:146,z:0,yaw:0,roll:0,pitch:0,turn:0,slide:0,lift:0,power:64,assist:false})
 time=elapsed=distance=0;speed=64;turbo=false;resetInput()
}
const cell=88
function district(i,j){
 let k=i*10007+j*177.71,n=rand(k)
 let dry=abs(i-2.65*sin(j*.43))>1.32
 let skyscraper=dry&&n>.16
 return {dry,h:skyscraper?22+122*rand(k+3)**2+98*(n>.91):0,w:17+11*rand(k+7),n}
}
function relief(i,j){
 let key=i+','+j
 if(terrainCache.has(key))return terrainCache.get(key)
 if(terrainCache.size>12500)terrainCache.clear()
 let q=sin(i*.36+j*.13)+.75*cos(j*.42-i*.23)+.45*sin(j*.68+i*.35)+.18*(rand(i*313+j)-.5)
 let h=scene===1?67*(q-.72)+max(0,485-51*hypot(i-7,j-15)):53*(q-.88)
 terrainCache.set(key,h);return h
}
function ground(x,z){
 let a=x/cell,b=z/cell
 if(city()){
  let i=Math.round(a),j=Math.round(b),block=district(i,j)
  return abs(a-i)*cell<block.w+7&&abs(b-j)*cell<block.w+7?block.h:0
 }
 let i=floor(a),j=floor(b),u=a-i,v=b-j
 const A=max(0,relief(i,j)),B=max(0,relief(i+1,j)),C=max(0,relief(i+1,j+1)),D=max(0,relief(i,j+1))
 return u>v?A+(B-A)*u+(C-B)*v:A+(D-A)*v+(C-D)*u
}
function fly(dt){
 const held=k=>+keys.has(k),s=ship
 const turn=clamp(held('ArrowRight')-held('ArrowLeft')+stick.x,-1,1)
 const climb=clamp(held('ArrowUp')-held('ArrowDown')+stick.y,-1,1)*($('invert').checked?-1:1)
 const smooth=(old,target,rate)=>old+(target-old)*(1-Math.exp(-rate*dt))
 s.power=clamp(s.power+(held('KeyW')-held('KeyS'))*dt*48,0,132)
 turbo=keys.has('Space')
 speed=smooth(speed,turbo?182:s.power,2.9)
 if(speed<.05)speed=0
 s.turn=smooth(s.turn,translateMode?0:turn,6.7);s.roll=smooth(s.roll,s.turn*.88,5)
 s.yaw=wrapAngle(s.yaw+s.turn*dt*(1.18-speed*.0026)*Number($('sens').value))
 s.pitch=smooth(s.pitch,translateMode?0:climb*.94,4)
 s.slide=smooth(s.slide,clamp(held('KeyD')-held('KeyA')+(translateMode?turn:0),-1,1)*42,5)
 s.lift=smooth(s.lift,clamp(held('KeyR')-held('KeyF')+(translateMode?climb:0),-1,1)*50,5)
 const forward=speed*cos(s.pitch),dx=sin(s.yaw)*forward+cos(s.yaw)*s.slide,dz=cos(s.yaw)*forward-sin(s.yaw)*s.slide
 s.x+=dx*dt;s.z+=dz*dt
 const oldY=s.y,desired=s.y+dt*(speed*sin(s.pitch)+s.lift)
 let safe=ground(s.x,s.z)+12
 // Look ahead to soften clearance corrections at rooftops.
 for(let i=1;i<=12;i++){
  let t=i*.1
  safe=max(safe,ground(s.x+t*dx,s.z+t*dz)+12-102*t)
 }
 s.y=clamp(desired,safe,1800)
 s.assist=s.y>desired+.0001
 distance+=hypot(dt*dx,dt*dz,s.y-oldY);elapsed+=dt;time+=dt
}
function axes(a,p,b){
 let ca=cos(a),sa=sin(a),cp=cos(p),sp=sin(p)
 return banked({yaw:a,pitch:p,bank:b,r:[ca,0,-sa],up:[-sa*sp,cp,-ca*sp],f:[sa*cp,sp,ca*cp]},b)
}
function worldCamera(){
 const s=ship,rear=$('view').textContent==='後方視点'
 const b=Object.assign(axes(s.yaw,s.pitch,s.roll-.008*s.slide),{x:s.x,y:s.y,z:s.z})
 const a=s.yaw-(rear?s.turn*.105:0)
 cam=axes(a,s.pitch-(rear?.125:.038),s.roll*(rear?.24:.64))
 const back=rear?19:0,rise=rear?3.25:.65
 for(let i=0;i<3;i++){
  let k=['x','y','z'][i]
  cam[k]=s[k]-cam.f[i]*back+cam.up[i]*rise
 }
 F=min(W*.88,H*.98)*(1-.14*speed/182)
 return rear?b:null
}
// Project a photo panorama behind the moving near terrain.
function atmosphere(range){
 const r=hypot(W,H),offset=F*Math.tan(cam.pitch),a=wrapAngle(cam.yaw+PI)-PI
 c.save();c.translate(W/2,H*.49);c.rotate(cam.bank)
 const top=['#05164c','#1268cd','#285c9c','#010820'][scene],fog=['#cc7382','#b5dded','#ffd7aa','#334a88'][scene]
 const g=c.createLinearGradient(0,offset-F*.85,0,offset+F*.18)
 g.addColorStop(0,top);g.addColorStop(.85,fog);g.addColorStop(1,fog)
 c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r)
 let img=scene?worlds:sky,sy=scene?(scene-1)*418+3:0,sh=scene?411:img.height
 if(extra())[img,sy,sh]=extra()
 const w=PI*F,h=w*clamp(sh/img.width,.32,.65),y=offset-h*[.48,.44,.32,.39][scene]
 const center=-a*F+.12*F
 for(let i=-3;i<=3;i++){
  let x=center+i*w
  if(abs(x)>r+w/2)continue
  c.save();c.translate(x,0);if(i%2)c.scale(-1,1)
  c.drawImage(img,0,sy,img.width,sh,-w/2-1,y,w+2,h)
  c.restore()
 }
 const fade=c.createLinearGradient(0,y,0,y+h)
 fade.addColorStop(0,top);fade.addColorStop(.21,top+'00');fade.addColorStop(.47,fog+'00');fade.addColorStop(.99,fog)
 c.fillStyle=fade;c.fillRect(-r,y-1,2*r,h+2);c.fillStyle=top;c.fillRect(-r,-r*3,2*r,max(0,3*r+y))
 const under=c.createLinearGradient(0,offset,0,offset+F*.95)
 under.addColorStop(0,fog+'00');under.addColorStop(.63,fog);under.addColorStop(1,city()?'#192646':'#127795')
 c.fillStyle=under;c.fillRect(-r,offset,r*2,r*3)
 if(scene===3||scene===0){
  c.fillStyle='#b3dbff99'
  for(let i=0;i<320;i++){
   let y=offset-F*(.54+rand(i)*1.7)
   let x=(wrapAngle(rand(i+15)*TAU-a)-PI)*F
   if(abs(x)<r&&abs(y)<r)c.fillRect(x,y,1.4,1.4)
  }
 }
 c.restore()
}
// Clip terrain faces against the camera near plane before projecting.
function local(x,y,z){
 x-=cam.x;y-=cam.y;z-=cam.z
 return [x*cam.r[0]+y*cam.r[1]+z*cam.r[2],x*cam.up[0]+y*cam.up[1]+z*cam.up[2],x*cam.f[0]+y*cam.f[1]+z*cam.f[2]]
}
function face3(col,pts,edge=false){
 let list=pts
 if(pts.some(v=>v[2]<1)){
  list=[];let prev=pts.at(-1)
  for(let p of pts){
   if((p[2]<1)!==(prev[2]<1)){
    let t=(1-prev[2])/(p[2]-prev[2])
    list.push([prev[0]+(p[0]-prev[0])*t,prev[1]+(p[1]-prev[1])*t,1])
   }
   if(p[2]>=1)list.push(p)
   prev=p
  }
  if(list.length<3)return
 }
 c.beginPath()
 for(let v of list)c.lineTo(W*.5+F*v[0]/v[2],H*.49-F*v[1]/v[2])
 c.closePath();c.fillStyle=col;c.fill()
 if(edge){c.strokeStyle=col;c.lineWidth=.9;c.stroke()}
}
function building(t){
 let {x,z,i,j,d}=t,{h,w,n}=d
 if(!d.dry)return
 let square=(w,y)=>[local(x-w,y,z-w),local(x+w,y,z-w),local(x+w,y,z+w),local(x-w,y,z+w)]
 face3('#17243e',square(44,0),true)
 face3(n<.16?'#203e46':'#34415b',square(39,.25))
 let warm=scene===0?'#ffb074':'#69caff'
 if(t.range<1200){
  line(warm,1.25,point(x-41,.6,z-41),point(x+41,.6,z-41))
  line('#ff855e',1,point(x-41,.6,z-41),point(x-41,.6,z+41))
 }
 if(!h)return
 const roof=square(w,h),base=square(w,0)
 const wall=(k,l,tint)=>{
  face3(tint,[base[k],base[l],roof[l],roof[k]])
  if(t.range>860)return
  let p=roof[k],q=roof[l],b=base[k],a=base[l]
  const between=(u,v,f)=>[u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f,u[2]+(v[2]-u[2])*f]
  for(let r=5;r<h-2;r+=t.range>550?12:7){
   let v=rand(i*67+j*414+r+k)
   if(v<.21)continue
   let L=between(p,b,r/h),R=between(q,a,r/h)
   if(L[2]<2||R[2]<2)continue
   let f=v>.7?.34:.04,u=v<.45?.63:.96
   let A=between(L,R,f),B=between(L,R,u)
   line(v>.77?'#ffcf89':v>.51?'#86bee9':'#506d96',min(14,F*2/L[2]),[W/2+A[0]*F/A[2],H*.49-A[1]*F/A[2]],[W/2+B[0]*F/B[2],H*.49-B[1]*F/B[2]])
  }
 }
 if(cam.z<z-w)wall(0,1,'#263251')
 if(cam.z>z+w)wall(2,3,'#192748')
 if(cam.x<x-w)wall(3,0,'#122039')
 if(cam.x>x+w)wall(1,2,'#374261')
 if(cam.y>h){
  face3(scene===0?'#685872':'#42567a',roof)
  if(t.range<650){
   face3('#263553',square(w*.54,h+.5))
   face3('#556582',square(w*.42,h+1.1))
   if(n>.64)line('#ffe3ad',1.5,point(x-w,h+.1,z+w),point(x+w,h+.1,z+w))
  }
 }
 if(h>125){
  line(warm,2,point(x-w,h,z-w),point(x+w,h,z-w))
  let m=point(x,h+2,z);if(m)dot(m[0],m[1],clamp(m[2]*.85,1,4),'#ff4253')
 }
}
function land(t){
 let {x,z,i,j}=t
 const a=relief(i,j),b=relief(i+1,j),d=relief(i,j+1),e=relief(i+1,j+1)
 const A=local(x,max(0,a),z),B=local(x+cell,max(0,b),z),C=local(x+cell,max(0,e),z+cell),D=local(x,max(0,d),z+cell)
 const coastal=scene===2
 function shade(u,v,w,l){
  let m=(u+v+w)/3
  if(max(u,v,w)<=0)return coastal?(m< -65?'#08638d':m< -25?'#008ba0':'#19b9b5'):(m< -45?'#1b628e':'#327e9f')
  if(m<3&&coastal)return '#e8d198'
  let idx=clamp(floor(2.2+l*.045),0,4)
  return (m>365?['#7995b8','#a3bad6','#d1e5f6','#f5faff','#fff'][idx]:m>246?['#455777','#58698a','#757f97','#909aa8','#acabb3'][idx]:['#144457','#206052','#39805b','#649546','#9dbb54'][idx])
 }
 face3(shade(a,b,e,b-a+(b-e)*.45),[A,B,C],true)
 face3(shade(a,d,e,e-d+(a-d)*.45),[A,C,D],true)
 if(max(a,b,d,e)<=0&&t.range<1000)ripples(x,z,i,j)
}
function ripples(x,z,i,j){
 for(let l=0;l<4;l++){
  let k=i*125+j*37+l,u=x+rand(k)*70,v=z+rand(k-423)*84
  line(city()?'#ffab8266':'#b6fff575',1.2,point(u,1,v),point(u+5+4*sin(time*1.5+k),1,v))
 }
}
function landscape(){
 const range=1550+ship.y*.82,rad=Math.ceil(range/cell),ix=Math.round(cam.x/cell),iz=Math.round(cam.z/cell)
 atmosphere(range)
 const cells=[],urban=city()
 for(let i=ix-rad;i<=ix+rad;i++)for(let j=iz-rad;j<=iz+rad;j++){
  let x=i*cell,z=j*cell,dx=x-cam.x+(urban?0:44),dz=z-cam.z+(urban?0:44)
  let r=dx*dx+dz*dz
  if(r>range*range)continue
  let side=dx*cos(cam.yaw)-dz*sin(cam.yaw),ahead=dx*sin(cam.yaw)+dz*cos(cam.yaw)
  let depth=ahead*cos(cam.pitch)-cam.y*sin(cam.pitch)
  if(depth< -180||abs(side)>max(0,depth)*(W/F*.62+.16)+200)continue
  cells.push({x,z,i,j,range:Math.sqrt(r),d:urban?district(i,j):null})
 }
 cells.sort((a,b)=>b.range-a.range)
 for(let t of cells){
  c.globalAlpha=clamp((range-t.range)/(range*.44),0,1)
  if(urban){
   if(t.d.dry)building(t)
   else{
    let {x,z}=t
    face3(scene===0?'#353e63':'#102c55',[local(x-44,0,z-44),local(x+44,0,z-44),local(x+44,0,z+44),local(x-44,0,z+44)],true)
    if(t.range<970)ripples(x-44,z-44,t.i,t.j)
   }
  }else land(t)
 }
 c.globalAlpha=1
}
function drawFlight(){
 const b=worldCamera()
 landscape()
 if(turbo)for(let i=0;i<62;i++){
  let a=TAU*rand(i),t=.28+(time*1.4+rand(i+35))%1*.5,x=W*cos(a),y=H*sin(a)
  line('#efffff75',1.4,[W/2+x*t,H/2+y*t],[W/2+x*(t+.16),H/2+y*(t+.16)])
 }
 let model=$('vehicle').value
 if(model!=='none'){if(b)aircraft(b,model);else cockpit(model)}
 if(!b||model==='none'){
  let x=W*.5,y=H*.49-F*.038
  for(let side of [-1,1])line('#e7ffff',2,[x+side*10,y],[x+side*32,y])
  dot(x,y,3,'white')
 }
}
function radar(){
 let s=ship,r=chart
 r.clearRect(0,0,600,600);r.save();r.translate(300,300)
 function circle(x,y,size,fill,stroke){
  r.beginPath();r.arc(x,y,size,0,TAU)
  if(fill){r.fillStyle=fill;r.fill()}
  if(stroke){r.strokeStyle=stroke;r.lineWidth=5;r.stroke()}
 }
 circle(0,0,288,'#051328cd','#d4f6ffbb');r.clip()
 r.save();r.rotate(-s.yaw)
 let ix=Math.round(s.x/cell),jz=Math.round(s.z/cell)
 for(let i=ix-9;i<=ix+9;i++)for(let j=jz-9;j<=jz+9;j++){
  let h=city()?(district(i,j).dry?95:0):relief(i,j)
  if(h<=0)continue
  r.fillStyle=h>250?'#f1f9ffab':'#70aab887'
  r.fillRect((i*cell-s.x)*.39-16,(s.z-j*cell)*.39-16,30,30)
 }
 circle(0,0,145,null,'#a9faff66')
 r.fillStyle='#fff';r.font='bold 53px Arial';r.textAlign='center';r.fillText('N',0,-219)
 let d=max(1,hypot(s.x,s.z)/620)
 circle(-s.x*.39/d,s.z*.39/d,19,'#ff6a29','white');r.restore()
 r.beginPath();r.moveTo(0,-48);r.lineTo(32,32);r.lineTo(0,18);r.lineTo(-32,32);r.closePath();r.fillStyle='white';r.fill()
 r.restore()
}
function instruments(){
 const s=ship,degree=Math.round(s.yaw*180/PI)%360
 $('compass').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(degree/45)%8]+'   '+String(degree).padStart(3,'0')+'°'
 $('pos').innerHTML='<small>ALTITUDE</small><br><b>'+Math.round(s.y)+'</b> m'
 $('timer').innerHTML='<small>FLIGHT TIME</small><br><b>'+fmt(elapsed).split('.')[0]+'</b>'
 $('place').textContent=names[scene]
 $('km').textContent=Math.round(speed*3.6)
 $('fuel').value=s.power/1.32
 $('charge').textContent='THR '+Math.round(s.power/1.32)+'%'
 $('routeName').textContent='出発点　'+(hypot(s.x,s.z)/1000).toFixed(1)+' km'
 $('tips').hidden=elapsed>7
 $('toast').hidden=!s.assist&&s.y<1800
 $('toast').textContent=s.assist?'高度補正中':'最高高度'
 radar()
}


const pictures=new Map(),backgrounds=new Map()
const bytes64=x=>Uint8Array.from(atob(x),v=>v.charCodeAt(0))
const label64=x=>new TextDecoder().decode(bytes64(x))
function warnAsset(name,msg){$('warnings').textContent+=name+'　'+msg+'　'}
for(const [label,encoded] of /*PACK_DATA*/[]){
 const name=label64(label)
 try{
  const bytes=bytes64(encoded)
  let raw
  try{raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{raw=new TextDecoder('shift_jis').decode(bytes)}
  courses.push(parseData(raw));$('course').add(new Option(name,courses.length-1))
 }catch(e){warnAsset(name,e.message)}
}
async function extras(){
 for(const [kind,label,url] of /*IMAGES*/[]){
  const name=label64(label),img=new Image()
  img.src=url
  try{await img.decode()}catch{warnAsset(name,'画像を読み込めません');continue}
  if(kind==='vehicle'){
   let key='custom'+pictures.size
   pictures.set(key,img);$('vehicle').add(new Option(name,key))
  }else{
   let count=/-3panels\./i.test(name)?3:1
   for(let row=0;row<count;row++){
    const key='bg'+backgrounds.size,height=img.height/count
    backgrounds.set(key,[img,row*height,height])
    $('extraSky').add(new Option(name+(count===3?' '+(row+1):''),key))
   }
   $('bgRow').hidden=false
  }
 }
}
function extra(){return backgrounds.get($('extraSky').value)}
sky.src='tokyo.webp';worlds.src='worlds.webp'
Promise.all([sky.decode(),worlds.decode(),extras()]).then(()=>{
 for(let b of all('[data-id]')){
  let cv=document.createElement('canvas');cv.width=520;cv.height=260;photo(cv.getContext('2d'),520,260,+b.dataset.id);b.append(cv)
 }
 ready=true;$('go').disabled=false;$('go').textContent='飛び立つ　↗';setScreen('menu');requestAnimationFrame(loop)
}).catch(e=>{$('go').textContent='読込エラー';console.error(e)})
