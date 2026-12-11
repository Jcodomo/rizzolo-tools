const $=id=>document.getElementById(id),esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function needKey(){const c=AICore.load();return AICore.pickProvider({},c)?"":'No AI connection yet. <a href="../connections/">Set one up</a>.'}
function dropzone(el,input,onFiles){el.addEventListener("click",()=>input.click());el.tabIndex=0;el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();input.click()}});
["dragenter","dragover"].forEach(t=>el.addEventListener(t,e=>{e.preventDefault();el.classList.add("over")}));["dragleave","drop"].forEach(t=>el.addEventListener(t,e=>{e.preventDefault();el.classList.remove("over")}));
el.addEventListener("drop",e=>onFiles([...e.dataTransfer.files]));input.addEventListener("change",()=>{onFiles([...input.files]);input.value=""})}
const GL="rz.guidelines";
