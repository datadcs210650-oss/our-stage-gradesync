/* OSC appearance + nonblocking progress */
(function(){"use strict";if(window.OSCAppearance)return;
const key="osc-appearance-v1",modes=["system","light","dark"],names={system:"Theo hệ thống",light:"Sáng",dark:"Tối"},media=matchMedia("(prefers-color-scheme: dark)"),embedded=parent!==window;
let mode="system",external=null;try{const v=localStorage.getItem(key)||(!embedded?localStorage.getItem("gsTheme"):null);if(modes.includes(v))mode=v}catch(_){}
const shell=()=>document.getElementById("app-view");
const activeApp=()=>window.currentUserData&&shell()?.style.display==="flex";
const get=()=>!activeApp()&&(!external||shell())?{mode:"light",theme:"light"}:({mode:external?.mode||mode,theme:external?.theme||(mode==="system"?(media.matches?"dark":"light"):mode)});
function apply(notify=true){const v=get();document.documentElement.dataset.oscTheme=v.theme;document.documentElement.style.colorScheme=v.theme;for(const el of document.querySelectorAll(".gs-theme-select"))el.value=v.mode;document.body?.classList.remove("dark-mode");if(notify)window.dispatchEvent(new CustomEvent("osc-appearance-change",{detail:v}))}
function choose(v){if(!activeApp()||!modes.includes(v))return;if(embedded){if(window.oscGradingCall)window.oscGradingCall("console-theme",{mode:v}).catch(()=>{});return}mode=v;external=null;try{localStorage.setItem(key,v)}catch(_){}apply()}
window.OSCAppearance={get,set:choose,receive(v){if(embedded&&v&&modes.includes(v.mode)&&["light","dark"].includes(v.theme)){external={mode:v.mode,theme:v.theme};apply(false)}}};
media.addEventListener?.("change",()=>{if(!external&&mode==="system")apply()});window.addEventListener("storage",e=>{if(e.key===key&&!external){mode=modes.includes(e.newValue)?e.newValue:"system";apply()}});apply(false);
const active=new Map();let seq=0,bar,label,showTimer,hideTimer,lastGesture=-Infinity;
function mount(){if(bar||!document.body)return;bar=document.createElement("div");bar.className="osc-progress";bar.hidden=true;bar.setAttribute("role","status");bar.setAttribute("aria-live","polite");const track=document.createElement("span");track.className="osc-progress-track";label=document.createElement("span");label.className="osc-progress-label";bar.append(track,label);document.body.append(bar)}
function sync(){if(!active.size){clearTimeout(showTimer);showTimer=null;clearTimeout(hideTimer);hideTimer=setTimeout(()=>{if(!active.size&&bar)bar.hidden=true},100);return}clearTimeout(hideTimer);if(!showTimer)showTimer=setTimeout(()=>{showTimer=null;mount();if(bar&&active.size){bar.hidden=false;label.textContent=Array.from(active.values()).at(-1)}},120);if(bar&&!bar.hidden)label.textContent=Array.from(active.values()).at(-1)}
function begin(message="Đang xử lý…"){const id=++seq;active.set(id,message);sync();let done=false;const end=()=>{if(done)return;done=true;clearTimeout(watchdog);active.delete(id);sync()};const watchdog=setTimeout(end,75000);return end}
function pulse(message="Đang chuyển trang…"){const end=begin(message);requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(end,180)));return end}
window.OSCProgress={begin,pulse,foreground:()=>performance.now()-lastGesture<1400};
document.addEventListener("click",e=>{if(e.isTrusted){lastGesture=performance.now();if(e.target.closest(".nav button[data-tab],.gsx-page,#nav-menu .menu-item,#workspaceDock button,[data-osc-page]"))pulse()}},true);
document.addEventListener("change",e=>{if(e.isTrusted)lastGesture=performance.now()},true);document.addEventListener("submit",e=>{if(e.isTrusted){lastGesture=performance.now();pulse("Đang xử lý biểu mẫu…")}},true);
if(typeof window.fetch==="function"){const original=window.fetch;window.fetch=function(input,opts){let url;try{url=new URL(typeof input==="string"?input:input.url||String(input),location.href)}catch(_){}const end=((url?.origin===location.origin&&url.pathname.startsWith("/api/"))||(!embedded&&url?.origin==="https://nkpfzjhqtdjcfypkishv.supabase.co"))&&window.OSCProgress.foreground()?begin("Đang xử lý yêu cầu…"):null;try{return original.apply(this,arguments).finally(()=>end?.())}catch(e){end?.();throw e}}}
function syncAppearance(){
  if(!activeApp())document.getElementById("gs-settings")?.classList.remove("open");
  apply();
}
// Optional assets are not required for Google sign-in or manual scoring.
if(!window.oscEnsureAsset&&!embedded){
 const assets={XLSX:"https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js",Chart:"https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js",html2pdf:"https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"},jobs=new Map();
 window.oscEnsureAsset=function(name){
  if(!Object.hasOwn(assets,name))return Promise.reject(Error("Thư viện không hợp lệ."));
  if(window[name])return Promise.resolve(window[name]);if(jobs.has(name))return jobs.get(name);
  const task=new Promise((resolve,reject)=>{const script=document.createElement("script");script.async=true;script.src=assets[name];let done=false;
   const finish=ok=>{if(done)return;done=true;clearTimeout(timer);if(ok&&window[name])resolve(window[name]);else{script.remove();reject(Error("Không tải được thư viện "+name+". Hãy thử lại."))}};
   const timer=setTimeout(()=>finish(false),15000);script.onload=()=>finish(true);script.onerror=()=>finish(false);document.head.append(script);
  });jobs.set(name,task);task.catch(()=>{if(jobs.get(name)===task)jobs.delete(name)});return task;
 };
}
const initial=begin("Đang tải website…");function wrapAsyncNavigation(){for(const name of ["renderRoomBooking","renderRehearsalSchedules","renderDriveHub","renderBoardDirectors","renderFreeLookup","renderMemberQrAdmin","loadApprovalRequests","loadAuditLogs","loadTrashBin","downloadSemesterEndReportPDF","downloadFinanceReportPDF"]){const original=window[name];if(typeof original!=="function"||original.__oscProgressWrapped)continue;const wrapped=function(){const end=window.OSCProgress.foreground()?begin("Đang tải dữ liệu…"):null;try{const value=original.apply(this,arguments);if(value&&typeof value.then==="function")return value.finally(()=>end?.());end?.();return value}catch(e){end?.();throw e}};wrapped.__oscProgressWrapped=true;window[name]=wrapped}}
function boot(){
  mount();syncAppearance();wrapAsyncNavigation();initial();
  const app=document.getElementById("app-view");
  if(app)new MutationObserver(syncAppearance).observe(app,{attributes:true,attributeFilter:["style"]});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();

/* Shared OSC Festival Experience - visual layer only. */
(function festival(doc,win){
"use strict";if(win.OSCFestival)return;
const themes={
christmas:["#174737","#245f48","#922B3E","#D6B16C","#F4F5EF","#e5eee8","#071e19","#315b48","#14251f","#20362d","#395448","#c2dfcd","#51655a","#d8e2da"],
tet:["#A31629","#ba2536","#D94738","#D8A33F","#FFF4E3","#ffeadc","#320911","#a12b35","#2b171a","#402327","#67404a","#ffc5bd","#79564c","#ebd7c5"],
summer:["#234D68","#326481","#E87551","#EBC77D","#F2F5F8","#e5edf3","#102b44","#244c65","#142532","#203645","#405a6c","#b6dbf0","#4f6573","#d6e1e9"],
autumn:["#784326","#94582f","#B87938","#D9AE65","#F8F1E5","#f3e6d3","#291711","#8b5334","#2b221b","#3c2e24","#5e4b3c","#f2d4a4","#705d4d","#e6d7c4"]};
const pi=Math.PI,dr=pi/180,syn=29.530588853,epoch=2415021.076998695;
function jd(d,m,y){const a=Math.floor((14-m)/12),yy=y+4800-a,mm=m+12*a-3;return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045;}
function moon(k){const T=k/1236.85,T2=T*T,T3=T2*T;let j=2415020.75933+29.53058868*k+.0001178*T2-.000000155*T3+.00033*Math.sin((166.56+132.87*T-.009173*T2)*dr);const M=(359.2242+29.10535608*k-.0000333*T2-.00000347*T3)*dr,mp=(306.0253+385.81691806*k+.0107306*T2+.00001236*T3)*dr,F=(21.2964+390.67050646*k-.0016528*T2-.00000239*T3)*dr,c=(.1734-.000393*T)*Math.sin(M)+.0021*Math.sin(2*M)-.4068*Math.sin(mp)+.0161*Math.sin(2*mp)-.0004*Math.sin(3*mp)+.0104*Math.sin(2*F)-.0051*Math.sin(M+mp)-.0074*Math.sin(M-mp)+.0004*Math.sin(2*F+M)-.0004*Math.sin(2*F-M)-.0006*Math.sin(2*F+mp)+.001*Math.sin(2*F-mp)+.0005*Math.sin(2*mp+M),dt=T< -11?.001+.000839*T+.0002261*T2-.00000845*T3-.000000081*T*T3:-.000278+.000265*T+.000262*T2;return Math.floor(j+c-dt+.5+7/24);}
function sector(day){const T=(day-.5-7/24-2451545)/36525,T2=T*T,M=(357.52910+35999.05030*T-.0001559*T2-.00000048*T*T2)*dr,L0=280.46645+36000.76983*T+.0003032*T2,dL=(1.914600-.004817*T-.000014*T2)*Math.sin(M)+(.019993-.000101*T)*Math.sin(2*M)+.000290*Math.sin(3*M);let L=(L0+dL)*dr;L-=2*pi*Math.floor(L/(2*pi));return Math.floor(L/pi*6);}
function month11(y){const k=Math.floor((jd(31,12,y)-2415021)/syn);let n=moon(k);return sector(n)>=9?moon(k-1):n;}
function leapOffset(a11){const k=Math.floor(.5+(a11-epoch)/syn);let i=1,a=sector(moon(k+i)),last;do{last=a;i++;a=sector(moon(k+i));}while(a!==last&&i<14);return i-1;}
function tetDay(y){const a=month11(y-1),b=month11(y);let off=2;if(b-a>365&&off>=leapOffset(a))off++;return moon(Math.floor(.5+(a-epoch)/syn)+off);}
function seasonAt(date=new Date()){const d=new Date(date.getTime()+25200000),m=d.getUTCMonth()+1,y=d.getUTCFullYear();if(m===1){const t=tetDay(y);if(t>=jd(1,1,y)&&t<=jd(31,1,y)&&jd(d.getUTCDate(),1,y)>=t-7)return "tet";}return m>=2&&m<=4?"tet":m>=5&&m<=7?"summer":m>=8&&m<=10?"autumn":"christmas";}
const root=doc.documentElement,keys=["primary","primary2","accent","gold","bg","soft","night","mid","darkbg","darkcard","darkline","lightink","muted","line"];
const vars=Object.entries(themes).map(([k,v])=>`html[data-osc-festival="${k}"]{${keys.map((x,i)=>`--fest-${x}:${v[i]}`).join(";")}}`).join("\n");
const css=vars+`
@media screen{
html[data-osc-festival]{--osc-ui-bg:var(--fest-bg);--osc-ui-raised:var(--fest-soft);--osc-ui-line:var(--fest-line);--osc-ui-accent:var(--fest-primary);--osc-ui-accent-text:var(--fest-primary);--osc-ui-muted:var(--fest-muted);--fest-surface:#fff;--fest-ink:#29282c;--fest-link:var(--fest-primary);--fest-panel:var(--fest-soft);--fest-border:var(--fest-line)}
html[data-osc-festival][data-osc-theme="dark"]{--osc-ui-bg:var(--fest-darkbg);--osc-ui-card:var(--fest-darkcard);--osc-ui-raised:var(--fest-darkcard);--osc-ui-input:var(--fest-darkbg);--osc-ui-line:var(--fest-darkline);--osc-ui-accent:var(--fest-lightink);--osc-ui-accent-text:var(--fest-lightink);--osc-ui-text:#f6f3f5;--osc-ui-muted:var(--fest-lightink);--fest-surface:var(--fest-darkcard);--fest-ink:#f6f3f5;--fest-link:var(--fest-lightink);--fest-panel:var(--fest-darkcard);--fest-border:var(--fest-darkline)}
html[data-osc-festival]{--burgundy:var(--fest-primary)!important;--burgundy-dark:var(--fest-night)!important;--burgundy-soft:var(--fest-panel)!important;--shell-burgundy:var(--fest-primary)!important;--shell-sidebar:var(--fest-primary)!important;--shell-sidebar-2:var(--fest-night)!important;--shell-bg:var(--osc-ui-bg)!important;--v97-bg:var(--osc-ui-bg)!important;--v97-surface:var(--fest-surface)!important;--v97-surface-2:var(--fest-panel)!important;--v97-surface-3:var(--fest-panel)!important;--v97-ink:var(--fest-ink)!important;--v97-muted:var(--osc-ui-muted)!important;--v97-line:var(--fest-border)!important;--v97-line-strong:var(--fest-border)!important;--v97-wine:var(--fest-link)!important;--v97-wine-2:var(--fest-primary2)!important;--v97-wine-soft:var(--fest-panel)!important;--v97-gold:var(--fest-gold)!important;--v96-wine:var(--fest-link)!important;--v96-wine2:var(--fest-primary2)!important;--v96-rose:var(--fest-accent)!important;--v96-gold:var(--fest-gold)!important;--v96-line:var(--fest-border)!important;--gs-primary:var(--fest-primary)!important;--gs-primary2:var(--fest-night)!important;--gs-accent:var(--fest-gold)!important;--gs-bg:var(--osc-ui-bg)!important;--gs-card:var(--fest-surface)!important;--gs-text:var(--fest-ink)!important;--gs-muted:var(--osc-ui-muted)!important;--gs-border:var(--fest-border)!important}
html[data-osc-festival] body.auth-admin,html[data-osc-festival] body.auth-admin .main{background:var(--osc-ui-bg)!important}
html[data-osc-festival] body.auth-admin .sidebar,html[data-osc-festival] #app-view .sidebar-gradient{background:linear-gradient(155deg,var(--fest-primary),var(--fest-night))!important;color:#fff!important}
html[data-osc-festival] body.auth-admin .nav button[data-tab].active{background:var(--fest-primary2)!important;color:#fff!important}
html[data-osc-festival] body.auth-admin .dashboard-hero{background:radial-gradient(ellipse at 85% 0%,var(--fest-primary2),transparent 65%),linear-gradient(145deg,var(--fest-primary),var(--fest-night))!important;color:#fff!important}
html[data-osc-festival] body.auth-admin .dashboard-hero :is(h1,h2,h3,p,.eyebrow){color:#fff!important}
html[data-osc-festival] body.auth-admin :is(.primary,.rb-primary):not(.danger):not(.success),html[data-osc-festival] #app-view :is(.gs-primary-red,.gs-save-btn):not(.gs-danger-btn){background:linear-gradient(135deg,var(--fest-primary2),var(--fest-primary))!important;color:#fff!important;border-color:transparent!important}
html[data-osc-festival] body.auth-admin .workspace-tab.active,html[data-osc-festival] body.auth-admin .rb-tabs button.active,html[data-osc-festival] #app-view :is(.gs-admin-tab,.gs-content-tab).active{background:var(--fest-panel)!important;color:var(--fest-link)!important;border-color:var(--fest-border)!important}
html[data-osc-festival] #app-view .gs-view-chip.active{background:var(--fest-primary)!important;border-color:var(--fest-primary)!important;color:#fff!important}
html[data-osc-festival] #app-view .gs-candidate-item.active{background:var(--fest-panel)!important;border-left-color:var(--fest-primary)!important}
html[data-osc-festival] #app-view .gs-sidebar-toggle{background:var(--fest-surface)!important;color:var(--fest-link)!important;border-color:var(--fest-border)!important}
html[data-osc-festival] #app-view .menu-item.active{background:#ffffff26!important;color:#fff!important}
html[data-osc-festival] .osc-progress-track{background:linear-gradient(90deg,var(--fest-primary),var(--fest-gold))!important}
html[data-osc-festival] body.auth-admin :is(.rb-week-panel-header,.rb-week-day-header){background:var(--fest-panel)!important;border-color:var(--fest-border)!important}
html[data-osc-festival][data-osc-surface="public"] body{background:var(--osc-ui-bg)!important}
html[data-osc-festival][data-osc-surface="public"] body :is(.primary,.btn.primary,.rb-primary,.osc-sf-primary,.cp-primary,.rn-primary,button[type="submit"],#entry-submit,#copy,#copy-code):not(.danger):not(.secondary):not(.success):not([data-status]){background:var(--fest-primary)!important;color:#fff!important;border-color:var(--fest-primary)!important}
html[data-osc-festival][data-osc-surface="public"] body :is(.v41-public-topbar,.rn-public-header,.rb-week-panel-header,.osc-sf-public-head){border-color:var(--fest-border)!important}
html[data-osc-festival][data-osc-surface="public"] body a[href="/xac-thuc-bien-ban"]{background:var(--fest-primary)!important;color:#fff!important}
html[data-osc-festival][data-osc-surface="public"] body:has(#entry-submit) header{background:var(--fest-surface)!important;color:var(--fest-link)!important;border-color:var(--fest-border)!important}
html[data-osc-festival][data-osc-surface="public"] body:has(#entry-submit) .payment-hero{background:var(--fest-panel)!important;border-color:var(--fest-border)!important}
html[data-osc-festival][data-osc-surface="public"] body:has(#entry-submit) :is(#qr-frame,#qr){background:#fff!important}
html[data-osc-festival][data-osc-surface="public"] body:has(>main>a[href="/xac-thuc-bien-ban"]) h1{color:var(--fest-link)!important}
html[data-osc-festival] body #loginScreen[data-osc-season],html[data-osc-festival] body #login-view.osc-festival-login{background:radial-gradient(ellipse at 50% 45%,var(--fest-mid),var(--fest-night) 85%)!important}
html[data-osc-festival="summer"] body #loginScreen[data-osc-season],html[data-osc-festival="summer"] body #login-view.osc-festival-login{background:radial-gradient(ellipse at 82% 12%,#c79349 0%,#577f8d 26%,#244c65 49%,#102b44 80%)!important}
html[data-osc-festival] body #loginScreen[data-osc-season]::before,html[data-osc-festival] body #loginScreen[data-osc-season]::after,html[data-osc-festival] body #loginScreen[data-osc-season] .login-stage::before,html[data-osc-festival] body #loginScreen[data-osc-season] .simple-login-head h2::after{display:none!important;content:none!important}
html[data-osc-festival] body #loginScreen[data-osc-season] .login-panel{background:linear-gradient(145deg,#ffffff32,#ffffff15)!important;border-color:#ffffff55!important}
html[data-osc-festival] body #loginScreen[data-osc-season] #loginBtn{background:var(--fest-primary)!important;color:#fff!important}
html[data-osc-festival] body #loginScreen[data-osc-season] #loginForm :is(.login-input-icon,#loginPasswordToggle){color:var(--fest-primary)!important;-webkit-text-fill-color:var(--fest-primary)!important}
html[data-osc-festival] body #loginScreen[data-osc-season] .login-input-wrap{background:#f7f3f5!important;border-color:#e5d7d9!important}
html[data-osc-festival] body #login-view.osc-festival-login{isolation:isolate;overflow:auto}
html[data-osc-festival] body #login-view.osc-festival-login>div.absolute.inset-0:not(.osc-festival-scene){display:none!important}
html[data-osc-festival] body #login-view.osc-festival-login>div.relative{z-index:2;background:#fffef8e8!important;border-color:#ffffffaa!important;backdrop-filter:blur(34px);-webkit-backdrop-filter:blur(34px);box-shadow:0 25px 70px #0006!important;max-height:calc(100dvh - 48px);overflow:auto;animation:oscFestDrop 1.2s cubic-bezier(.16,1,.3,1) both}
html[data-osc-festival] body #login-view.osc-festival-login #form-email button{background:var(--fest-primary)!important;color:#fff!important}
html[data-osc-festival] body #login-view.osc-festival-login :is(#tab-email,#tab-code).bg-white{color:var(--fest-primary)!important}
html[data-osc-festival] body #login-view.osc-festival-login :is(#login-email,#login-password){background:#f7f3f5!important;color:#30232b!important;caret-color:#30232b!important;-webkit-text-fill-color:#30232b!important}
html[data-osc-festival] body #login-view.osc-festival-login :is(#login-email,#login-password)::placeholder{color:#66515e!important;-webkit-text-fill-color:#66515e!important;opacity:1}
html[data-osc-festival] body #login-view.osc-festival-login #login-google{background:#fff!important;color:#30232b!important;border-color:var(--fest-line)!important}
.osc-festival-scene{position:absolute!important;inset:0!important;overflow:hidden!important;pointer-events:none!important;user-select:none!important;z-index:0!important;--fest-light:#ffe5b5;--fest-haze:#e7c888}
.osc-festival-scene>svg{position:absolute;inset:0;width:100%;height:100%}
.osc-fest-beam{position:absolute;top:-6%;width:42%;height:110%;clip-path:polygon(49% 0,51% 0,100% 100%,0 100%);transform-origin:50% 0;background:linear-gradient(var(--fest-light),transparent 85%);mix-blend-mode:screen;animation:oscFestSweep 8s ease-in-out infinite alternate;opacity:.25}
.osc-fest-beam.left{left:0;--from:-32deg;--to:14deg}
.osc-fest-beam.right{right:0;--from:32deg;--to:-14deg;animation-delay:-3s}
html[data-osc-festival="summer"] .osc-fest-beam.left{left:37%;--from:-15deg;--to:22deg}
html[data-osc-festival="summer"] .osc-fest-beam.right{right:6%;--from:10deg;--to:38deg}
.osc-fest-haze{position:absolute;bottom:-5%;left:-10%;width:120%;height:35%;background:radial-gradient(ellipse,var(--fest-haze),transparent 68%);filter:blur(28px);opacity:.15;animation:oscFestHaze 9s ease-in-out infinite alternate}
.osc-fest-particle{position:absolute;left:var(--x);top:-25px;width:var(--sz);height:var(--sz);border-radius:75% 25% 70% 20%;background:var(--petal);opacity:0;animation:oscFestFall var(--dur) linear infinite;animation-delay:var(--delay)}
html[data-osc-festival="christmas"] .osc-fest-particle{border-radius:50%;box-shadow:0 0 7px #fff6}
.osc-fest-particle.spark{top:auto;bottom:-20px;border-radius:50%;box-shadow:0 0 10px #ffcf70;animation-name:oscFestRise}
.osc-fest-sway{transform-box:fill-box;transform-origin:top center;animation:oscFestSway 5s ease-in-out infinite alternate}
.osc-fest-twinkle{animation:oscFestTwinkle 3s ease-in-out infinite alternate}
.osc-fest-sun{transform-box:fill-box;transform-origin:center;animation:oscFestSun 6s ease-in-out infinite alternate}
.osc-festival-paused *,#loginScreen.osc-season-paused .osc-festival-scene *{animation-play-state:paused!important}
@keyframes oscFestSweep{from{transform:rotate(var(--from));opacity:.13}to{transform:rotate(var(--to));opacity:.34}}
@keyframes oscFestHaze{to{transform:translateX(12%) scale(1.15);opacity:.28}}
@keyframes oscFestFall{0%{transform:translate(0,-25px) rotate(0);opacity:0}15%,80%{opacity:.75}100%{transform:translate(var(--dx),calc(100vh + 60px)) rotate(380deg);opacity:0}}
@keyframes oscFestRise{0%{transform:translate(0,0);opacity:0}25%{opacity:.85}75%{opacity:.5}100%{transform:translate(var(--dx),calc(-100vh - 60px));opacity:0}}
@keyframes oscFestSway{from{transform:rotate(-1.2deg)}to{transform:rotate(1.6deg)}}
@keyframes oscFestTwinkle{from{opacity:.3}to{opacity:1}}
@keyframes oscFestSun{from{transform:scale(.98);opacity:.8}to{transform:scale(1.04);opacity:1}}
@keyframes oscFestDrop{from{transform:translateY(-100vh);opacity:0}to{transform:translateY(0);opacity:1}}
@media(prefers-reduced-motion:reduce){.osc-festival-scene *,#login-view.osc-festival-login>div.relative{animation:none!important}.osc-fest-particle{display:none!important}}
@media(max-width:600px){.osc-fest-haze{filter:blur(16px)}}
}
@layer osc-readable{
@media screen{
html[data-osc-festival] body.auth-admin .sidebar,html[data-osc-festival] #app-view .sidebar-gradient{background:linear-gradient(155deg,var(--fest-primary),var(--fest-night))!important;color:#fff!important}
html[data-osc-festival] body.auth-admin :is(.primary,.rb-primary):not(.danger):not(.success),html[data-osc-festival] #app-view :is(.gs-primary-red,.gs-save-btn):not(.gs-danger-btn){background:linear-gradient(135deg,var(--fest-primary2),var(--fest-primary))!important;color:#fff!important;border-color:transparent!important}
html[data-osc-festival] body.auth-admin .nav button[data-tab].active{background:var(--fest-primary2)!important;color:#fff!important}
html[data-osc-festival] body #loginScreen[data-osc-season] #loginBtn{background:var(--fest-primary)!important;color:#fff!important}
html[data-osc-festival] body #loginScreen[data-osc-season] #loginForm :is(.login-input-icon,#loginPasswordToggle){color:var(--fest-primary)!important;-webkit-text-fill-color:var(--fest-primary)!important}
html[data-osc-festival] body #loginScreen[data-osc-season] .login-panel{background:linear-gradient(145deg,#ffffff32,#ffffff15)!important;border-color:#ffffff55!important}
html[data-osc-festival] body #loginScreen[data-osc-season],html[data-osc-festival] body #login-view.osc-festival-login{background:radial-gradient(ellipse at 50% 45%,var(--fest-mid),var(--fest-night) 85%)!important}
html[data-osc-festival="summer"] body #loginScreen[data-osc-season],html[data-osc-festival="summer"] body #login-view.osc-festival-login{background:radial-gradient(ellipse at 82% 12%,#c79349 0%,#577f8d 26%,#244c65 49%,#102b44 80%)!important}
}
}
`;
function flower(x,y,r,c){let h="";for(let i=0;i<5;i++){const a=i*pi*2/5;h+=`<ellipse cx="${(x+Math.cos(a)*r*.7).toFixed(1)}" cy="${(y+Math.sin(a)*r*.7).toFixed(1)}" rx="${r*.68}" ry="${r*.58}" fill="${c}"/>`;}return h+`<circle cx="${x}" cy="${y}" r="${r*.3}" fill="#ffe09a"/>`;}
function art(id){let h=`<defs><radialGradient id="oscFestSun"><stop stop-color="#fff0b3" stop-opacity=".85"/><stop offset=".38" stop-color="#ffd588" stop-opacity=".45"/><stop offset="1" stop-color="#ffc15c" stop-opacity="0"/></radialGradient><linearGradient id="oscFestArch"><stop stop-color="#ffe0a0" stop-opacity="0"/><stop offset=".5" stop-color="#ffe0a0" stop-opacity=".45"/><stop offset="1" stop-color="#ffe0a0" stop-opacity="0"/></linearGradient></defs>`;
if(id==="christmas"){for(const x of [115,885]){h+=`<g><path d="M${x} 590V205" stroke="#41382a" stroke-width="13"/>`;for(let i=0;i<5;i++){const y=183+i*67,w=38+i*25;h+=`<path d="M${x} ${y}L${x-w} ${y+125}L${x+w} ${y+125}Z" fill="${i%2?"#123c2e":"#1b4935"}" stroke="#7b9e7650"/>`;}h+=`<path class="osc-fest-twinkle" d="M${x} 153l7 16 18 2-13 12 4 18-16-9-16 9 4-18-13-12 18-2z" fill="#ffe0a0"/>`;for(let i=0;i<34;i++){let y=262+i*8,xx=x+Math.sin(i*2.4)*(15+i*2.9);h+=`<circle class="osc-fest-twinkle" style="animation-delay:${-i*.17}s" cx="${xx}" cy="${y}" r="${2+i%3}" fill="${i%3?"#ffe0a0":"#df5b65"}"/>`;}h+="</g>";}h+=`<path d="M0 35Q125 110 250 35T500 35T750 35T1000 35" fill="none" stroke="#bda571" stroke-width="1.5"/>`;for(let i=0;i<42;i++){const x=i*24,y=35+Math.abs(Math.sin(x*pi/250))*37;h+=`<circle class="osc-fest-twinkle" style="animation-delay:${-i*.1}s" cx="${x}" cy="${y}" r="3.5" fill="#ffe0a0"/>`;}}
else{h+=`<g class="osc-fest-sway"><path d="M-25 12Q105 130 285 46 M45 77Q108 154 195 166 M104 91Q160 42 205 -15" fill="none" stroke="${id==="summer"?"#222c2e":"#47251b"}" stroke-width="9" stroke-linecap="round"/>`;if(id!=="summer")h+=`<path d="M1025 45Q870 135 715 25M955 86L835 172" fill="none" stroke="#47251b" stroke-width="9" stroke-linecap="round"/>`;for(let i=0;i<46;i++){const x=(i*47)%285,y=(i*31)%145-8,r=4+i%5,c=id==="tet"?(i%3?"#f3c553":"#efa8b4"):id==="summer"?["#dc4938","#e87551","#f49a60","#ad392b"][i%4]:(i%3?"#e1ac5f":"#b56834");if(id==="autumn")h+=`<ellipse cx="${x}" cy="${y}" rx="9" ry="4" fill="${c}" transform="rotate(${i*19} ${x} ${y})"/><ellipse cx="${1000-x}" cy="${y}" rx="9" ry="4" fill="${c}"/>`;else{h+=flower(x,y,r,c);if(id==="tet")h+=flower(1000-x,y,r,c);}}h+="</g>";if(id==="tet"||id==="autumn")for(const x of [125,875])h+=`<g class="osc-fest-sway"><path d="M${x} 0V142" stroke="#e9b968"/><ellipse cx="${x}" cy="170" rx="27" ry="34" fill="${id==="tet"?"#e83d36":"#d99040"}" stroke="#ffd18b" stroke-width="2"/><path d="M${x-9} 140V200M${x+9} 140V200M${x} 204V225" stroke="#ffd28b" opacity=".8"/></g>`;}
if(id==="summer")h+=`<g class="osc-fest-sun"><circle cx="800" cy="105" r="165" fill="url(#oscFestSun)"/><circle cx="800" cy="105" r="48" fill="#ffe5a3"/></g><path d="M0 475Q180 425 500 490T1000 460V650H0Z" fill="#203f50" opacity=".48"/><path d="M0 530Q180 490 500 545T1000 500V650H0Z" fill="#183c50" opacity=".65"/>`;
if(id==="autumn")h+=`<circle cx="780" cy="125" r="100" fill="url(#oscFestSun)"/><circle cx="780" cy="125" r="43" fill="#ffdc9c" opacity=".65"/>`;
if(id==="tet")for(const [x,y] of [[240,215],[755,235]])for(let i=0;i<12;i++){const a=i*pi/6;h+=`<path class="osc-fest-twinkle" style="animation-delay:${-i*.13}s" d="M${x+Math.cos(a)*12} ${y+Math.sin(a)*12}L${x+Math.cos(a)*42} ${y+Math.sin(a)*42}" stroke="#ffdf8b" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>`;}
return h+`<g fill="none" stroke="url(#oscFestArch)"><path d="M115 545V315A385 290 0 0 1 885 315V545" stroke-width="1.3"/><ellipse cx="500" cy="595" rx="440" ry="54"/><ellipse cx="500" cy="595" rx="400" ry="40" opacity=".5"/></g>`;}
function renderScene(scene,id){if(!themes[id])return;scene.classList.add("osc-festival-scene");scene.setAttribute("aria-hidden","true");const svg=doc.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 1000 650");svg.setAttribute("preserveAspectRatio","xMidYMid slice");svg.innerHTML=art(id);scene.replaceChildren(svg);for(const side of ["left","right"]){const b=doc.createElement("div");b.className="osc-fest-beam "+side;scene.append(b);}const haze=doc.createElement("div");haze.className="osc-fest-haze";scene.append(haze);const colors={christmas:["#fff","#fff","#e9d3a5"],tet:["#ffce67","#ffb7c9","#f6db90"],summer:["#e87551","#ffe6a3"],autumn:["#dba35a","#b86c32","#edc882"]}[id];for(let i=0,n=win.matchMedia("(max-width:600px)").matches?20:36;i<n;i++){const el=doc.createElement("span"),spark=id==="summer"&&i%3!==0;el.className="osc-fest-particle"+(spark?" spark":"");for(const [k,v] of Object.entries({"--x":((i*73+17)%100)+"%","--sz":((spark||id==="christmas")?2+i%4:5+i%7)+"px","--dur":(8+i%9)+"s","--delay":(-i*.73)+"s","--dx":(i%2?80:-75)+"px","--petal":spark?"#ffe6a3":id==="summer"?"#e87551":colors[i%colors.length]}))el.style.setProperty(k,v);scene.append(el);}}
function apply(){const id=seasonAt();if(root.dataset.oscFestival!==id)root.dataset.oscFestival=id;return id;}
win.OSCFestival=Object.freeze({seasonAt,tetDay,jd,renderScene,art});
apply();const style=doc.createElement("style");style.id="osc-festival-theme";style.textContent=css;doc.head.append(style);
function boot(){const manager=doc.getElementById("loginScreen"),grade=doc.getElementById("login-view");root.dataset.oscSurface=manager?"manager":grade?"grading":"public";if(!grade||win.parent!==win){doc.addEventListener("visibilitychange",()=>{if(!doc.hidden)apply()});win.setInterval(()=>{if(!doc.hidden)apply()},60000);return;}grade.classList.add("osc-festival-login");const scene=doc.createElement("div");scene.className="osc-festival-scene";grade.prepend(scene);let current="";function sync(){const id=apply(),shown=!doc.hidden&&!grade.hidden&&!grade.classList.contains("hidden")&&grade.style.display!=="none";if(shown&&id!==current){renderScene(scene,id);current=id;}const pause=!shown;if(scene.classList.contains("osc-festival-paused")!==pause)scene.classList.toggle("osc-festival-paused",pause);}new win.MutationObserver(sync).observe(grade,{attributes:true,attributeFilter:["style","class","hidden"]});doc.addEventListener("visibilitychange",sync);win.addEventListener("pageshow",sync);win.setInterval(()=>{if(!doc.hidden)sync()},60000);sync();}
if(doc.readyState==="loading")doc.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})(document,window);

/* OSC Portal Seasonal Finish - public-facing design, screen only. */
(function(){
"use strict";if(!window.OSCFestival||document.getElementById("osc-portal-festival-finish"))return;
const style=document.createElement("style");style.id="osc-portal-festival-finish";
style.textContent=`
@media screen{
html[data-osc-festival="christmas"]{--portal-season-name:"GIÁNG SINH";--portal-pattern:radial-gradient(circle at 18% 25%,#fff9 0 1.3px,transparent 2px),radial-gradient(circle at 68% 72%,#ffe1ac88 0 1.5px,transparent 2.5px);--portal-pattern-size:67px 49px,107px 73px}
html[data-osc-festival="tet"]{--portal-season-name:"TẾT";--portal-pattern:radial-gradient(ellipse at 15% 25%,#ffd57988 0 2px,transparent 3px),radial-gradient(ellipse at 73% 68%,#ffb1b37a 0 1.5px,transparent 3px);--portal-pattern-size:83px 63px,119px 83px}
html[data-osc-festival="summer"]{--portal-season-name:"MÙA HÈ";--portal-pattern:radial-gradient(circle at 20% 20%,#ffe5ad8c 0 1.3px,transparent 3px),radial-gradient(ellipse at 72% 65%,#ff986d99 0 1.5px,transparent 3px);--portal-pattern-size:79px 67px,127px 89px}
html[data-osc-festival="autumn"]{--portal-season-name:"MÙA THU";--portal-pattern:radial-gradient(ellipse at 16% 25%,#ffd38b8c 0 1.5px,transparent 3px),radial-gradient(ellipse at 74% 72%,#ecc17599 0 2px,transparent 3px);--portal-pattern-size:89px 63px,113px 89px}
html[data-osc-festival][data-osc-surface="public"]{--v41-bg:var(--osc-ui-bg)!important;--v41-panel:var(--fest-surface)!important;--v41-text:var(--fest-ink)!important;--v41-muted:var(--osc-ui-muted)!important;--v41-line:var(--fest-border)!important;--v41-burgundy:var(--fest-primary)!important;--v41-rose:var(--fest-accent)!important;--brand:var(--fest-primary)!important;--paper:var(--fest-surface)!important;--bg:var(--osc-ui-bg)!important;--ink:var(--fest-ink)!important;--line:var(--fest-border)!important;background:var(--osc-ui-bg)!important}
}
@layer osc-readable{
@media screen{
html[data-osc-festival][data-osc-surface="public"] body{background:linear-gradient(155deg,var(--fest-panel),var(--osc-ui-bg) 38%,var(--osc-ui-bg) 78%,var(--fest-panel))!important;color:var(--fest-ink)!important}
html[data-osc-festival][data-osc-surface="public"] body :is(.v41-public-topbar,.rn-public-header,.osc-sf-public-head,body>header,body>main>header){background-image:var(--portal-pattern),linear-gradient(120deg,var(--fest-primary),var(--fest-night))!important;background-size:var(--portal-pattern-size),100% 100%!important;background-color:var(--fest-primary)!important;color:#fff!important;border-color:var(--fest-primary)!important;box-shadow:inset 0 -3px var(--fest-gold),0 6px 20px #00000012!important}
html[data-osc-festival][data-osc-surface="public"] body :is(.v41-public-topbar,.rn-public-header,.osc-sf-public-head,body>header,body>main>header) :is(h1,h2,.v41-public-brand b,.v41-public-brand small,.brand b,.brand small,.header-title,.header-subtitle){color:#fff!important}
html[data-osc-festival][data-osc-surface="public"] body .v41-public-brand{background:transparent!important;color:#fff!important;border:0!important}
html[data-osc-festival][data-osc-surface="public"] body .v41-public-brand small::after{content:"  ·  " var(--portal-season-name);color:#fff!important;letter-spacing:.08em;white-space:normal}
html[data-osc-festival][data-osc-surface="public"] body .v41-public-topbar::after{background:linear-gradient(90deg,var(--fest-primary2),var(--fest-gold),var(--fest-accent),var(--fest-gold))!important}
html[data-osc-festival][data-osc-surface="public"] body .v41-public-status{background:#ffffffed!important;color:#174737!important;border-color:#ffffff75!important}
html[data-osc-festival][data-osc-surface="public"] body .v41-public-status span{color:#174737!important}
html[data-osc-festival][data-osc-surface="public"] body :is(.v41-privacy-strip,.semester-pill,.rb-week-panel-header,.rb-week-day-header){background:var(--fest-panel)!important;border-color:var(--fest-border)!important;color:var(--fest-link)!important}
html[data-osc-festival][data-osc-surface="public"] body .v41-privacy-strip b{color:var(--fest-link)!important}
html[data-osc-festival][data-osc-surface="public"] body :is(.card,.stat,.custom,.finance-stat,.lookup,.invalid,.verify-card,.result-card,.payment-hero,.more,.osv2-access,.rb-week-panel,.rb-day-content){background:var(--fest-surface)!important;border-color:var(--fest-border)!important}
html[data-osc-festival][data-osc-surface="public"] body :is(.summary .stat,.finance-stat){border-top:3px solid var(--fest-primary)!important}
html[data-osc-festival][data-osc-surface="public"] body :is(.lookup h1,.head h1,.invalid h1,.section-title,.event-section-public h2,main>h1,.verify-card h1){color:var(--fest-link)!important}
html[data-osc-festival][data-osc-surface="public"] body .head::before,html[data-osc-festival][data-osc-surface="public"] body .lookup::before,html[data-osc-festival][data-osc-surface="public"] body .invalid::before{background:linear-gradient(90deg,var(--fest-primary),var(--fest-gold),var(--fest-accent))!important}
html[data-osc-festival][data-osc-surface="public"] body :is(.btn,.primary,.rb-primary,.osc-sf-primary,.osv2-primary,.rn-primary,.cp-primary,#entry-submit,#lookupBtn,#verifyButton,#loadOwn,button[type="submit"]):not(.danger):not(.secondary):not(.ghost):not(.back):not(.success):not([data-status]){background:linear-gradient(135deg,var(--fest-primary2),var(--fest-primary))!important;color:#fff!important;border-color:var(--fest-primary)!important}
html[data-osc-festival][data-osc-surface="public"] body :is(.back,.secondary,.ghost,.osv2-secondary,.osv2-quiet):not(.danger):not(.success):not([data-status]){background:var(--fest-surface)!important;border-color:var(--fest-border)!important;color:var(--fest-link)!important}
html[data-osc-festival][data-osc-surface="public"] body :is(input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]),textarea,select){border-color:var(--fest-border)!important;accent-color:var(--fest-primary)}
html[data-osc-festival][data-osc-surface="public"] body :is(input,textarea,select):focus-visible{outline:2px solid var(--fest-link)!important;outline-offset:2px!important}
html[data-osc-festival][data-osc-surface="public"] body :is(.finance-table-public th,.rb-week-panel-header,.rb-week-day-header){background:var(--fest-panel)!important;color:var(--fest-link)!important}
html[data-osc-festival][data-osc-surface="public"] body:has(#entry-submit) header,html[data-osc-festival][data-osc-surface="public"] body:has(#qr-frame) header{background:var(--fest-surface)!important;color:var(--fest-link)!important;border-color:var(--fest-border)!important;box-shadow:inset 0 -3px var(--fest-primary)!important}
html[data-osc-festival][data-osc-surface="public"] body:has(#entry-submit) header strong,html[data-osc-festival][data-osc-surface="public"] body:has(#qr-frame) header :is(strong,h1){color:var(--fest-link)!important}
html[data-osc-festival][data-osc-surface="public"] body :is(#qr-frame,#qr){background:#fff!important}
html[data-osc-festival][data-osc-surface="public"] body:has(>main>form#lookup) main{background:var(--fest-surface)!important;border-color:var(--fest-border)!important;box-shadow:0 14px 45px #00000015!important}
html[data-osc-festival][data-osc-surface="public"] body:has(>main>form#lookup) main>.logo{background:linear-gradient(135deg,var(--fest-primary2),var(--fest-primary))!important;color:#fff!important}
html[data-osc-festival][data-osc-surface="public"] body.osc-backup-portal :is(#login,#work,dialog){background:var(--fest-surface)!important;border-color:var(--fest-border)!important}
html[data-osc-festival][data-osc-surface="public"] body.osc-backup-portal #save{background:var(--fest-primary)!important;color:#fff!important}
@media(max-width:680px){html[data-osc-festival][data-osc-surface="public"] body .v41-public-brand small::after{letter-spacing:0}}
}
}
`;
document.head.append(style);
})();
