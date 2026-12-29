// Static material maps are shared across laps. Distances are in track units.
const materials = new Map()
function texture(key,width,height,paintMap){
 if(!materials.has(key)){
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  paintMap(canvas.getContext('2d'),width,height)
  materials.set(key,canvas)
 }
 return materials.get(key)
}

function pavement(){
 return texture('road'+track,1536,768,(ctx,w,h)=>{
  const pixels=ctx.createImageData(w,h),data=pixels.data
  let seed=1447
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const base=[[76,81,90],[39,45,66],[44,52,79]][track]
  for(let i=0;i<w;i++){
   const u=Math.abs(i/w-.5)*18
   const rubber=Math.exp(-Math.pow((u%5.5-1)/.46,2))+Math.exp(-Math.pow((u-4.5)/.46,2))
   const streak=random()*4-2+2*Math.sin(i*.048)+Math.sin(i*.17)
   for(let j=0;j<h;j++){
    const index=(j*w+i)*4
    const grain=(random()+random()-1)*(track===2?9:21)
    const shine=Math.pow(u/8,5)*(.65+random()*.6+.14*Math.cos(j*.049))
    const l=grain+streak-rubber*8+2*Math.cos(j*.0245+i*.04)
    data[index]=base[0]+l+shine*(track===1&&i<w/2?70:3)
    data[index+1]=base[1]+l+shine*(track&&i>w/2?48:3)
    data[index+2]=base[2]+l+shine*(track?65:5)
    data[index+3]=255
   }
  }
  ctx.putImageData(pixels,0,0)
  for(let i=0;i<1100;i++){
   ctx.fillStyle=i%3?'#04091c36':'#e4edff27'
   ctx.fillRect(random()*w,random()*h,random()*3,random()*6)
  }
 })
}
// Sample the ground in horizontal bands, interpolating reciprocal depth.
function surface(p,q){
 if(p.b<0||q.b>H||p.b-q.b<.6||p.d>108)return
 const tex=pavement(),span=p.b-q.b
 const n=Math.min(96,Math.max(1,Math.ceil(span/(touch?6:3))))
 const h=span/n
 const end=mod(q.s-1.5,9)||9
 const row=t=>end-(q.s-p.s)*(1-t)*p.q/(p.q*(1-t)+q.q*t)
 for(let j=0;j<n;j++){
  const t=(j+.5)/n,y=p.b-(j+1)*h
  if(y>H||y+h<0)continue
  const scale=p.q+(q.q-p.q)*t,c=p.a+(q.a-p.a)*t
  const sy=(9-row((j+1)/n))*tex.height/9
  const sh=(row((j+1)/n)-row(j/n))*tex.height/9
  g.drawImage(tex,0,sy,tex.width,sh,c-9*scale,y,18*scale,h+.7/D)
 }
}

function facade(id){
 return texture('glass'+id,320,1024,(ctx,w,h)=>{
  const glass=ctx.createLinearGradient(0,0,w*.5,h)
  glass.addColorStop(0,'#6287b8')
  glass.addColorStop(.46,'#243d63')
  glass.addColorStop(1,'#0b132a')
  ctx.fillStyle=glass;ctx.fillRect(0,0,w,h)
  for(let r=0;r<64;r++){
   const y=r*16
   ctx.fillStyle=r%8?'#050c2075':'#020718dc'
   ctx.fillRect(0,y,w,r%8?3:6)
   for(let c=0;c<16;c++){
    const a=noise(id*3333+r*89+c)
    ctx.fillStyle=a>.91?'#ffdfab':a>.83?'#b8faff':a>.65?'#6fa3dd95':'#09122966'
    ctx.fillRect(c*20+2,y+5,18,a>.8?7:11)
    ctx.fillStyle='#060e24ad';ctx.fillRect(c*20,y,2,16)
   }
  }
  for(let i=0;i<4;i++){ctx.fillStyle='#9aceff52';ctx.fillRect(i*80,0,3,h)}
 })
}
function tower(p,s,i){
 const id=i*7+s*31,u=p.q
 const near=19+noise(id)*19,w=12+noise(id+1)*13,h=12+noise(id+9)*40
 const a=p.a+s*near*u,b=p.b-h*u
 const end=project(p.s+16),outer=a+s*w*u
 const edge=end.a+s*near*end.q
 if(Math.min(a,edge,outer)>W||Math.max(a,edge,outer)<0)return
 const col=s<0?'#ff347e':'#49e9ff',tex=facade(mod(id,7))
 const rows=Math.min(1024,Math.round(h*17))
 const front=Math.min(a,outer)
 g.drawImage(tex,0,1024-rows,320,rows,front,b,w*u,h*u)
 rect(tint(0x9bc8e5,0x080d32,lamps).replace('rgb(','rgba(').replace(')',',0.23)'),front,b,w*u,h*u)
 // The receding wall follows the road tangent, with a darker exposure.
 if((edge-a)*s<0){
  const top=end.b-h*end.q
  wall(tex,0,1024-rows,320,rows,a,b,h*u,edge,top,h*end.q)
  poly('#03082173',[a,b],[edge,top],[edge,end.b],[a,p.b])
 }
 rect('#090e22',front,b,w*u,.55*u)
 rect(col,front,b+.55*u,w*u,.11*u)
 rect(col,a-(s<0?.16:0)*u,b,.16*u,h*u)
 if(i%3===0){
  rect('#101931',front+w*u*.3,b-1.25*u,w*u*.4,u*1.25)
  line('#1a2542',u*.12,[front+w*u*.5,b],[front+w*u*.5,b-4*u])
  glow(front+w*u*.5,b-4*u,u,u,'#ff233fff')
 }
 if(i%4===0&&u>4)glow(a,b,.9*u,1.4*u,col+'c0')
}

function finishLight(){
 const v=g.createRadialGradient(W*.5,H*.44,H*.25,W*.5,H*.44,Math.hypot(W,H)*.57)
 v.addColorStop(0,'#02061900');v.addColorStop(1,'#02061972')
 rect(v,0,0,W,H)
}

// Interpolate both the roof and the base of a vertical textured quad.
function wall(tex,sx,sy,sw,sh,x0,y0,h0,x1,y1,h1){
 const width=Math.abs(x1-x0)
 if(width<.01||Math.max(x0,x1)<0||Math.min(x0,x1)>W)return
 const n=Math.min(48,Math.ceil(width/8))
 for(let j=0;j<n;j++){
  const t=j/n,u=(j+.5)/n
  g.save()
  g.translate(x0+(x1-x0)*t,y0+(y1-y0)*t)
  g.transform(Math.sign(x1-x0),(y1-y0)/width,0,1,0,0)
  g.drawImage(tex,sx+sw*t,sy,sw/n,sh,0,0,width/n+.75,h0+(h1-h0)*u)
  g.restore()
 }
}
