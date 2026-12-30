/* Vincent Rhys Studio chat, the visitor's side. Messages show at once, are kept in this browser, and sync with the studio's private inbox.
   With API empty (the preview) messages stay in this browser only. */
{
const API='https://script.google.com/macros/s/AKfycbxQJsKycuEGuRu7ndSDaunpU_ztgj-XG-g5vI7db8_CaXJmULA87LfNz9Mz_zJJ-gHa/exec',LIVE=/^https?:/.test(API);
const KEY='sr-chats-v1',ME='sr-me-v2';
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const rnd=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('');
let mem={};
const Store={all:()=>({...mem,...read(KEY,{})}),get:id=>Store.all()[id],save(c){const a=Store.all();a[c.id]=c;mem=a;write(KEY,a)},watch(fn){addEventListener('storage',e=>e.key===KEY&&fn())}};
let id=read(ME,null);if(!id){id=rnd(16);write(ME,id)}
const chat=()=>Store.get(id)||{id,name:'',email:'',msgs:[],handed:false,seen:0,t:Date.now()};
let syncT,busy=false,again=false,fails=0;
const add=(who,text,extra={})=>{const c=chat();c.msgs.push({m:rnd(8),who,text,at:Date.now(),un:LIVE?1:0});c.t=Date.now();Object.assign(c,extra,LIVE?{dirty:1}:{});Store.save(c);draw();if(LIVE){clearTimeout(syncT);syncT=setTimeout(sync,who==='you'?900:50)}};
const sync=async()=>{
  if(!LIVE)return;if(busy){again=true;return}
  const c=chat();if(!c.msgs.length)return;busy=true;
  const push=c.msgs.filter(m=>m.un).slice(0,20),me=c.dirty?{name:c.name,email:c.email,brand:c.brand,order:c.order,news:!!c.news}:null;
  try{
    const r=await fetch(API,{method:'POST',body:JSON.stringify({do:'sync',id,push:push.map(({m,who,text})=>({m,who,text})),me,open:!sr.hidden&&!document.hidden})});
    const d=await r.json();if(!d.msgs)throw new Error(d.error);
    const n=chat(),got=new Set(d.msgs.map(m=>m.m)),sent=new Set(push.map(m=>m.m));
    const rest=n.msgs.filter(m=>!got.has(m.m)&&m.un&&!sent.has(m.m));
    if(rest.length)again=true;
    const before=n.msgs.map(m=>m.m+(m.un||'')).join();n.msgs=[...d.msgs,...rest];if(me&&!rest.length&&n.email===c.email&&n.order===c.order)n.dirty=0;
    fails=0;if(before!==n.msgs.map(m=>m.m+(m.un||'')).join()||c.dirty){Store.save(n);draw()}else if(!$('sr-off').hidden)draw();
  }catch{fails++;draw()}
  busy=false;clearTimeout(syncT);
  syncT=setTimeout(sync,again?300:fails?Math.min(60000,5000*fails):document.hidden?120000:sr.hidden?45000:7000);again=false;
};

const after=Date.now()>=Date.UTC(2027,0,31,23);
const PRICE=after?'One week is $300, Monthly is $1,000 a month, and Designs only is $300 a month. You can pay in dollars or naira.'
 :'Until 31 January, one week is $200. Your first month is $700 for Monthly, or $200 for Designs only. After that they are $300, $1,000 and $300. You can pay in dollars or naira.';
const RULES=[
 [/\b(refund|money back)\b/i,'You get a full refund if you cancel before we send the script, and half back if you cancel before you approve it. After approval there is no refund, unless we don\'t deliver.'],
 [/\b(price|prices|cost|how much|rate|rates|plan|plans|budget|expensive)\b/i,PRICE],
 [/\b(free|first scene|sample|trial)\b/i,'The first scene is free. Send a link to your product and tell us who buys it. We choose two brands a week, make a short scene, and send it to you privately.','scene'],
 [/\b(how long|deadline|delivery|turnaround|how fast|how soon|days)\b/i,'You get the dates in writing before we start, so you always know what arrives when. When do you need it?'],
 [/\b(progress|project code|status|my project)\b/i,'You can see where your project is on the My project page, with the code we sent you after you paid. No code? Tell us your brand name here and a person will find it.'],
 [/\b(pay|payment|invoice|naira|paystack|bank|card)\b/i,'Every plan is paid by invoice before work starts, in dollars or naira. Please never send card or bank details in this chat. We\'ll never ask for them here.'],
 [/\b(cancel|stop)\b/i,'Monthly plans can be cancelled any time before the next month starts.'],
 [/\b(ai|artificial|real footage)\b/i,'Yes, the film shots are made with AI. A person writes the script, checks your product, edits it and designs the sound.'],
 [/\b(who are you|human|person|real person|agent|someone)\b/i,'A person from the studio will answer you here. Leave your email and we\'ll write to you as well, in case you close this page.','hand'],
];
const CHIPS=[['I want a free first scene','I want a free first scene'],['See prices','How much does it cost?'],['How it works','How does it work?'],['Talk to a person','Can I talk to a person?']];
const reply=t=>{
  if(/how (does|do) (it|this) work/i.test(t))return['You show us your product. We turn it into a character and send you a script. You approve it, we make the episode, and you post it. On Monthly, a new episode comes every week.'];
  for(const[r,a,f]of RULES)if(r.test(t))return[a,f];
  if(/^\s*(hi|hello|hey|good (morning|afternoon|evening)|yo)\b.{0,20}$/i.test(t))return['Hello, and welcome. What do you sell?'];
  return['Thank you. A person from the studio will read this and reply here.','hand'];
};

const css=document.createElement('style');css.textContent=`
#sr-open{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:18px;z-index:20;display:flex;align-items:center;gap:10px;min-height:58px;padding:0 24px 0 20px;border:3px solid var(--ink);border-radius:99px;background:var(--ye);color:var(--ink);font-weight:750;box-shadow:6px 6px 0 #1b120d}
#sr-open svg{width:26px;height:26px}#sr-open i{position:absolute;top:-8px;right:-4px;min-width:26px;height:26px;border-radius:99px;background:#c2210c;color:#fff;font:700 15px/26px Sofia,sans-serif;text-align:center}
#sr{position:fixed;right:18px;bottom:18px;z-index:30;width:min(400px,calc(100vw - 36px));height:min(640px,calc(100dvh - 36px));display:flex;flex-direction:column;background:var(--wh);color:var(--ink);border:3px solid var(--ink);border-radius:26px;overflow:hidden;box-shadow:10px 10px 0 #1b120d}
#sr header{position:static;display:flex;align-items:center;gap:12px;background:var(--or);padding:14px 14px 14px 18px}#sr header img{width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:50% 62%;border:3px solid var(--ink)}
#sr header b{font:italic 900 28px/1 Condensed,Impact,sans-serif;display:block}#sr header span{font-size:14px;font-weight:600}#sr header button{margin-left:auto;width:44px;height:44px;border:0;border-radius:50%;background:var(--ink);color:var(--wh);font-size:22px;line-height:1}
#sr .log{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:18px;display:flex;flex-direction:column;gap:10px}
#sr .m{max-width:84%;padding:11px 15px;border-radius:18px;font-size:16px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
#sr .you{align-self:flex-end;background:var(--ink);color:var(--wh);border-bottom-right-radius:5px}#sr .bot{align-self:flex-start;background:#f3e6dc;border-bottom-left-radius:5px}#sr .studio{align-self:flex-start;background:var(--ye);border-bottom-left-radius:5px}
#sr .by{align-self:flex-start;font-size:13px;color:var(--dim);margin:4px 0 -6px 4px}
#sr .chips{display:flex;flex-wrap:wrap;gap:8px;padding:0 18px 12px}#sr .chips button{min-height:44px;padding:8px 16px;border-radius:99px;border:2px solid var(--ink);background:none;font-size:15px;font-weight:650}
#sr form{margin:0;display:flex;gap:8px;padding:12px;border-top:2px solid var(--ink)}#sr form input{min-height:48px;flex:1;border-radius:99px;padding:8px 18px;font-size:16px}#sr form button{min-height:48px;padding:8px 20px;border:0;border-radius:99px;background:var(--ink);color:var(--wh);font-weight:750}
#sr .mail{background:#fff4d8;border-top:2px solid var(--ink);padding:12px 14px 14px}#sr .mail label{font-size:15px;font-weight:700}#sr .mail form{padding:8px 0 0;border:0}#sr .mail .nw{display:flex;gap:10px;font-weight:500;padding:10px 0 0;cursor:pointer}#sr .nw input{width:20px;height:20px;flex:none;margin:0;accent-color:var(--or)}#sr .mail p{font-size:14px;margin-top:6px;color:#8a1606}
#sr .tiny{font-size:13px;color:var(--dim);padding:0 18px 10px;margin:0}
footer{padding-bottom:104px}
@media(max-width:560px){#sr{inset:0;width:auto;height:auto;border:0;border-radius:0;box-shadow:none}#sr-open{right:14px;bottom:14px;min-height:56px}body.chatting{overflow:hidden}}`;
document.head.append(css);

const box=document.createElement('div');box.innerHTML=`
<button id="sr-open" aria-haspopup="dialog"><svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 4h20v14H12l-5 5v-5H3z"/><path d="M8 9.500h10M8 13.500h6"/></svg>Chat<i id="sr-n" hidden></i></button>
<section id="sr" role="dialog" aria-label="Chat with Vincent Rhys Studio" hidden>
<header><img src="v/twanglo.jpg" alt=""><div><b>Vincent Rhys Studio</b><span id="sr-s">Quick answers now, a person soon</span></div><button id="sr-x" aria-label="Close chat">×</button></header>
<div class="log" id="sr-log" role="log" aria-live="polite"></div>
<div class="chips" id="sr-chips"></div>
<div class="mail" id="sr-mail" hidden><label for="sr-email">Where can we reply if you leave?</label><form id="sr-mf" novalidate><input id="sr-email" type="email" autocomplete="email" placeholder="you@brand.com"><button>Save</button></form><label class="nw"><input type="checkbox" id="sr-nw">Also send me news and offers. I can stop them any time.</label><p id="sr-me" role="alert"></p></div>
<p class="tiny" id="sr-off" role="status" style="color:#8a1606;font-weight:700" hidden>Not sent yet. We're trying again.</p><p class="tiny">We keep your messages so we can answer you. Please don't send card details or passwords here.</p>
<form id="sr-f"><input id="sr-t" aria-label="Your message" placeholder="Write a message" autocomplete="off" maxlength="1500"><button>Send</button></form>
</section>`;document.body.append(...box.children);
const $=i=>document.getElementById(i),sr=$('sr');
let typing=false;
const seen=()=>{const c=chat();if(c.seenYou!==c.msgs.length&&c.msgs.length){c.seenYou=c.msgs.length;Store.save(c)}};
function draw(){
  const c=chat(),L=$('sr-log'),top=L.scrollTop;L.textContent='';
  const put=(cls,t)=>{const d=document.createElement('div');d.className=cls;d.textContent=t;L.append(d)};
  put('by','Automatic reply');put('m bot','Hi, welcome to Vincent Rhys Studio. We give products a life. What do you sell?');
  let prev='bot';
  for(const m of c.msgs){if(m.who!=='you'&&m.who!==prev)put('by',m.who==='bot'?'Automatic reply':'Vincent Rhys Studio');put('m '+m.who,m.text);prev=m.who}
  if(typing)put('by','Writing…');
  $('sr-off').hidden=!(fails>1&&c.msgs.some(m=>m.un));
  $('sr-chips').hidden=c.msgs.length>0;
  $('sr-mail').hidden=!(c.handed&&!c.email);
  $('sr-s').textContent=c.msgs.some(m=>m.who==='studio')?'You\'re talking to the studio':'Quick answers now, a person soon';
  if(!sr.hidden){if(L.dataset.n!==String(L.childElementCount)+typing)L.scrollTop=1e6;else L.scrollTop=top;L.dataset.n=String(L.childElementCount)+typing;seen()}
  const n=c.msgs.slice(c.seenYou||0).filter(m=>m.who==='studio').length;$('sr-n').hidden=!n||!sr.hidden;$('sr-n').textContent=n;
}
const say=(t,name)=>{t=t.trim();if(!t)return;add('you',t,name?{name}:{});
  const c=chat();
  if(c.msgs.some(m=>m.who==='studio')&&Date.now()-c.msgs.filter(m=>m.who==='studio').pop().at<864e5)return; // a person is talking: the helper stays quiet
  typing=true;draw();setTimeout(()=>{typing=false;let[a,f]=reply(t);const e=t.match(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i);
    if(e){a='Thank you, we\'ve saved '+e[0]+'. A person will reply here or by email.';f='hand'}
    else if(/https?:\/\/|www\.|\b[a-z0-9-]+\.(com|co|shop|store|io|ng|uk|net|app)\b/i.test(t)){a='Got it, we\'ll have a look at that. Who usually buys it, and what do you want people to feel when they see it?';f='hand'}
    add('bot',a,{...(f?{handed:true}:{}),...(e?{email:e[0]}:{})})},700)};
const open=w=>{sr.hidden=false;$('sr-open').hidden=true;document.body.classList.add('chatting');draw();sync();if(w==='scene'&&!chat().msgs.length)say('I want a free first scene');if(matchMedia('(min-width:561px)').matches)$('sr-t').focus()};
const close=()=>{sr.hidden=true;$('sr-open').hidden=false;document.body.classList.remove('chatting');draw();$('sr-open').focus()};
$('sr-open').onclick=()=>open();$('sr-x').onclick=close;addEventListener('keydown',e=>e.key==='Escape'&&!sr.hidden&&close());
document.addEventListener('click',e=>{const b=e.target.closest('[data-chat]');if(b){e.preventDefault();open(b.dataset.chat)}});
$('sr-chips').innerHTML=CHIPS.map(c=>`<button type="button">${c[0]}</button>`).join('');[...$('sr-chips').children].forEach((b,i)=>b.onclick=()=>say(CHIPS[i][1]));
$('sr-f').onsubmit=e=>{e.preventDefault();say($('sr-t').value);$('sr-t').value=''};
$('sr-mf').onsubmit=e=>{e.preventDefault();const v=$('sr-email').value.trim();if(!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)){$('sr-me').textContent='Please check that email address.';return}add('bot','Saved. We\'ll reply here or to '+v+'.',{email:v,...($('sr-nw').checked?{news:Date.now()}:{})})};
Store.watch(draw);draw();if(LIVE){sync();document.addEventListener('visibilitychange',()=>!document.hidden&&sync())}
window.SRChat={open,order(o){
  add('you',`I'd like to order: ${o.plan}\nPaying in: ${o.pay}${o.brand?'\nBrand: '+o.brand:''}`,{email:o.email,name:o.name||chat().name,brand:o.brand,order:o.plan,...(o.news?{news:Date.now()}:{})});
  add('bot','Thank you. A person will check your order and send the invoice to '+o.email+'. Work starts after it\'s paid.')},
send(t,name){open();say(t,name)}};
}
