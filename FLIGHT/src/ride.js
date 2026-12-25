'use strict'
const $=s=>document.getElementById(s),canvas=$('ride'),c=canvas.getContext('2d',{alpha:false}),chart=$('chart').getContext('2d')
let prices=[39154.85,37869.51,37667.41,38468.63,38525.95,39101.82,38126.33,35909.70,31458.42,34675.46,35089.62,34831.15,35025,36232.51,36442.43,36726.64,38062.67,37388.62,38062.92,37951.80,38211.01,38364.27,38110.22,38288.62,38371.76,38362.53,38647.75]
let dates='0724 0725 0726 0729 0730 0731 0801 0802 0805 0806 0807 0808 0809 0813 0814 0815 0816 0819 0820 0821 0822 0823 0826 0827 0828 0829 0830'.split(' ')
const {sin,cos,atan,hypot,PI,floor,abs,min,max}=Math,clamp=(x,a,b)=>max(a,min(b,x)),rand=i=>((sin(i*17.37+24)*45678)%1+1)%1
const original=prices.slice(),originalDates=dates.map(x=>'2024.'+x.slice(0,2)+'.'+x.slice(2))
dates=originalDates.slice()
let elevation=1,span=86,end=26*span,low=31458.42,high=39154.85,scale=.04,scene=1,custom=false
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
 cache.clear();z=time=0;speed=39;lastDay=-1;oldW=0
 sync()
}

