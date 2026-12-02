(function(){
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let cfg={token:"",repo:"",branch:"main"}, S=null, tab="products";
const TABS=[["products","Ապրանքներ"],["discounts","Զեղչեր"],["payment","Վճարում"],["delivery","Առաքում"],["settings","Կարգավորումներ"]];

let enc=null;
fetch("admin-config.json?t="+Date.now()).then(r=>r.ok?r.json():null).catch(()=>null).then(j=>{
  enc=j&&j.salt?j:null;
  $(enc?"#login":"#setup").style.display="block";
});
$("#toSetup").onclick=e=>{e.preventDefault();$("#login").style.display="none";$("#setup").style.display="block"};
const u8=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
const toB=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
async function key(pw,salt){
  const m=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:600000,hash:"SHA-256"},m,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function encrypt(pw,obj){
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const k=await key(pw,salt);
  const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},k,new TextEncoder().encode(JSON.stringify(obj)));
  return {salt:toB(salt),iv:toB(iv),data:toB(ct)};
}
async function decrypt(pw,e){
  const k=await key(pw,u8(e.salt));
  const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:u8(e.iv)},k,u8(e.data));
  return JSON.parse(new TextDecoder().decode(pt));
}
function enter(){
  $("#login").style.display="none";$("#setup").style.display="none";$("#app").style.display="block";
  $("#who").textContent=cfg.repo+" ("+cfg.branch+")";
  render();
}
// try guess repo from github pages url
if(!$("#repo").value&&location.hostname.endsWith(".github.io")){
  const owner=location.hostname.split(".")[0], rp=location.pathname.split("/")[1];
  $("#repo").value=owner+"/"+((rp&&!rp.includes("."))?rp:owner+".github.io");
}

const api=(path,opt={})=>fetch(`https://api.github.com/repos/${cfg.repo}/contents/${path}`+(opt.method==="PUT"?"":`?ref=${encodeURIComponent(cfg.branch)}&t=${Date.now()}`),
  Object.assign({headers:{Authorization:"Bearer "+cfg.token,Accept:"application/vnd.github+json","Content-Type":"application/json"}},opt));
const b64=str=>btoa(unescape(encodeURIComponent(str)));
const msg=(el,t,ok)=>{el.innerHTML=t?`<div class="msg ${ok?"ok":"err"}">${esc(t)}</div>`:""};

async function loadData(){
  const r=await api("data.json");
  if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(r.status+" "+(j.message||"սխալ"))}
  const j=await r.json();
  const txt=decodeURIComponent(escape(atob(j.content.replace(/\n/g,""))));
  return JSON.parse(txt);
}
const shas={};
async function putFile(path,contentB64,message){
  let sha=shas[path];
  if(!sha){
    const g=await api(path,{cache:"no-store"});
    if(g.ok)sha=(await g.json()).sha;
  }
  for(let attempt=0;attempt<3;attempt++){
    const body={message,content:contentB64,branch:cfg.branch};
    if(sha)body.sha=sha;
    const r=await api(path,{method:"PUT",body:JSON.stringify(body)});
    if(r.ok){const j=await r.json();shas[path]=j.content&&j.content.sha;return j}
    const j=await r.json().catch(()=>({}));
    const m=/is at ([0-9a-f]{40})/.exec(j.message||"");
    if(r.status===409&&m){sha=m[1];continue}
    throw new Error(r.status+" "+(j.message||"սխալ"));
  }
  throw new Error("409 կոնֆլիկտ, փորձեք նորից");
}

$("#loginBtn").onclick=async()=>{
  msg($("#loginMsg"),"Ստուգում եմ...",true);
  try{
    try{cfg=await decrypt($("#pw").value,enc)}catch(e){throw new Error("Գաղտնաբառը սխալ է")}
    S=await loadData();
    enter();
  }catch(e){msg($("#loginMsg"),e.message)}
};
$("#pw").addEventListener("keydown",e=>{if(e.key==="Enter")$("#loginBtn").click()});
$("#setupBtn").onclick=async()=>{
  const pw=$("#pw1").value;
  if(pw.length<10){msg($("#setupMsg"),"Գաղտնաբառը առնվազն 10 նիշ պետք է լինի");return}
  cfg={token:$("#token").value.trim(),repo:$("#repo").value.trim(),branch:$("#branch").value.trim()||"main"};
  msg($("#setupMsg"),"Ստուգում և պահպանում եմ...",true);
  try{
    S=await loadData();
    const e=await encrypt(pw,cfg);
    await putFile("admin-config.json",b64(JSON.stringify(e)+"\n"),"Update admin config");
    enter();
  }catch(e){msg($("#setupMsg"),"Չհաջողվեց՝ "+e.message+". Ստուգեք token-ը, repo-ն և branch-ը։")}
};
$("#logout").onclick=()=>location.reload();

