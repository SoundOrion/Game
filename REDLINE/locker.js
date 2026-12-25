function assetURL(path){return window.packedAssets?.[path]||path}
async function locker(pool,refresh){
 const el=id=>document.getElementById(id), dialog=el('assetDialog'), list=el('items'), red=!!pool.gt
 const titles={sky:'背景',day:'昼景色',cosmos:'宇宙',gt:'GT',jet:'ジェット',rider:'滑走者',alpine:'山並み',powder:'雪面',rock:'岩',fir:'樹木'}
 const labels={default:'オリジナル',kyoto:'古都',underwater:'海底都市',toybox:'おもちゃ箱',dinosaur:'恐竜時代',skier:'スキー',rider:'スノーボード'}
 let token=0, catalog={}, chosen={}, key=red?'redline-loadout':'rime-loadout'
 try{chosen=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const original={...pool}
 async function scan(){
 let live=true
 await Promise.all(Object.keys(stock).map(async k=>{
 let names=stock[k]
 try{
 if(window.packedAssets||location.protocol==='file:')throw Error()
 const res=await fetch('assets/'+k+'/',{cache:'no-store',signal:AbortSignal.timeout(3500)})
 const data=await res.json()
 if(!Array.isArray(data))throw Error()
 names=data.filter(f=>f.type==='file'&&/^[^/\\]+\.(webp|png|jpe?g|avif)$/i.test(f.name)&&!f.name.startsWith('.')).map(f=>f.name)
 }catch{live=false}
 catalog[k]=names.map(n=>({url:'assets/'+k+'/'+encodeURIComponent(n),name:labels[n.replace(/\.[^.]+$/,'')]||n.replace(/\.[^.]+$/,'')}))
 }))
 el('assetStatus').textContent=live?'フォルダから取得':'同梱の素材一覧'
 }
 function options(k){return k==='rider'?[...catalog.rider,...catalog.ski]:catalog[k]}
 function render(k){
 list.replaceChildren()
 for(const item of options(k)){
 let btn=document.createElement('button'), pic=new Image()
 pic.src=assetURL(item.url);pic.alt='';pic.loading='lazy'
 btn.append(pic,document.createTextNode(item.name));btn.setAttribute('aria-pressed',item.url===(chosen[k]||original[k].assetPath||original[k].getAttribute('src')))
 btn.onclick=()=>apply(k,item.url,true)
 list.append(btn)
 }
 if(!list.children.length)list.textContent='画像がありません'
 }
 async function apply(k,url,user){
 const n=user?++token:token
 try{
 let im=new Image();im.assetPath=url;im.src=assetURL(url);await im.decode()
 if(n!==token)return
 pool[k]=im;chosen[k]=url
 if(red&&k==='sky'){
 const pair=catalog.day.find(v=>v.url.split('/').pop()===url.split('/').pop())
 pool.day=im
 if(pair){let day=new Image();day.src=assetURL(pair.url);await day.decode();if(n!==token)return;pool.day=day}
 chosen.day=pair?.url||url
 }
 if(user){refresh(k);render(el('group').value);el('assetStatus').textContent='適用しました';try{localStorage.setItem(key,JSON.stringify(chosen))}catch{}}
 }catch{el('assetStatus').textContent='画像を読み込めませんでした'}
 }
 const group=el('group')
 for(let k of Object.keys(titles))if(k in stock)group.add(new Option(titles[k],k))
 group.onchange=()=>render(group.value)
 el('closeLocker').onclick=()=>dialog.close()
 el('openLocker').onclick=async()=>{dialog.showModal();render(group.value);await scan();render(group.value)}
 dialog.onkeydown=e=>e.stopPropagation()
 const restore={...chosen}
 await scan()
 for(let k of Object.keys(titles))if(k in stock&&options(k).some(v=>v.url===restore[k]))await apply(k,restore[k],false)
 refresh('init');el('openLocker').disabled=false
}
