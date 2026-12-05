(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const now = new Date();
  const dateKey = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-");
  const yesterday = new Date(now); yesterday.setDate(yesterday.getDate()-1);
  const yesterdayKey = [yesterday.getFullYear(), String(yesterday.getMonth()+1).padStart(2,"0"), String(yesterday.getDate()).padStart(2,"0")].join("-");

  const safeGet = (key, fallback) => { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; } };
  const safeSet = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
  const showToast = (message) => { const toast=$("#toast"); toast.textContent=message; toast.classList.add("show"); clearTimeout(window.__weakToast); window.__weakToast=setTimeout(()=>toast.classList.remove("show"),1900); };

  const tabs = $$(".tab");
  const screens = $$(".screen");
  function openTab(name) {
    tabs.forEach(tab => { const active=tab.dataset.tab===name; tab.classList.toggle("active",active); if(active) tab.setAttribute("aria-current","page"); else tab.removeAttribute("aria-current"); });
    screens.forEach(screen => { const active=screen.dataset.screen===name; screen.classList.toggle("active",active); screen.hidden=!active; });
    $(".app").scrollTop=0;
  }
  tabs.forEach(tab => tab.addEventListener("click",()=>openTab(tab.dataset.tab)));

  const checkinKey="weak-checkin-"+dateKey;
  const checkinButton=$("#checkin-button");
  const checkinStatus=$("#checkin-status");
  const history=safeGet("weak-checkin-history",{});
  const isChecked=Boolean(history[dateKey]);
  function streakLength() {
    let cursor=new Date(now), count=0;
    if(!history[dateKey]) cursor.setDate(cursor.getDate()-1);
    for(let i=0;i<500;i++){const key=[cursor.getFullYear(),String(cursor.getMonth()+1).padStart(2,"0"),String(cursor.getDate()).padStart(2,"0")].join("-"); if(!history[key]) break; count++; cursor.setDate(cursor.getDate()-1);}
    return count;
  }
  function renderCheckin() {
    const checked=Boolean(history[dateKey]);
    checkinButton.disabled=checked;
    checkinButton.innerHTML=checked?'CHECKED IN <span>✓</span>':'I SHOWED UP <span>↗</span>';
    $("#daily-prompt").textContent=checked?"Ai făcut check-in-ul de azi.":"Ai apărut pentru tine azi?";
    $("#daily-description").textContent=checked?"Check-in complet. Nu complica lucrurile.":"Un singur lucru de făcut. Fără discursuri.";
    checkinStatus.textContent=checked?"Salvat. Revino mâine.":"Streak-ul urmărește consecvența check-in-ului, nu mâncarea sau corpul tău.";
    const count=streakLength(); $("#streak-count").textContent=count;
    $("#streak-copy").textContent=count===0?"Nu ai bifat azi. Începe acum.":count===1?"O zi. Repetă mâine.": "Ai construit consecvență. Păstreaz-o.";
  }
  checkinButton.addEventListener("click",()=>{
    history[dateKey]=true;
    if(!safeSet("weak-checkin-history",history)) return showToast("Nu am putut salva check-in-ul.");
    renderCheckin(); showToast("Salvat. Revino mâine.");
  });
  renderCheckin();

  const mealsKey="weak-care-"+dateKey;
  const meals=safeGet(mealsKey,{});
  function renderMeals(){ $$("[data-meal]").forEach(button=>{const done=Boolean(meals[button.dataset.meal]);button.setAttribute("aria-pressed",String(done));button.querySelector(".meal-status").textContent=done?"NOTED ✓":"NOTED";});}
  $$("[data-meal]").forEach(button=>button.addEventListener("click",()=>{
    const key=button.dataset.meal; meals[key]=!meals[key];
    if(!safeSet(mealsKey,meals)) return showToast("Nu am putut salva.");
    renderMeals();
  }));
  renderMeals();

  const tips=$$(".reset-option"), panel=$("#tip-panel");
  tips.forEach(option=>option.addEventListener("click",()=>{tips.forEach(item=>item.classList.remove("active"));option.classList.add("active");panel.textContent=option.dataset.tip;}));

  const note=$("#note"), saveStatus=$("#save-status"), noteKey="weak-note";
  try{note.value=localStorage.getItem(noteKey)||"";}catch{}
  let noteTimer;
  note.addEventListener("input",()=>{saveStatus.textContent="Se salvează…";clearTimeout(noteTimer);noteTimer=setTimeout(()=>{try{localStorage.setItem(noteKey,note.value);saveStatus.textContent="Salvat pe acest dispozitiv.";}catch{saveStatus.textContent="Salvarea nu este disponibilă."; }},250);});
  $("#clear-note").addEventListener("click",()=>{note.value="";try{localStorage.removeItem(noteKey);}catch{}saveStatus.textContent="Notiță ștearsă.";showToast("Notița a fost ștearsă.");});


  // Private food diary: entries and photos stay on this device (IndexedDB).
  const DB_NAME="weak-food-diary", STORE="entries";
  let foodDB=null, selectedTag="", selectedPhoto=null, previewUrl="";
  const foodForm=$("#food-form"), photoInput=$("#food-photo"), previewWrap=$("#photo-preview-wrap"), preview=$("#photo-preview");
  function openFoodDB(){
    return new Promise((resolve,reject)=>{
      if(!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"));
      const request=indexedDB.open(DB_NAME,1);
      request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:"id"});};
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
  }
  function dbRequest(mode,action){
    return new Promise((resolve,reject)=>{const tx=foodDB.transaction(STORE,mode),store=tx.objectStore(STORE),req=action(store);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
  }
  function compressPhoto(file){
    return new Promise((resolve,reject)=>{
      const img=new Image(),url=URL.createObjectURL(file);
      img.onload=()=>{const scale=Math.min(1,900/Math.max(img.width,img.height)),canvas=document.createElement("canvas");canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);URL.revokeObjectURL(url);canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Photo conversion failed")),"image/jpeg",.72);};
      img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Photo could not be opened"));};img.src=url;
    });
  }
  function localDay(date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");}
  async function renderFoodEntries(){
    if(!foodDB)return;
    const all=await dbRequest("readonly",s=>s.getAll()),today=localDay(new Date());
    const entries=all.filter(e=>e.day===today).sort((a,b)=>b.createdAt-a.createdAt);
    $("#food-entry-count").textContent=entries.length+" "+(entries.length===1?"ENTRY":"ENTRIES");
    const host=$("#food-entries");host.replaceChildren();
    if(!entries.length){const empty=document.createElement("p");empty.className="empty-log";empty.textContent="Nicio înregistrare încă.";host.append(empty);return;}
    entries.forEach(entry=>{
      const article=document.createElement("article");article.className="food-entry"+(entry.photo?"":" no-photo");
      if(entry.photo){const img=document.createElement("img");img.alt="Food entry photo";img.src=URL.createObjectURL(entry.photo);article.append(img);}
      const body=document.createElement("div"),time=document.createElement("time"),desc=document.createElement("p"),tag=document.createElement("small");
      time.textContent=new Date(entry.createdAt).toLocaleTimeString("ro-RO",{hour:"2-digit",minute:"2-digit"});desc.textContent=entry.description;tag.textContent=entry.tagLabel;body.append(time,desc,tag);article.append(body);host.append(article);
    });
  }
  $("[data-food-tag]").forEach(button=>button.addEventListener("click",()=>{selectedTag=button.dataset.foodTag;$("[data-food-tag]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));}));
  photoInput.addEventListener("change",async()=>{const file=photoInput.files&&photoInput.files[0];if(!file)return;try{selectedPhoto=await compressPhoto(file);if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(selectedPhoto);preview.src=previewUrl;previewWrap.hidden=false;}catch{showToast("Fotografia nu a putut fi încărcată.");selectedPhoto=null;photoInput.value="";}});
  $("#remove-photo").addEventListener("click",()=>{selectedPhoto=null;photoInput.value="";previewWrap.hidden=true;if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl="";});
  foodForm.addEventListener("submit",async event=>{
    event.preventDefault();const description=$("#food-description").value.trim();
    if(!description)return showToast("Scrie ce ai mâncat.");if(!selectedTag)return showToast("Alege o etichetă pentru înregistrare.");
    const labels={"nourishing":"NOURISHING","in-between":"IN BETWEEN","less-nourishing":"LESS NOURISHING"};
    try{
      if(!foodDB)foodDB=await openFoodDB();
      await dbRequest("readwrite",s=>s.add({id:Date.now()+"-"+Math.random().toString(16).slice(2),day:localDay(new Date()),createdAt:Date.now(),description,tag:selectedTag,tagLabel:labels[selectedTag],photo:selectedPhoto||null}));
      foodForm.reset();selectedTag="";selectedPhoto=null;previewWrap.hidden=true;if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl="";
      $("[data-food-tag]").forEach(b=>b.setAttribute("aria-pressed","false"));
      await renderFoodEntries();showToast("Înregistrare salvată. Fără judecată.");
    }catch{showToast("Nu am putut salva. Încearcă din nou.");}
  });
  openFoodDB().then(db=>{foodDB=db;renderFoodEntries();}).catch(()=>showToast("Jurnalul local nu este disponibil în acest browser."));

  if("serviceWorker" in navigator && location.protocol.startsWith("http")) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();