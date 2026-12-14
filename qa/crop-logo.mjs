import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PAGE='file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/logo.png';
const PROFILE=join(tmpdir(),'qa-crop-'+Date.now());
const chrome=spawn(CHROME,['--headless=new','--remote-debugging-port=9468','--user-data-dir='+PROFILE,'--no-first-run','--no-default-browser-check','--hide-scrollbars','--allow-file-access-from-files','--window-size=800,600',PAGE],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let wsUrl=null;
for(let i=0;i<60&&!wsUrl;i++){try{const l=await(await fetch('http://127.0.0.1:9468/json/list')).json();const p=l.find(t=>t.type==='page');if(p)wsUrl=p.webSocketDebuggerUrl;}catch(e){}if(!wsUrl)await sleep(200);}
const ws=new WebSocket(wsUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
let seq=0;const pend=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}};
const send=(method,params={})=>new Promise((res,rej)=>{const id=++seq;pend.set(id,{resolve:res,reject:rej});ws.send(JSON.stringify({id,method,params}));});
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').split('\n')[0];return r.result.value;};
await send('Runtime.enable');await sleep(1000);
const size=512;
const S=`(()=>{const img=document.querySelector('img');if(!img||!img.naturalWidth)return 'noimg';
const W=img.naturalWidth,H=img.naturalHeight;
const t=document.createElement('canvas');t.width=W;t.height=H;const tc=t.getContext('2d',{willReadFrequently:true});tc.drawImage(img,0,0);
const d=tc.getImageData(0,0,W,H).data;let minX=W,minY=H,maxX=0,maxY=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(d[(y*W+x)*4+3]<10)continue;if(x<minX)minX=x;if(y<minY)minY=y;if(x>maxX)maxX=x;if(y>maxY)maxY=y;}
const bw=maxX-minX+1,bh=maxY-minY+1;const m=Math.round(Math.max(bw,bh)*0.04);
const sx=minX-m,sy=minY-m,sw=bw+m*2,sh=bh+m*2;const side=Math.max(sw,sh);
const ox=sx-(side-sw)/2,oy=sy-(side-sh)/2;
const c=document.createElement('canvas');c.width=${size};c.height=${size};const ctx=c.getContext('2d');
ctx.clearRect(0,0,${size},${size});
ctx.imageSmoothingQuality='high';
ctx.drawImage(img,ox,oy,side,side,0,0,${size},${size});
return c.toDataURL('image/png');})()`;
const b64=await ev(S);
if(typeof b64==='string'&&b64.startsWith('data:image/png;base64,')){
  mkdirSync('assets/img',{recursive:true});
  writeFileSync('assets/img/logo-512.png',Buffer.from(b64.split(',')[1],'base64'));
  console.log('wrote assets/img/logo-512.png');
}else console.log('FAIL',b64);
const S2=`(()=>{const img=document.querySelector('img');const W=img.naturalWidth,H=img.naturalHeight;
const t=document.createElement('canvas');t.width=W;t.height=H;const tc=t.getContext('2d',{willReadFrequently:true});tc.drawImage(img,0,0);
const d=tc.getImageData(0,0,W,H).data;let minX=W,minY=H,maxX=0,maxY=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(d[(y*W+x)*4+3]<10)continue;if(x<minX)minX=x;if(y<minY)minY=y;if(x>maxX)maxX=x;if(y>maxY)maxY=y;}
const bw=maxX-minX+1,bh=maxY-minY+1;const m=Math.round(Math.max(bw,bh)*0.05);
const sx=minX-m,sy=minY-m,sw=bw+m*2,sh=bh+m*2;const side=Math.max(sw,sh);
const ox=sx-(side-sw)/2,oy=sy-(side-sh)/2;
const c=document.createElement('canvas');c.width=96;c.height=96;const ctx=c.getContext('2d');
ctx.imageSmoothingQuality='high';ctx.drawImage(img,ox,oy,side,side,0,0,96,96);
return c.toDataURL('image/png');})()`;
const b64b=await ev(S2);
if(typeof b64b==='string'&&b64b.startsWith('data:image/png;base64,')){
  writeFileSync('assets/img/logo-96.png',Buffer.from(b64b.split(',')[1],'base64'));
  console.log('wrote assets/img/logo-96.png');
}else console.log('FAIL2',b64b);
chrome.kill();await sleep(300);try{rmSync(PROFILE,{recursive:true,force:true});}catch(e){}
