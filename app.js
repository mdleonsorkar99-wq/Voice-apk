const $=id=>document.getElementById(id);
const V="2025-04-16";
const LANGS="bn en hi ta te gu mr kn ml pa ar tr ru es fr de it pt nl pl sv ja ko zh id vi".split(" ");
const SAMPLE={bn:"হ্যালো, আমি আপনার লেখাটা পড়ে শোনাচ্ছি। আমার কণ্ঠ কেমন লাগছে?",en:"Hello! This is how I sound when I read your text out loud.",hi:"नमस्ते, मैं आपका लिखा हुआ पढ़कर सुना रही हूँ।",es:"Hola, así es como sueno cuando leo tu texto.",fr:"Bonjour, voici ma voix quand je lis votre texte.",de:"Hallo, so klinge ich, wenn ich Ihren Text vorlese.",ja:"こんにちは、これが私の声です。",ar:"مرحبا، هذا هو صوتي عندما أقرأ نصك."};
const dn=(()=>{try{return new Intl.DisplayNames(["bn"],{type:"language"})}catch(e){return null}})();
const lname=c=>{try{return dn?dn.of(c):c}catch(e){return c}};
function say(t,err){$("msg").textContent=t;$("msg").className=err?"err":""}
function hdr(){return{"X-API-Key":"__CARTESIA_KEY__","Cartesia-Version":V}}
let VOICES=[],sel=null,tab="all",shown=40,fav=new Set();
try{$("key").value=localStorage.getItem("cartesia_key")||"";fav=new Set(JSON.parse(localStorage.getItem("cartesia_fav")||"[]"))}catch(e){}
$("lang").innerHTML=LANGS.map(c=>`<option value="${c}">${lname(c)}</option>`).join("");

async function loadVoices(){
  
  try{localStorage.setItem("cartesia_key",$("key").value.trim())}catch(e){}
  say("ভয়েস লোড হচ্ছে…");$("loadbtn").disabled=true;
  try{
    let out=[],after=null;
    for(let i=0;i<40;i++){
      const r=await fetch("https://api.cartesia.ai/voices?limit=100"+(after?"&starting_after="+after:""),{headers:hdr()});
      if(!r.ok)throw new Error(r.status+" "+await r.text());
      const j=await r.json();const d=Array.isArray(j)?j:(j.data||[]);
      out=out.concat(d);say(out.length+"টি ভয়েস লোড হয়েছে…");
      if(Array.isArray(j)||!j.has_more||!d.length)break;
      after=d[d.length-1].id;
    }
    if(!out.length)throw new Error("কোনো ভয়েস পাওয়া যায়নি");
    VOICES=out;
    const ls=[...new Set(out.map(v=>v.language).filter(Boolean))].sort();
    $("vlang").innerHTML='<option value="">যেকোনো ভাষা</option>'+ls.map(c=>`<option value="${c}">${lname(c)}</option>`).join("");
    shown=40;animNext=true;render();say(out.length+"টি ভয়েস পাওয়া গেছে ✓");if($("adm").open)$("adm").close();
  }catch(e){say("ভয়েস লোড হয়নি: "+e.message,1)}
  $("loadbtn").disabled=false;
}
function filtered(){
  const q=$("q").value.trim().toLowerCase(),g=$("gender").value,l=$("vlang").value;
  return VOICES.filter(v=>(tab==="all"||fav.has(v.id))&&(!g||v.gender===g)&&(!l||v.language===l)&&(!q||((v.name||"")+" "+(v.description||"")).toLowerCase().includes(q)));
}
let animNext=false;
function hue(t){let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))%360;return h}
function render(){
  const an=animNext;animNext=false;
  const f=filtered();$("cnt").textContent=VOICES.length?"("+f.length+"টি)":"";
  if(!VOICES.length)return;
  $("list").innerHTML=f.slice(0,shown).map((v,i)=>{
    const gi=v.gender==="feminine"?"♀":v.gender==="masculine"?"♂":"";
    const nm=v.name||v.id;
    return `<div class="v${v.id===sel?" sel":""}${an?" in":""}" data-id="${v.id}" style="--h:${hue(nm)};--i:${Math.min(i,12)}">
<button class="play" data-a="play" aria-label="শুনুন">▶</button>
<div class="info"><div class="nm">${esc(nm)}<i class="eq"><b></b><b></b><b></b><b></b></i>${gi?`<span class="tag ${v.gender==="feminine"?"f":"m"}">${gi}</span>`:""}${v.language?`<span class="tag l">${lname(v.language)}</span>`:""}</div><div class="ds">${esc(v.description||"")}</div></div>
<div class="acts"><button data-a="pick">${v.id===sel?"নির্বাচিত ✓":"বেছে নিন"}</button><button class="star${fav.has(v.id)?" on":""}" data-a="fav">${fav.has(v.id)?"★":"☆"}</button></div></div>`}).join("")||'<p class="mut">কোনো ভয়েস মেলেনি।</p>';
  $("more").hidden=f.length<=shown;
}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function pick(id){sel=id;const v=VOICES.find(x=>x.id===id);$("chosen").textContent=v?v.name:id;render()}