function height(z){return 105+elevation*(28*sin(z/210)+13*sin(z/83))}
function priceAt(z){
 let t=clamp(z/span,0,prices.length-1),i=min(prices.length-2,floor(t)),f=t-i,a=prices[i],b=prices[i+1]
 function slope(j){let x=prices[j]-prices[j-1],y=prices[j+1]-prices[j];return x*y>0?2*x*y/(x+y):0}
 return (a+(b-a)*f*f*(3-2*f)+f*(1-f)*((1-f)*slope(i)-f*slope(i+1)))
}
const path=z=>38*sin(z/96+.55)+14*sin(z/43+.7)
function frameAt(z,roll=1){
 let x=path(z),y=height(z),yaw=atan((path(z+1)-path(z-1))/2),pitch=atan((height(z+1)-height(z-1))*.5*cos(yaw))
 let bank=roll*clamp((path(z+10)+path(z-10)-2*x)*.37,-.8,.8)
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
const names=['TOKYO','FUJI','PACIFIC','TOKYO NIGHT'],worlds=new Image()
function region(v){return Math.floor(v/(end/4)+.5)}
function tunnel(v){const period=end/4;return abs(v-(floor(v/period)+.5)*period)<min(78,period*.23)}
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
 if(scene>=4){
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
 let y=max(8,height(zz)*(j?.45:.58)+rand(n+9)*(j?236:188)-56)
 let a=point(xx-w,y,zz),b=point(xx+w,y,zz),d=point(xx+w,-25,zz),e=point(xx-w,-25,zz)
 if(!a||!b||!d||!e)return
 if(min(a[0],b[0],d[0],e[0])>W*1.25||max(a[0],b[0],d[0],e[0])<-W*.25)return
 let inner=xx-s*w,l=point(inner,y,zz+22),r=point(inner,-25,zz+22)
 c.globalAlpha=clamp(1-(zz-z-32)/285,.02,1)*.87
 poly('#101e3c',a,b,d,e);poly('#07152e',s>0?a:b,l,r,s>0?e:d)
 let tint=rand(n+88)>.55?'#80dcff':'#ffbd85'
 let step=max(a[2]<2?10:4,Math.ceil(y/90))
 for(let k=3;k<y+15;k+=step){
 let p=point(xx-w,y-k,zz),q=point(xx+w,y-k,zz)
 if(!p||!q)continue
 line('#314360',a[2]*1.6,p,q)
 if(a[2]>2)for(let j=0;j<7;j++){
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
 const start=floor(z)-14
 for(let i=start+300;i>=start;i--){
  const p=flightFrame(i),q=flightFrame(i+1),mid=side(p,0),k=mid?min(mid[2],350):1
  c.globalAlpha=clamp((start+300-i)/100,0,1)
  if(tunnel(i)){
   tube(i,p,q,k,0)
   if(!tunnel(i-1)){
    for(let j=0;j<24;j++){
     const a=j*PI/12,b=a+PI/12
     const edge=(r,u)=>side(p,r*cos(u),r*sin(u))
     const ridge=u=>edge(32+8*sin(3*u)+6*cos(7*u)+max(0,-sin(u))*95,u)
     const face=u=>edge(17+4*sin(5*u),u)
     poly(['#314859','#385467','#455e6a','#4c6975'][j%4],edge(12,a),edge(12,b),face(b),face(a))
     poly(['#476576','#36576b','#617d83'][j%3],face(a),face(b),ridge(b),ridge(a))
     if(sin(a)>.45)poly('#d3e5e8',ridge(a),ridge(b),edge(22+4*sin(7*a),a))
     poly(j%2?'#ff5834':'#fff6d4',edge(12,a),edge(12,b),edge(13,b),edge(13,a))
    }
   }
   continue
  }
  if(i%46===0&&i>0){
   for(let j=0;j<32;j++){
    let a=j*PI/16,b=a+PI/16
    let u=side(p,7*cos(a),7*sin(a)),v=side(p,7*cos(b),7*sin(b))
    line('#14395888',k*.24,u,v)
    line(j%8<2?'#ffbe53':'#99fff3',k*.092,u,v)
   }
  }
  if(scene===2&&i%2===0){
   for(let j=0;j<14;j++){
    let x=path(i)+(rand(i*11+j)-.5)*180
    line('#b3ffff99',k*.074,point(x,24,i),point(x+rand(j+i)*3,24,i))
   }
  }
  if(i%19===0&&i>0){
   const s=rand(i)>.5?1:-1,ox=s*(12+rand(i+9)*40)
   for(let j=0;j<14;j++){
    let m=side(p,ox+rand(i+j)*21-10,-9+rand(j+i*4)*11)
    if(!m)continue
    let r=m[2]*(4+rand(j)*9)
    if(r>W*2||m[0]+r<0||m[0]-r>W)continue
    const g=c.createRadialGradient(m[0],m[1],0,m[0],m[1],r)
    g.addColorStop(0,scene===0||scene===3?'#acb6eb66':'#ffffffa6')
    g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(m[0]-r,m[1]-r,2*r,2*r)
   }
  }
 }
 c.globalAlpha=1
 const fog=tunnel(z)?0:Math.pow(max(0,cos((z-102)*PI/168)),36)
 c.fillStyle='rgba(224,245,255,'+fog*.72+')';c.fillRect(0,0,W,H)
}
function chaseCamera(){
 const body= racerFrame(z,lane),angle=.166
 cam=racerFrame(z,lane,.32)
 const up=cam.up.slice()
 for(let i=0;i<3;i++){
  cam[['x','y','z'][i]]+=4.16*up[i]-13.5*body.f[i]
  cam.f[i]=body.f[i]*cos(angle)-up[i]*sin(angle)
  cam.up[i]=up[i]*cos(angle)+body.f[i]*sin(angle)
 }
 cam.pitch-=angle
 return body
}
function aircraft(b,model,override){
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
   poly('#f34c24',P(x,-2,.34),P(x*.8,-.8,.27),P(x*.78,-2.17,.26))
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
function render(){
 const section=region(z)
 if(section!==previousSection){
  if($('scenery').value==='random'&&previousSection>=0&&section!==0)
   scene=(scene+1+floor(Math.random()*(names.length-1)))%names.length
  previousSection=section
 }
 cam=racerFrame(z,lane)
 let surge=clamp((speed-35)/68,0,1)
 F=min(W*.82,H*1.02)*(1-.23*surge)
 const body=$('view').value==='rear'?chaseCamera():null
 if(!body)for(let i=0;i<3;i++)cam[['x','y','z'][i]]+=cam.up[i]*(.54+.009*sin(z*2))
 skybox()
 if(!scene||scene===3)for(let i=floor(z/32)+17;i>=floor(z/32)-1;i--)for(let j=2;j>=0;j--)for(let s of [-1,1])tower(i,s,j)
 airspace();c.globalAlpha=1;drawRivals()
 for(let i=0;i<84;i++){
 let angle=rand(i)*PI*2,r=.45+((rand(i+232)+time*1.8)%1)*.5,x=W*cos(angle),y=H*sin(angle),l=.055+surge*.22
 line('rgba(197,236,255,'+(.055+surge*.3)*r+')',1.3,[W/2+x*r,H/2+y*r],[W/2+x*(r+l),H/2+y*(r+l)])
 }
 const mode=$('vehicle').value,img=vehicles.get(mode)
 if(body&&!img){
  if(mode!=='none')aircraft(body,mode)
 }else if(img){
  const h=min(H*.36,W*img.height/img.width),w=h*img.width/img.height
  c.drawImage(img,(W-w)/2,H-h,w,h)
 }else if(mode!=='none')cockpit(mode)
 $('veil').style.opacity=0
}
let lastDay=-1
function hud(){
 $('place').textContent=tunnel(z)?'TUNNEL':names[scene]; $('km').textContent=Math.round(speed*3.6);
 $('date').textContent=mode==='demo'?'AUTO DEMO':mode==='race'?'RACE / 2 LAPS':mode==='time'?'TIME ATTACK':'FREE RUN';
 $('quote').textContent=(mode==='race'||mode==='demo')?(1+rivals.filter(r=>r.distance>distance).length)+' / 8':'SOLO';
 $('diff').textContent='LAP '+(Math.floor(distance/end)+1)+'  |  BOOST '+Math.round(boost)+'%';
 $('from').textContent='START';$('to').textContent='FINISH';
 chart.clearRect(0,0,840,160);chart.fillStyle='#ffffff33';chart.fillRect(10,70,820,16);
 for(const r of rivals){chart.fillStyle='#ffae70';chart.fillRect(10+820*((r.distance%end+end)%end)/end,55,8,45)}
 chart.fillStyle='#5cfff1';chart.fillRect(10+820*z/end,42,12,72);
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
 filter.frequency.setTargetAtTime((tunnel(z)?.45:1)*(300+speed*speed*.32),t,.06);hum.type=$('vehicle').value==='paper'?'sine':'triangle';hum.frequency.setTargetAtTime($('vehicle').value==='paper'?0:($('vehicle').value==='jet'?102:43)+speed*.74+sin(time*21)*3,t,.03)
}
function toggle(){paused=!paused;sync()}
function sync(){
 $('symbol').setAttribute('d',paused?'M8 5l11 7-11 7Z':'M8 5v14M16 5v14');$('pause').setAttribute('aria-label',paused?'再生':'一時停止');mix()
}
$('elevation').onchange=e=>{
 const value=Number(e.target.value)
 if(![.5,1,2,5,10].includes(value))return
 elevation=value
 cache.clear()
 oldW=0
 e.target.blur()
}
$('pause').onclick=toggle;$('speed').onchange=e=>{rate=Number(e.target.value);e.target.blur()}
$('full').hidden=!document.fullscreenEnabled;$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
window.onkeydown=e=>{
 if(e.code==='KeyV'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
 $('view').value=$('view').value==='rear'?'seat':'rear';$('view').onchange()
 }
 if(e.code==='Space'&&e.target?.tagName!=='SELECT'){e.preventDefault();if(!e.repeat)toggle()}}
document.onvisibilitychange=mix
$('chart').onpointerdown=e=>{let r=e.target.getBoundingClientRect();z=end*clamp(((e.clientX-r.left)/r.width*840-10)/820,0,1);speed=41;if(sky.naturalWidth&&worlds.naturalWidth){render();hud()}}
let last=0
let mode='demo',distance=0,lane=0,boost=100,rivals=[],keys=new Set(),finished=false;
function racerFrame(d,l,roll=1){let b=frameAt(d,roll);for(let i=0;i<3;i++)b[['x','y','z'][i]]+=b.r[i]*l;return b}
function resetRace(){mode=$('raceMode').value;distance=z=lane=0;speed=39;boost=100;finished=false;paused=false;previousSection=-1;sync();$('warnings').textContent='';
 let own=$('vehicle').value, recolor=$('colors').checked, models=['standard','bi','jet','paper',...vehicles.keys()].filter(v=>v!==own);
 rivals=(mode==='race'||mode==='demo')?Array.from({length:7},(_,i)=>({distance:14+i*9,lane:(i%3-1)*3.2,speed:40+i*1.1,model:recolor?own:models[i%models.length],color:recolor?['#30aaff','#f9ce35','#42d98a','#ab75ef','#ff8035','#f0f4ff','#ef68b1'][i]:null})):[];
}
function drawRivals(){for(const r of [...rivals].sort((a,b)=>b.distance-a.distance)){let d=r.distance-distance;if(d< -8||d>260)continue;let b=racerFrame(z+d,r.lane);let pt=point(b.x,b.y,b.z);if(!pt||pt[2]>180)continue;let img=vehicles.get(r.model);if(img){let w=pt[2]*9,h=w*img.height/img.width;c.drawImage(img,pt[0]-w/2,pt[1]-h/2,w,h)}else aircraft(b,r.model==='none'?'jet':r.model,r.color)}}
function loop(t){let dt=last?min(.05,(t-last)/1000)*rate:0;last=t;
 if(!paused&&!document.hidden&&!finished){let auto=mode==='demo', turbo=boost>0&&(keys.has('Space')||auto&&sin(time*.8)>.75);let target=keys.has('ArrowDown')?22:turbo?108:keys.has('ArrowUp')||auto?77:57;
 speed+=(target-speed)*min(1,dt*1.3);boost=clamp(boost+dt*(turbo?-24:9),0,100);lane=clamp(lane+dt*(auto?(sin(time*.45)*3-lane)*1.4:((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*7),-5,5);
 distance+=speed*dt;z=distance%end;time+=dt;for(let i=0;i<rivals.length;i++){let r=rivals[i];r.distance+=dt*(58+i*2.1+12*sin(time*.35+i));r.lane=clamp((i%3-1)*3+sin(time*.6+i)*1.2,-5,5)}
 if(mode==='race'&&distance>=end*2||mode==='time'&&distance>=end){finished=true;paused=true;sync();$('warnings').textContent='FINISH — 再スタートで再挑戦';}mix();}
 render();hud();requestAnimationFrame(loop)}
let oldW=0,oldH=0
sync()
const packed=/*PACK_DATA*/[]
const course=$('course'),courses=new Map(),warnings=[]
function decodeText(bytes){
 try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
 catch{return new TextDecoder('shift_jis',{fatal:true}).decode(bytes)}
}
function unpack(b64){return decodeText(Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0)))}
function selectCourse(key){
 const data=courses.get(key)
 if(!data)return
 course.value=key
 course.title=course.selectedOptions[0].text
 restart(...data,key!=='original')
}
for(const [name,body] of packed){
 const label=unpack(name)
 try{
  const data=parseData(unpack(body)),key=String(courses.size)
  courses.set(key,data)
  course.add(new Option(label,key))
 }catch(err){warnings.push(label+'　'+err.message)}
}
$('warnings').textContent=warnings.join('\n')
courses.set('original',[original,originalDates])
course.add(new Option('日経平均（内蔵）','original'))
course.onchange=()=>{selectCourse(course.value);course.blur()}
selectCourse(courses.keys().next().value)
const assets=/*IMAGES*/[]
const backgrounds=[],vehicles=new Map()
let previousSection=-1
names.forEach((n,i)=>$('scenery').add(new Option(n,String(i))))
$('scenery').value='1'
$('scenery').onchange=e=>{
 scene=e.target.value==='random'?(scene+1+floor(Math.random()*(names.length-1)))%names.length:Number(e.target.value)
 previousSection=region(z);oldW=0;e.target.blur()
}
$('vehicle').onchange=e=>{
 
 oldW=0;e.target.blur()
}
$('view').onchange=()=>{
 
 oldW=0;$('view').blur()
}
async function addImages(){
 for(const [kind,label,url] of assets){
  const name=unpack(label),img=new Image()
  img.src=url
  try{await img.decode();if(img.height<15)throw Error()}catch{
   warnings.push(name+'　画像を読み込めません');$('warnings').textContent=warnings.join('\n');continue
  }
  const key=kind==='scenery'?String(names.length):'v'+vehicles.size
  if(kind==='scenery'){
   const count=/-3panels[.]/i.test(name)?3:1
   for(let row=0;row<count;row++){
    const title=count===1?name:name.split('-3panels')[0]+' '+(row+1)
    $(kind).add(new Option(title,String(names.length)))
    backgrounds[names.length]={img,row,count};names.push(title)
   }
   continue
  }
  else vehicles.set(key,img)
  $(kind).add(new Option(name,key))
 }
}
$('raceMode').onchange=resetRace;$('restartRace').onclick=resetRace;$('colors').onchange=resetRace;$('vehicle').addEventListener('change',resetRace);$('chart').onpointerdown=null;
window.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)&&e.target.tagName!=='SELECT'){e.preventDefault();keys.add(e.code)}if(e.code==='KeyP'&&!e.repeat)toggle();if(e.code==='KeyC'&&!e.repeat){$('view').value=$('view').value==='rear'?'seat':'rear';$('view').onchange()}};window.onkeyup=e=>keys.delete(e.code);window.onblur=()=>keys.clear();
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.key)}
const extraReady=addImages().then(resetRace);
sky.src='tokyo.webp';worlds.src='worlds.webp'
Promise.all([sky.decode(),worlds.decode(),extraReady]).then(()=>requestAnimationFrame(loop)).catch(()=>{$('date').textContent='背景画像の読み込みに失敗しました'})
