/* logo.png: bbox, palette, ASCII */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PAGE='file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/logo.png';
const PROFILE=join(tmpdir(),'qa-logo-'+Date.now());
const chrome=spawn(CHROME,['--headless=new','--remote-debugging-port=9467','--user-data-dir='+PROFILE,'--no-first-run','--no-default-browser-check','--hide-scrollbars','--allow-file-access-from-files','--window-size=800,600',PAGE],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let wsUrl=null;
for(let i=0;i<60&&!wsUrl;i++){try{const l=await(await fetch('http://127.0.0.1:9467/json/list')).json();const p=l.find(t=>t.type==='page');if(p)wsUrl=p.webSocketDebuggerUrl;}catch(e){}if(!wsUrl)await sleep(200);}
const ws=new WebSocket(wsUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
let seq=0;const pend=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}};
const send=(method,params={})=>new Promise((res,rej)=>{const id=++seq;pend.set(id,{resolve:res,reject:rej});ws.send(JSON.stringify({id,method,params}));});
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').split('\n')[0];return r.result.value;};
await send('Runtime.enable');await sleep(1000);
const S=`(()=>{const img=document.querySelector('img');if(!img||!img.naturalWidth)return{error:'no img'};
const W=img.naturalWidth,H=img.naturalHeight;const c=document.createElement('canvas');c.width=W;c.height=H;
const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);const d=ctx.getImageData(0,0,W,H).data;
const hx=(r,g,b)=>'#'+[r,g,b].map(v=>Math.min(255,v).toString(16).padStart(2,'0')).join('');
let minX=W,minY=H,maxX=0,maxY=0;const cnt=new Map();let op=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(d[i+3]<12)continue;op++;if(x<minX)minX=x;if(y<minY)minY=y;if(x>maxX)maxX=x;if(y>maxY)maxY=y;
const k=hx(Math.round(d[i]/24)*24,Math.round(d[i+1]/24)*24,Math.round(d[i+2]/24)*24);cnt.set(k,(cnt.get(k)||0)+1);}
const top=[...cnt.entries()].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>k+' '+(v/op*100).toFixed(1)+'%');
const bw=maxX-minX+1,bh=maxY-minY+1;const rows=34,cols=76;const ramp=' .:-=+*#%@';const art=[];
for(let r=0;r<rows;r++){let line='';for(let col=0;col<cols;col++){
const x0=minX+Math.floor(col*bw/cols),x1=minX+Math.max(1,Math.floor((col+1)*bw/cols));
const y0=minY+Math.floor(r*bh/rows),y1=minY+Math.max(1,Math.floor((r+1)*bh/rows));
let s=0,n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*W+x)*4;const a=d[i+3]/255;s+=((0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2])/255)*a;n++;}
line+=ramp[Math.min(9,Math.round((n?s/n:0)*9))];}art.push(line);}
return{size:W+'x'+H,bbox:[minX,minY,maxX,maxY],bboxSize:bw+'x'+bh,pad:[minX,minY,W-1-maxX,H-1-maxY],opaquePx:op,top,art};})()`;
const o=await ev(S);
if(o&&o.art){console.log('SIZE',o.size,'BBOX',o.bbox.join(','),'BBOXSIZE',o.bboxSize,'PAD',o.pad.join(','));console.log('COLORS');o.top.forEach(t=>console.log('  '+t));console.log('ART');o.art.forEach(l=>console.log('|'+l+'|'));}else console.log(JSON.stringify(o));
chrome.kill();await sleep(300);try{rmSync(PROFILE,{recursive:true,force:true});}catch(e){}
