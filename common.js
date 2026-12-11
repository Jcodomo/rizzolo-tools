const $=id=>document.getElementById(id),esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function needKey(){const c=AICore.load();return AICore.pickProvider({},c)?"":'No AI connection yet. <a href="../connections/">Set one up</a>.'}
function dropzone(el,input,onFiles){el.addEventListener("click",()=>input.click());el.tabIndex=0;el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();input.click()}});
["dragenter","dragover"].forEach(t=>el.addEventListener(t,e=>{e.preventDefault();el.classList.add("over")}));["dragleave","drop"].forEach(t=>el.addEventListener(t,e=>{e.preventDefault();el.classList.remove("over")}));
el.addEventListener("drop",e=>onFiles([...e.dataTransfer.files]));input.addEventListener("change",()=>{onFiles([...input.files]);input.value=""})}
const GL="rz.guidelines";

/* CSV/TSV parser (quotes, commas or tabs) and tolerant header lookup, shared by Stip Score and Pipeline Review */
function parseCSV(t){t=String(t||"").replace(/^\uFEFF/,"");const first=t.split(/\r?\n/)[0]||"",d=(first.match(/\t/g)||[]).length>=(first.match(/,/g)||[]).length&&first.includes("\t")?"\t":",";
const rows=[];let r=[],c="",q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}else if(ch==='"')q=true;else if(ch===d){r.push(c);c=""}else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&t[i+1]==="\n")i++;r.push(c);c="";if(r.some(x=>x.trim()))rows.push(r);r=[]}else c+=ch}
r.push(c);if(r.some(x=>x.trim()))rows.push(r);if(!rows.length)return[];const h=rows[0].map(x=>x.trim().toLowerCase());return rows.slice(1).map(v=>{const o={};h.forEach((k,i)=>o[k]=(v[i]||"").trim());return o})}
function pick(o,names){for(const n of names){if(o[n]!=null&&o[n]!=="")return o[n]}return""}
function toDate(s){s=String(s||"").trim();if(!s)return null;let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return new Date(+m[1],m[2]-1,+m[3]);m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);if(m)return new Date(m[3].length==2?2000+ +m[3]:+m[3],m[1]-1,+m[2]);const d=new Date(s);return isNaN(d)?null:new Date(d.getFullYear(),d.getMonth(),d.getDate())}
function csvOut(rows,cols){const q=v=>{v=String(v==null?"":v);return/[",\n\t]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};return[cols.join(","),...rows.map(r=>cols.map(c=>q(r[c])).join(","))].join("\r\n")}
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:type||"text/csv"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
