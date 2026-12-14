import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PAGE='file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/index.html';
const PROFILE=join(tmpdir(),'qa-lay-'+Date.now());
const chrome=spawn(CHROME,['--headless=new','--remote-debugging-port=9492','--user-data-dir='+PROFILE,'--no-first-run','--no-default-browser-check','--hide-scrollbars','--allow-file-access-from-files','--window-size=1440,900',PAGE],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let wsUrl=null;
for(let i=0;i<60&&!wsUrl;i++){try{const l=await(await fetch('http://127.0.0.1:9492/json/list')).json();const p=l.find(t=>t.type==='page');if(p)wsUrl=p.webSocketDebuggerUrl;}catch(e){}if(!wsUrl)await sleep(200);}
const ws=new WebSocket(wsUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
let seq=0;const pend=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}};
const send=(m,p={})=>new Promise((res,rej)=>{const id=++seq;pend.set(id,{resolve:res,reject:rej});ws.send(JSON.stringify({id,method:m,params:p}));});
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').split('\n')[0];return r.result.value;};
await send('Runtime.enable');await sleep(1600);
const S=`(()=>{const card=[...document.querySelectorAll('.card')].find(c=>c.getBoundingClientRect().y>600);if(!card)return 'no card';
const cs=getComputedStyle(card);const b=getComputedStyle(card,'::before');const a=getComputedStyle(card,'::after');
return {cls:card.className,
 bgColor:cs.backgroundColor, bgImage:cs.backgroundImage.slice(0,400), opacity:cs.opacity, filter:cs.filter,
 before:{content:b.content,bg:b.backgroundImage.slice(0,200),bgc:b.backgroundColor,opacity:b.opacity,inset:b.inset,mix:b.mixBlendMode,z:b.zIndex},
 after:{content:a.content,bg:a.backgroundImage.slice(0,160),shadow:a.boxShadow.slice(0,200),opacity:a.opacity},
 vars:{so:cs.getPropertyValue('--so'),sx:cs.getPropertyValue('--sx'),g1:cs.getPropertyValue('--glass-1-fill'),g1i:cs.getPropertyValue('--glass-1-image').slice(0,120)}};})()`;
console.log(JSON.stringify(await ev(S),null,1));
chrome.kill();await sleep(300);try{rmSync(PROFILE,{recursive:true,force:true});}catch(e){}
