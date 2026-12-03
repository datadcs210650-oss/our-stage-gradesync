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