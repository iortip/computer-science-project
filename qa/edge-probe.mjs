import { spawn } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PAGE='file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/index.html';
const PROFILE=join(tmpdir(),'qa-edge-'+Date.now());
const chrome=spawn(CHROME,['--headless=new','--remote-debugging-port=9491','--user-data-dir='+PROFILE,'--no-first-run','--no-default-browser-check','--hide-scrollbars','--allow-file-access-from-files','--force-device-scale-factor=1','--window-size=1440,900',PAGE],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let wsUrl=null;
for(let i=0;i<60&&!wsUrl;i++){try{const l=await(await fetch('http://127.0.0.1:9491/json/list')).json();const p=l.find(t=>t.type==='page');if(p)wsUrl=p.webSocketDebuggerUrl;}catch(e){}if(!wsUrl)await sleep(200);}
const ws=new WebSocket(wsUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
let seq=0;const pend=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}};
const send=(m,p={})=>new Promise((res,rej)=>{const id=++seq;pend.set(id,{resolve:res,reject:rej});ws.send(JSON.stringify({id,method:m,params:p}));});
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').split('\n')[0];return r.result.value;};
await send('Runtime.enable');await send('Page.enable');await sleep(1700);
const shot=await send('Page.captureScreenshot',{format:'png'});
writeFileSync('qa/shots/edge-dark.png',Buffer.from(shot.data,'base64'));
const S=`(async()=>{
const cards=[...document.querySelectorAll('.card')].map(c=>{const r=c.getBoundingClientRect();return {cls:c.className.slice(0,30),x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};});
const target=cards.find(c=>c.y>600&&c.w>300)||cards[cards.length-1];
const img=new Image();img.src='file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/qa/shots/edge-dark.png';
await new Promise(r=>{img.onload=r;img.onerror=r;});
if(!img.naturalWidth)return {error:'img not loaded',cards};
const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
const px=(x,y)=>{const d=ctx.getImageData(x,y,1,1).data;return [d[0],d[1],d[2]];};
const lum=p=>0.2126*p[0]+0.7152*p[1]+0.0722*p[2];
const midY=target.y+Math.round(target.h/2);
const profile=[];
for(let dx=-6;dx<=10;dx++){const p=px(target.x+dx,midY);profile.push({dx,rgb:p.join(','),l:Math.round(lum(p))});}
const outside=px(target.x-6,midY), inside=px(target.x+8,midY), rim=px(target.x,midY);
const topProfile=[];
const midX=target.x+Math.round(target.w/2);
for(let dy=-4;dy<=6;dy++){const p=px(midX,target.y+dy);topProfile.push({dy,rgb:p.join(','),l:Math.round(lum(p))});}
return {target,profile,topProfile,
 rimVsInside:+(lum(rim)-lum(inside)).toFixed(2),
 rimVsOutside:+(lum(rim)-lum(outside)).toFixed(2),
 insideVsOutside:+(lum(inside)-lum(outside)).toFixed(2),
 inside,outside,rim};})()`;
console.log(JSON.stringify(await ev(S),null,1).slice(0,4000));
chrome.kill();await sleep(300);try{rmSync(PROFILE,{recursive:true,force:true});}catch(e){}
