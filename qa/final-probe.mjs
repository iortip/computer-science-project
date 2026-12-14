import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PAGE='file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/index.html';
const PROFILE=join(tmpdir(),'qa-final-'+Date.now());
const chrome=spawn(CHROME,['--headless=new','--remote-debugging-port=9477','--user-data-dir='+PROFILE,'--no-first-run','--no-default-browser-check','--hide-scrollbars','--allow-file-access-from-files','--window-size=1440,1000',PAGE],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let wsUrl=null;
for(let i=0;i<60&&!wsUrl;i++){try{const l=await(await fetch('http://127.0.0.1:9477/json/list')).json();const p=l.find(t=>t.type==='page');if(p)wsUrl=p.webSocketDebuggerUrl;}catch(e){}if(!wsUrl)await sleep(200);}
const ws=new WebSocket(wsUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
let seq=0;const pend=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}};
const send=(method,params={})=>new Promise((res,rej)=>{const id=++seq;pend.set(id,{resolve:res,reject:rej});ws.send(JSON.stringify({id,method,params}));});
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').split('\n')[0];return r.result.value;};
await send('Runtime.enable');await send('Page.enable');await sleep(1400);
const PROBE=`(()=>{const q=s=>document.querySelector(s);const cs=e=>e?getComputedStyle(e):null;
const img=q('.brand-tile img, .brand img, img[src*="logo"]');
const tile=img?img.closest('[class*="brand"]')||img.parentElement:null;
const h1=q('h1');
const flap=[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&/БЕЗ/.test(e.textContent||'')).map(e=>e.textContent.trim()).slice(0,3);
const btn=q('.btn--primary');
const mesh=q('.mesh');
return{
 theme:document.documentElement.dataset.theme,
 logo:{src:img&&img.getAttribute('src'),complete:img&&img.complete,w:img&&img.naturalWidth,h:img&&img.naturalHeight,box:img?Math.round(img.getBoundingClientRect().width)+'x'+Math.round(img.getBoundingClientRect().height):null},
 tile:tile?{cls:tile.className,bg:cs(tile).backgroundColor,radius:cs(tile).borderRadius,shadow:cs(tile).boxShadow.slice(0,60)}:null,
 h1:h1?h1.textContent.replace(/\\s+/g,' ').trim():null,
 flap,
 btn:btn?{bgImage:cs(btn).backgroundImage.slice(0,90),shadow:cs(btn).boxShadow.slice(0,80)}:null,
 mesh:mesh?{opacity:cs(mesh).opacity,filter:cs(mesh).filter,anim:cs(mesh).animationName,transform:cs(mesh).transform.slice(0,40)}:null,
 favicon:(q('link[rel=icon]')||{}).href,
 accent:cs(document.documentElement).getPropertyValue('--accent').trim()
};})()`;
console.log(JSON.stringify(await ev(PROBE),null,1));
await ev(`(()=>{const k='oge101_v2';let d={};try{d=JSON.parse(localStorage.getItem(k))||{}}catch(e){};d.theme='light';localStorage.setItem(k,JSON.stringify(d));})()`);
await send('Page.reload');await sleep(1500);
console.log('LIGHT:',JSON.stringify(await ev(PROBE),null,1));
chrome.kill();await sleep(300);try{rmSync(PROFILE,{recursive:true,force:true});}catch(e){}
