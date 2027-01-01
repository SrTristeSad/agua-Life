// Compile the painted source sheets into the LÖVE texture. Node 18+, ImageMagick.
const fs=require('node:fs'), {execFileSync}=require('node:child_process')
const convert=(args,input)=>execFileSync(process.env.IM_CONVERT||'convert',args,{input,maxBuffer:80*1024*1024})
const root='assets/fish/matrix/'
function components(name,w,h) {
 const data=convert(['assets/fish/aqua_sources/'+name+'.png','-depth','8','rgba:-'])
 if(data.length!==w*h*4) throw Error('Sheet dimensions changed: '+name)
 const seen=new Uint8Array(w*h), queue=new Int32Array(w*h)
 const list=[]
 for(let i=0;i<w*h;i++){
  if(seen[i]||data[i*4+3]<40)continue
  let x0=w,y0=h,x1=0,y1=0,n=1
  queue[0]=i; seen[i]=1
  for(let j=0;j<n;j++){
   const p=queue[j],x=p%w,y=Math.floor(p/w)
   x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
   for(let v=y-1;v<=y+1;v++)for(let u=x-1;u<=x+1;u++){
    if(u<0||u>=w||v<0||v>=h) continue
    const k=v*w+u
    if(!seen[k]&&data[k*4+3]>=40){queue[n++]=k;seen[k]=1}
   }
  }
  if(n<3000)continue
  const pixels=Buffer.alloc(data.length)
  for(let j=0;j<n;j++){
   const off=queue[j]*4
   pixels.writeUInt32LE(data.readUInt32LE(off),off)
  }
  const cols=name==='fins'?4:3, rows=name==='fins'?6:5
  const slot=Math.floor((y0+y1)*rows/(h*2))*cols+Math.floor((x0+x1)*cols/(w*2))
  if(list[slot])throw Error('Duplicate sprite in '+slot)
  list[slot]={x0,y0,x1,y1,pixels,w}
 }
 return list
}
const bases=components('bodies',1254,1254),extra=components('rare',1254,1254),fins=components('fins',1024,1536)
// Root x, y and half depth, then optional upper and lower sweep for long fins.
const roots=[
 [197,135,21,12,43],[552,141,16],[981,143,20],[150,382,27,0,7],
 [586,375,18,30,0],[954,378,19,24,18],[144,629,26],[583,618,21,23,0],
 [955,619,21],[142,854,15],[566,835,14],[978,846,20,37,51],
 [142,1094,14],[541,1107,15],[955,1100,21,45,38],
 [156,130,16],[530,133,18],[967,122,16,45,34],[154,359,15,31,24],
 [537,360,18],[1009,355,14,90,90]
]
// Target width and height of each caudal fin in texture pixels.
const sizes=[[41,49],[35,39],[44,48],[61,67],[48,37],[41,48],[46,51],
 [47,56],[32,35],[60,62],[62,48],[61,32],[42,58],[39,41],
 [47,55],[64,70],[46,49],[49,60],[48,51],[33,34],[63,79]]