function render(){
  $("#tabs").innerHTML=TABS.map(([k,n])=>`<button data-t="${k}" class="${k===tab?"on":""}">${n}</button>`).join("");
  const V={products:vProducts,discounts:vDiscounts,payment:vPayment,delivery:vDelivery,settings:vSettings}[tab];
  $("#view").innerHTML=V();
}
$("#tabs").onclick=e=>{const b=e.target.closest("[data-t]");if(b){tab=b.dataset.t;render()}};

const inp=(path,val,type="text",ph="")=>`<input data-p="${path}" data-type="${type}" type="${type==="num"?"number":"text"}" value="${esc(val)}" placeholder="${esc(ph)}">`;
const chk=(path,val,label)=>`<label style="font-weight:400"><input type="checkbox" data-p="${path}" data-type="bool" ${val?"checked":""}> ${label}</label>`;

function vProducts(){
  return `<button class="btn" data-act="add" data-arr="products">+ Նոր ապրանք</button><div style="height:12px"></div>`+
  S.products.map((p,i)=>`<div class="item">
    <div class="row"><img class="thumb" src="${esc(p.image||"logo.jpg")}"><div class="grow">
      <label>Նկար (վերբեռնել)</label><input type="file" accept="image/*" data-up="${i}"></div></div>
    <label>Անուն</label>${inp(`products.${i}.name`,p.name)}
    <label>Նկարագրություն</label>${inp(`products.${i}.description`,p.description)}
    <div class="two"><div><label>Գին</label>${inp(`products.${i}.price`,p.price,"num")}</div>
    <div><label>Զեղչ այս ապրանքի վրա (%)</label>${inp(`products.${i}.discountPercent`,p.discountPercent||0,"num")}</div></div>
    <label>Կատեգորիա</label>${inp(`products.${i}.category`,p.category)}
    ${chk(`products.${i}.inStock`,p.inStock,"Առկա է")}
    <div><button class="btn danger" data-act="del" data-arr="products" data-i="${i}">Ջնջել</button></div>
  </div>`).join("");
}
function vDiscounts(){
  return `<p class="muted">Պրոմոկոդեր՝ հաճախորդը մուտքագրում է զամբյուղում։ Ապրանքի անհատական զեղչը դրվում է «Ապրանքներ» բաժնում։</p>
  <button class="btn" data-act="add" data-arr="discounts">+ Նոր պրոմոկոդ</button><div style="height:12px"></div>`+
  S.discounts.map((d,i)=>`<div class="item"><div class="two">
    <div><label>Կոդ</label>${inp(`discounts.${i}.code`,d.code)}</div>
    <div><label>Զեղչ (%)</label>${inp(`discounts.${i}.percent`,d.percent,"num")}</div></div>
    ${chk(`discounts.${i}.active`,d.active,"Ակտիվ է")}
    <button class="btn danger" data-act="del" data-arr="discounts" data-i="${i}">Ջնջել</button></div>`).join("");
}
function vPayment(){
  return `<button class="btn" data-act="add" data-arr="paymentMethods">+ Վճարման տարբերակ</button><div style="height:12px"></div>`+
  S.paymentMethods.map((p,i)=>`<div class="item">
    <label>Անվանում</label>${inp(`paymentMethods.${i}.name`,p.name)}
    <label>Նշում հաճախորդի համար</label>${inp(`paymentMethods.${i}.note`,p.note)}
    ${chk(`paymentMethods.${i}.enabled`,p.enabled,"Միացված է")}
    <button class="btn danger" data-act="del" data-arr="paymentMethods" data-i="${i}">Ջնջել</button></div>`).join("");
}
function vDelivery(){
  return `<button class="btn" data-act="add" data-arr="deliveryOptions">+ Առաքման տարբերակ</button><div style="height:12px"></div>`+
  S.deliveryOptions.map((p,i)=>`<div class="item">
    <div class="two"><div><label>Անվանում</label>${inp(`deliveryOptions.${i}.name`,p.name)}</div>
    <div><label>Գին (0 = անվճար)</label>${inp(`deliveryOptions.${i}.price`,p.price,"num")}</div></div>
    <label>Նշում (օր.՝ ժամկետ)</label>${inp(`deliveryOptions.${i}.note`,p.note)}
    ${chk(`deliveryOptions.${i}.enabled`,p.enabled,"Միացված է")}
    <button class="btn danger" data-act="del" data-arr="deliveryOptions" data-i="${i}">Ջնջել</button></div>`).join("");
}
function vSettings(){
  const s=S.settings;
  return `<div class="item">
    <label>Խանութի անուն</label>${inp("settings.shopName",s.shopName)}
    <label>Նկարագրություն</label>${inp("settings.tagline",s.tagline)}
    <label>Instagram հղում</label>${inp("settings.instagram",s.instagram)}
    <label>Instagram DM հղում (պատվերների համար)</label>${inp("settings.instagramDm",s.instagramDm)}
    <label>Email՝ պատվերներն ստանալու համար</label>${inp("settings.orderEmail",s.orderEmail||"","text","you@gmail.com")}
    <label>Հեռախոս</label>${inp("settings.phone",s.phone)}
    <label>Արժույթ</label>${inp("settings.currency",s.currency)}</div>`;
}

