// ברקוד ריבועי (QR) בגודל קבוע, עד 106 תווים. מחזיר ציור SVG.
function QR(text){
 const bytes=[...new TextEncoder().encode(text)];if(bytes.length>106)throw new Error('QR too long');
 const bits=[],put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push(v>>>i&1)};
 put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8));put(0,4);while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8).join(''),2));
 for(let p=0;data.length<108;p^=1)data.push(p?0x11:0xEC);
 const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z&255};
 const div=Array(25).fill(0).concat(1);let root=1;
 for(let i=0;i<26;i++){for(let j=0;j<26;j++){div[j]=mul(div[j],root);if(j+1<26)div[j]^=div[j+1]}root=mul(root,2)}
 let ecc=Array(26).fill(0);for(const b of data){const f=b^ecc.shift();ecc.push(0);div.forEach((c,i)=>ecc[i]^=mul(c,f))}
 const all=data.concat(ecc),N=37,m=[...Array(N)].map(()=>Array(N).fill(0)),fn=m.map(r=>r.slice());
 const set=(x,y,v)=>{m[y][x]=v?1:0;fn[y][x]=1};
 for(let i=0;i<N;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(const[cx,cy]of[[3,3],[N-4,3],[3,N-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
  const x=cx+dx,y=cy+dy,d=Math.max(Math.abs(dx),Math.abs(dy));if(x>=0&&x<N&&y>=0&&y<N)set(x,y,d!==2&&d!==4)}
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(30+dx,30+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 const F=0x77C4,bit=i=>F>>>i&1;
 for(let i=0;i<6;i++)set(8,i,bit(i));set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));for(let i=9;i<15;i++)set(14-i,8,bit(i));
 for(let i=0;i<8;i++)set(N-1-i,8,bit(i));for(let i=8;i<15;i++)set(8,N-15+i,bit(i));set(8,N-8,1);
 let k=0;for(let right=N-1;right>=1;right-=2){if(right===6)right=5;
  for(let v=0;v<N;v++)for(let j=0;j<2;j++){const x=right-j,y=((right+1)&2)?v:N-1-v;
   if(fn[y][x])continue;const b=k<all.length*8?all[k>>>3]>>>(7-(k&7))&1:0;k++;m[y][x]=b^((x+y)%2===0?1:0)}}
 let path='';m.forEach((r,y)=>r.forEach((v,x)=>{if(v)path+=`M${x+4} ${y+4}h1v1h-1z`}));
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" width="100%" shape-rendering="crispEdges" role="img" aria-label="ברקוד לחיבור"><rect width="45" height="45" fill="#fff"/><path d="${path}" fill="#000"/></svg>`}