const fish=bases.concat(extra.slice(0,6))
const clamp=x=>Math.max(0,Math.min(1,x))
// Avoid cutting through trailing dorsal and pelvic rays when removing stock tails.
// Knots [source y, first retained x], linear interpolation between knots.
const contours={
 1:[[75,185],[101,204],[115,199],[133,188],[158,198],[165,200],[178,184],[198,164],[218,144]],
 5:[[298,553],[326,571],[352,585],[365,574],[386,574],[397,595],[424,610]],
 7:[[547,137],[599,158],[607,144],[631,136],[650,141],[656,156],[668,160],[700,154]],
 8:[[537,552],[577,574],[596,585],[610,571],[628,571],[645,591],[681,607]],
 12:[[760,963],[793,953],[814,978],[838,972],[860,975],[872,990],[892,978],[914,964],[928,931],[937,911],[942,905]],
 18:[[46,910],[81,948],[106,965],[122,959],[140,968],[160,948],[190,933]],
 19:[[299,121],[334,144],[345,154],[360,148],[375,157],[389,138],[432,136]],
 21:[[259,920],[307,949],[340,1009],[367,1008],[395,975],[450,932],[478,919]]
}
function edge(row,y,fallback){
 const p=contours[row+1]
 if(!p)return fallback
 for(let n=1;n<p.length;n++){
  const [a,b]=p[n-1],[c,d]=p[n]
  if(y<=c)return b+(d-b)*clamp((y-a)/(c-a))
 }
 return p[p.length-1][1]
}
const at=(sheet,x,y)=>(Math.round(y)*sheet.w+Math.round(x))*4
// Build at 2x before resampling. Only the painted body and fin enter the texture.
function compose(row,col,out,W){
 const body=fish[row],fin=fins[col]
 const [rx,ry,r,up=0,down=0]=roots[row]
 const [fw,fh]=sizes[col]
 const k=Math.min(98/(body.x1-rx),99/(body.y1-body.y0))
 const midX=(192-(body.x1-rx)*k+fw-6)/2
 const midY=64+Math.max(-59+fh/2,Math.min(59-fh/2,(ry-(body.y1+body.y0)/2)*k))
 let start=fin.y1,end=fin.y0
 for(let y=fin.y0;y<=fin.y1;y++)if(fin.pixels[at(fin,fin.x1-6,y)+3]>125){
  start=Math.min(start,y);end=Math.max(end,y)
 }
 const fy=(start+end)*.5
 for(let y=0;y<256;y++)for(let x=0;x<384;x++){
  const dx=(x+.5)*.5-midX,dy=(y+.5)*.5-midY
  const off=((row*256+y)*W+col*384+x)*4
  const bx=rx+dx/k,by=ry+dy/k
  const d=Math.abs(dy/k)
  const cut=-(dy<0?up:down)*clamp((d-r-1)/28)
  // Each fin covers a short length of the peduncle. Ease the neck into its width.
  const u=(6-dx)/fw
  const neck=clamp(1-u*3.8)
  const stretch=1+neck*(Math.min(3,2*r*k/((end-start+1)*fh/(fin.y1-fin.y0)))-1)
  const fx=fin.x1-u*(fin.x1-fin.x0)
  const sy=fy+dy*(fin.y1-fin.y0)/fh/stretch
  const fi=at(fin,fx,sy),bi=at(body,bx,by)
  const fa=u>=0&&u<=1&&sy>=fin.y0&&sy<=fin.y1?fin.pixels[fi+3]/255:0
  let ba=bx>=body.x0&&bx<=body.x1&&by>=body.y0&&by<=body.y1&&bx>=edge(row,by,rx+cut)?body.pixels[bi+3]/255:0
  if(fa&&d<r+5)ba*=clamp((dx+1)/6)
  const a=ba+fa*(1-ba)
  if(!a)continue
  for(let c=0;c<3;c++)out[off+c]=Math.round(((ba?body.pixels[bi+c]*ba:0)+(fa?fin.pixels[fi+c]*fa*(1-ba):0))/a)
  out[off+3]=Math.round(a*255)
 }
}
const W=4032,H=128*21+288,canvas=Buffer.alloc(W*H*4)
const sheet=Buffer.alloc(W*2*256*21*4)
for(let i=0;i<21;i++)for(let j=0;j<21;j++)compose(i,j,sheet,W*2)
convert(['-size','8064x5376','-depth','8','rgba:-','-filter','Lanczos','-resize','50%','-depth','8','rgba:-'],sheet).copy(canvas)
for(let i=0;i<7;i++){
 const b=extra[i+6],w=b.x1-b.x0+1,h=b.y1-b.y0+1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const src=at(b,i===2?b.x1-x:b.x0+x,b.y0+y)
  const dst=((2688+Math.floor((288-h)/2)+y)*W+i*576+Math.floor((576-w)/2)+x)*4
  canvas.writeUInt32LE(b.pixels.readUInt32LE(src),dst)
 }
}
// Keep a single 8-connected alpha component per sprite, compute half-open bounds.
function finish(X,Y,w,h) {
 const seen=new Uint8Array(w*h),q=new Int32Array(w*h)
 const offset=i=>4*((Y+Math.floor(i/w))*W+X+i%w)
 let best=[]
 for(let i=0;i<w*h;i++){
  if(seen[i]||canvas[offset(i)+3]<8)continue
  q[0]=i;seen[i]=1
  let n=1
  for(let j=0;j<n;j++){
   const p=q[j],x=p%w,y=Math.floor(p/w)
   for(let v=Math.max(y-1,0);v<=Math.min(h-1,y+1);v++)
    for(let u=Math.max(x-1,0);u<=Math.min(w-1,x+1);u++){
     const k=v*w+u
     if(!seen[k]&&canvas[offset(k)+3]>=8){seen[k]=1;q[n++]=k}
    }
  }
  if(n>best.length)best=q.slice(0,n)
 }
 seen.fill(0)
 let x0=w,y0=h,x1=0,y1=0
 for(const i of best){
  const x=i%w,y=Math.floor(i/w)
  x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1)
  seen[i]=1
 }
 if(x0<4||y0<4||x1>w-4||y1>h-4||best.length<1200||x1-x0<80)
  throw Error('Invalid sprite '+[X,Y,x0,y0,x1,y1,best.length])
 for(let i=0;i<w*h;i++)if(!seen[i])canvas.writeUInt32LE(0,offset(i))
 return [x0,y0,x1,y1]
}
const info={grid:[21,21],cell:[192,128],magic_cell:[576,288],bounds:[],magic_bounds:[]}
for(let i=0;i<21;i++)info.bounds.push(Array.from({length:21},(_,j)=>finish(j*192,i*128,192,128)))
for(let i=0;i<7;i++)info.magic_bounds.push(finish(i*576,2688,576,288))
fs.writeFileSync(root+'atlas_aqua.json',JSON.stringify(info)+'\n')
convert(['-size',W+'x'+H,'-depth','8','rgba:-','-strip','PNG32:'+root+'atlas_aqua.png'],canvas)