async function tts(id,text,lang){
  const r=await fetch("https://api.cartesia.ai/tts/bytes",{method:"POST",headers:{...hdr(),"Content-Type":"application/json"},
    body:JSON.stringify({model_id:$("model").value,transcript:text,voice:{mode:"id",id},language:lang,output_format:{container:"wav",encoding:"pcm_f32le",sample_rate:44100}})});
  if(!r.ok)throw new Error(r.status+" "+await r.text());
  return URL.createObjectURL(await r.blob());
}
const pv=new Audio(),cache={};let curBtn=null;
function stopUI(){document.querySelectorAll(".v.playing").forEach(r=>r.classList.remove("playing"));if(curBtn)curBtn.textContent="▶"}
pv.onended=pv.onpause=stopUI;
$("list").onclick=async e=>{
  const b=e.target.closest("button");if(!b)return;
  const id=b.closest(".v").dataset.id,a=b.dataset.a;
  if(a==="pick"){pick(id);return}
  if(a==="fav"){fav.has(id)?fav.delete(id):fav.add(id);try{localStorage.setItem("cartesia_fav",JSON.stringify([...fav]))}catch(x){}render();return}
  if(a==="play"){
    if(curBtn===b&&!pv.paused){pv.pause();return}
    stopUI();pv.pause();
    curBtn=b;const v=VOICES.find(x=>x.id===id);
    const lang=(v&&v.language)||$("lang").value;
    const txt=SAMPLE[lang]||SAMPLE.en;const k=id+lang+$("model").value;
    try{
      b.textContent="…";
      if(!cache[k])cache[k]=await tts(id,txt,lang);
      pv.src=cache[k];await pv.play();b.textContent="⏸";b.closest(".v").classList.add("playing");
    }catch(err){b.textContent="▶";say("শোনা যায়নি: "+err.message,1)}
  }
};
$("go").onclick=async()=>{
  const text=$("text").value.trim(),id=$("vid").value.trim()||sel;
  
  if(!id){say("নিচের তালিকা থেকে একটি ভয়েস বেছে নিন",1);return}
  if(!text){say("কিছু লিখুন",1);return}
  $("go").disabled=true;$("go").textContent="⏳ তৈরি হচ্ছে…";say("তৈরি হচ্ছে…");
  try{
    const url=await tts(id,text,$("lang").value);
    const p=$("player");p.src=url;p.hidden=false;p.play().catch(()=>{});
    $("dla").href=url;$("dl").hidden=false;
    $("dla").onclick=async ev=>{
      const P=window.Capacitor&&Capacitor.Plugins;
      if(!P||!P.Filesystem||!P.Share)return;
      ev.preventDefault();
      try{
        const blob=await (await fetch(url)).blob();
        const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(",")[1]);r.onerror=rej;r.readAsDataURL(blob)});
        const name="voice-"+Date.now()+".wav";
        const f=await P.Filesystem.writeFile({path:name,data,directory:"CACHE"});
        await P.Share.share({title:name,url:f.uri});
      }catch(err){if(!/cancel/i.test(err.message||""))say("ডাউনলোড হয়নি: "+err.message,1)}
    };
    say("তৈরি হয়েছে ✓");
  }catch(e){say("ত্রুটি: "+e.message,1)}
  $("go").disabled=false;$("go").textContent="🎧 ভয়েস তৈরি করুন";
};
$("loadbtn").onclick=loadVoices;
$("admbtn").onclick=()=>$("adm").showModal();
$("admx").onclick=()=>$("adm").close();
$("clrkey").onclick=()=>{$("key").value="";try{localStorage.removeItem("cartesia_key")}catch(e){}VOICES=[];sel=null;$("chosen").textContent="কোনোটি নয় (নিচ থেকে বেছে নিন)";$("list").innerHTML='<p class="mut">ভয়েস এখনো লোড হয়নি।</p>';$("cnt").textContent="";say("Key মুছে ফেলা হয়েছে")};
$("q").oninput=()=>{shown=40;animNext=true;render()};
$("gender").onchange=$("vlang").onchange=()=>{shown=40;animNext=true;render()};
$("more").onclick=()=>{shown+=40;render()};
$("t-all").onclick=()=>{tab="all";$("t-all").className="on";$("t-fav").className="";shown=40;animNext=true;render()};
$("t-fav").onclick=()=>{tab="fav";$("t-fav").className="on";$("t-all").className="";shown=40;animNext=true;render()};
loadVoices();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

const APPV=Number("__APP_VERSION__")||0;
(async()=>{try{
  const r=await fetch("https://api.github.com/repos/mdleonsorkar99-wq/Voice-apk/releases/latest");if(!r.ok)return;
  const j=await r.json(),n=parseInt(String(j.tag_name).replace(/\D/g,""));
  if(!APPV||!(n>APPV))return;
  const a=(j.assets||[]).find(x=>/\.apk$/.test(x.name));
  const d=document.createElement("div");
  d.style.cssText="position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:99;background:#76b900;color:#000;padding:12px 14px;font-weight:700;display:flex;gap:10px;align-items:center;justify-content:space-between";
  d.innerHTML="<span>🔔 নতুন আপডেট এসেছে</span>";
  const b=document.createElement("a");b.textContent="আপডেট করুন";b.href=a?a.browser_download_url:j.html_url;b.target="_blank";
  b.style.cssText="background:#000;color:#fff;padding:8px 12px;text-decoration:none";
  d.appendChild(b);document.body.appendChild(d);
}catch(e){}})();
