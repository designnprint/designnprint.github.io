(function(){
const $=s=>document.querySelector(s);
let D=null, cart={}, cat="Բոլորը", promo=null;
try{cart=JSON.parse(localStorage.getItem("dp_cart")||"{}")}catch(e){}
const money=n=>Math.round(n).toLocaleString("hy-AM").replace(/,/g," ")+" "+(D?D.settings.currency:"֏");
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const unit=p=>p.price*(1-(p.discountPercent||0)/100);
const save=()=>{try{localStorage.setItem("dp_cart",JSON.stringify(cart))}catch(e){}};

fetch("data.json?"+Date.now()).then(r=>r.json()).then(d=>{D=d;init()}).catch(()=>{$("#grid").innerHTML="<p>data.json չի բեռնվել</p>"});

function init(){
  const s=D.settings;
  document.title=s.shopName+" — Տպագրություն";
  $("#shopName").firstChild.textContent=s.shopName;
  $("#tagline").textContent=s.tagline||"";
  $("#heroTitle").textContent=s.shopName;
  $("#heroTag").textContent=s.tagline||"";
  $("#igLink").href=s.instagram;
  $("#igFoot").href=s.instagram;
  if(s.phone)$("#phoneFoot").innerHTML='<a href="tel:'+esc(s.phone)+'">'+esc(s.phone)+'</a>';
  const dl=D.deliveryOptions.filter(x=>x.enabled), pm=D.paymentMethods.filter(x=>x.enabled);
  $("#delivery").innerHTML=dl.map(x=>`<option value="${esc(x.id)}">${esc(x.name)} — ${x.price?money(x.price):"անվճար"}</option>`).join("");
  $("#payment").innerHTML=pm.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("");
  if((s.orderEmail||"").trim())$("#orderHint").textContent="Պատվերը կուղարկվի անմիջապես մեզ։ Մենք կկապվենք ձեզ հետ։";
  renderCats();renderGrid();renderCart();
}
function renderCats(){
  const cats=["Բոլորը",...new Set(D.products.map(p=>p.category).filter(Boolean))];
  $("#cats").innerHTML=cats.length>2?cats.map(c=>`<button class="${c===cat?"on":""}" data-c="${esc(c)}">${esc(c)}</button>`).join(""):"";
}
$("#cats").onclick=e=>{const b=e.target.closest("button");if(!b)return;cat=b.dataset.c;renderCats();renderGrid()};
function renderGrid(){
  const list=D.products.filter(p=>cat==="Բոլորը"||p.category===cat);
  $("#empty").style.display=list.length?"none":"block";
  $("#grid").innerHTML=list.map(p=>{
    const u=unit(p),disc=p.discountPercent>0;
    return `<div class="card ${p.inStock?"":"out"}">
      <div class="ph">${p.image?`<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">`:"🖨️"}</div>
      <div class="b">${disc?`<span class="badge">-${p.discountPercent}%</span>`:""}
      <h3>${esc(p.name)}</h3><p>${esc(p.description)}</p>
      <div class="price">${disc?`<s>${money(p.price)}</s>`:""}${money(u)}</div>
      <button class="btn" data-add="${esc(p.id)}" ${p.inStock?"":"disabled"}>${p.inStock?"Ավելացնել":"Չկա"}</button></div></div>`}).join("");
}
$("#grid").onclick=e=>{const b=e.target.closest("[data-add]");if(!b)return;cart[b.dataset.add]=(cart[b.dataset.add]||0)+1;save();renderCart();open()};
function lines(){return Object.entries(cart).map(([id,q])=>({p:D.products.find(x=>x.id===id),q})).filter(x=>x.p)}
function calc(){
  const L=lines();
  const sub=L.reduce((a,x)=>a+unit(x.p)*x.q,0);
  const pd=promo?sub*promo.percent/100:0;
  const dopt=D.deliveryOptions.find(x=>x.id===$("#delivery").value);
  const dp=L.length&&dopt?dopt.price:0;
  return{L,sub,pd,dp,total:sub-pd+dp,dopt};
}
function renderCart(){
  const c=calc();
  $("#cartCount").textContent=c.L.reduce((a,x)=>a+x.q,0);
  $("#cartItems").innerHTML=c.L.length?c.L.map(x=>`<div class="row"><div class="grow"><b>${esc(x.p.name)}</b><div class="muted">${money(unit(x.p))}</div></div>
    <div class="qty row"><button data-m="${esc(x.p.id)}">−</button><span>${x.q}</span><button data-a="${esc(x.p.id)}">+</button></div></div>`).join(""):'<p class="muted">Զամբյուղը դատարկ է</p>';
  $("#checkout").style.display=c.L.length?"block":"none";
  $("#total").textContent=money(c.total);
  $("#sum").innerHTML=`Ապրանքներ՝ ${money(c.sub)}${c.pd?` · Պրոմոկոդ՝ −${money(c.pd)}`:""} · Առաքում՝ ${c.dp?money(c.dp):"անվճար"}`;
  $("#deliveryNote").textContent=(c.dopt&&c.dopt.note)||"";
  const pm=D.paymentMethods.find(x=>x.id===$("#payment").value);
  $("#paymentNote").textContent=(pm&&pm.note)||"";
}
$("#cartItems").onclick=e=>{
  const m=e.target.dataset.m,a=e.target.dataset.a;
  if(a)cart[a]++;
  if(m){cart[m]--;if(cart[m]<=0)delete cart[m]}
  save();renderCart();
};
$("#delivery").onchange=renderCart;$("#payment").onchange=renderCart;
$("#applyPromo").onclick=()=>{
  const code=$("#promo").value.trim().toUpperCase();
  const d=D.discounts.find(x=>x.active&&String(x.code).toUpperCase()===code);
  promo=d||null;
  $("#promoMsg").textContent=d?`Կիրառվեց՝ −${d.percent}%`:(code?"Պրոմոկոդը սխալ է":"");
  renderCart();
};
function open(){$("#drawer").classList.add("open");$("#shade").classList.add("open")}
function close(){$("#drawer").classList.remove("open");$("#shade").classList.remove("open")}
$("#cartBtn").onclick=open;$("#closeCart").onclick=close;$("#shade").onclick=close;
let user=null;try{user=JSON.parse(localStorage.getItem("dp_user")||"null")}catch(e){}
function showUser(){
  $("#userBtn").textContent=user?"👤 "+user.name:"👤 Գրանցվել";
  $("#uLogout").style.display=user?"block":"none";
  if(user){$("#cName").value=user.name;$("#cPhone").value=user.phone;$("#cAddr").value=user.address||""}
}
function openU(){$("#uName").value=user?user.name:"";$("#uPhone").value=user?user.phone:"";$("#uAddr").value=user?(user.address||""):"";$("#uMsg").textContent="";$("#modal").classList.add("open")}
$("#userBtn").onclick=openU;
$("#uClose").onclick=()=>$("#modal").classList.remove("open");
$("#uSave").onclick=()=>{
  const n=$("#uName").value.trim(),p=$("#uPhone").value.trim();
  const a=$("#uAddr").value.trim();
  if(n.length<2||p.replace(/\D/g,"").length<8||a.length<5){$("#uMsg").textContent="Լրացրեք անունը, ճիշտ հեռախոսահամարը և հասցեն";return}
  user={name:n,phone:p,address:a};
  try{localStorage.setItem("dp_user",JSON.stringify(user))}catch(e){}
  showUser();$("#modal").classList.remove("open");
};
$("#uLogout").onclick=()=>{user=null;try{localStorage.removeItem("dp_user")}catch(e){}$("#cName").value="";$("#cPhone").value="";$("#cAddr").value="";showUser();$("#modal").classList.remove("open")};
showUser();
$("#sendOrder").onclick=()=>{
  if(!user){openU();return}
  const c=calc();
  const name=$("#cName").value.trim(),phone=$("#cPhone").value.trim();
  if(!name||!phone){alert("Լրացրեք անունը և հեռախոսը");return}
  const pm=D.paymentMethods.find(x=>x.id===$("#payment").value);
  const t=["Նոր պատվեր — "+D.settings.shopName,"",
    ...c.L.map(x=>`• ${x.p.name} × ${x.q} = ${money(unit(x.p)*x.q)}`),"",
    c.pd?`Պրոմոկոդ ${promo.code}: −${money(c.pd)}`:"",
    `Առաքում՝ ${c.dopt?c.dopt.name:""} (${c.dp?money(c.dp):"անվճար"})`,
    `Վճարում՝ ${pm?pm.name:""}`,
    `Ընդամենը՝ ${money(c.total)}`,"",
    `Անուն՝ ${name}`,`Հեռ.՝ ${phone}`,`Հասցե՝ ${$("#cAddr").value}`,
    $("#cNote").value?`Մեկնաբ.՝ ${$("#cNote").value}`:""].filter(x=>x!==null).join("\n");
  const viaIg=()=>(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).catch(()=>{prompt("Պատճենեք պատվերը",t)}).finally(()=>{
    window.open(D.settings.instagramDm||D.settings.instagram,"_blank");
  });
  const em=(D.settings.orderEmail||"").trim();
  if(!em){viaIg();return}
  const btn=$("#sendOrder");btn.disabled=true;btn.textContent="Ուղարկում եմ...";
  fetch("https://formsubmit.co/ajax/"+encodeURIComponent(em),{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},
    body:JSON.stringify({_subject:"Նոր պատվեր — "+name,name:name,phone:phone,message:t,_template:"box"})})
  .then(r=>r.json()).then(j=>{
    if(j.success===false||j.success==="false")throw new Error("fail");
    cart={};save();renderCart();close();
    alert("Շնորհակալություն, պատվերն ուղարկվեց։ Շուտով կկապվենք ձեզ հետ։");
  })
  .catch(()=>{alert("Չհաջողվեց ուղարկել email-ով, պատվերը կուղարկենք Instagram-ով");viaIg()})
  .finally(()=>{btn.disabled=false;btn.textContent="Ուղարկել պատվերը"});
};
})();