const NEW={
  products:()=>({id:"p"+Date.now(),name:"Նոր ապրանք",description:"",price:0,discountPercent:0,category:"",image:"",inStock:true}),
  discounts:()=>({code:"CODE"+Math.floor(Math.random()*900+100),percent:10,active:true}),
  paymentMethods:()=>({id:"m"+Date.now(),name:"Նոր տարբերակ",note:"",enabled:true}),
  deliveryOptions:()=>({id:"d"+Date.now(),name:"Նոր առաքում",price:0,note:"",enabled:true})
};
$("#view").addEventListener("input",e=>{
  const t=e.target,p=t.dataset.p;if(!p)return;
  const k=p.split(".");let o=S;
  for(let i=0;i<k.length-1;i++)o=o[k[i]];
  const last=k[k.length-1];
  o[last]=t.dataset.type==="bool"?t.checked:t.dataset.type==="num"?(parseFloat(t.value)||0):t.value;
});
$("#view").addEventListener("click",e=>{
  const b=e.target.closest("[data-act]");if(!b)return;
  const arr=b.dataset.arr;
  if(b.dataset.act==="add")S[arr].unshift(NEW[arr]());
  if(b.dataset.act==="del"&&confirm("Ջնջե՞լ"))S[arr].splice(+b.dataset.i,1);
  render();
});
$("#view").addEventListener("change",async e=>{
  const f=e.target.dataset.up;if(f===undefined||!e.target.files[0])return;
  const i=+f;msg($("#saveMsg"),"Նկարը վերբեռնվում է...",true);
  try{
    const blob=await shrink(e.target.files[0],1200);
    const path="images/"+Date.now()+".jpg";
    await putFile(path,blob,"Add image "+path);
    S.products[i].image=path;
    msg($("#saveMsg"),"Նկարը վերբեռնվեց։ Սեղմեք «Պահպանել»։",true);
    render();
  }catch(err){msg($("#saveMsg"),"Նկարի սխալ՝ "+err.message)}
});
function shrink(file,max){
  return new Promise((res,rej)=>{
    const img=new Image(),u=URL.createObjectURL(file);
    img.onload=()=>{
      const s=Math.min(1,max/Math.max(img.width,img.height));
      const c=document.createElement("canvas");c.width=img.width*s;c.height=img.height*s;
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      res(c.toDataURL("image/jpeg",.85).split(",")[1]);URL.revokeObjectURL(u);
    };
    img.onerror=()=>rej(new Error("Նկարը չի կարդացվում"));img.src=u;
  });
}
$("#saveBtn").onclick=async()=>{
  const b=$("#saveBtn");b.disabled=true;msg($("#saveMsg"),"Պահպանում եմ...",true);
  try{
    await putFile("data.json",b64(JSON.stringify(S,null,2)+"\n"),"Update data.json from admin");
    msg($("#saveMsg"),"Պահպանվեց ✔ Կայքում կերևա 1–2 րոպեից (GitHub Pages-ը թարմացվում է)։",true);
  }catch(e){msg($("#saveMsg"),"Չհաջողվեց՝ "+e.message)}
  b.disabled=false;
};
})();
