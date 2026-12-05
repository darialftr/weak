(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const now = new Date();
  const dateKey = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-");
  const yesterday = new Date(now); yesterday.setDate(yesterday.getDate()-1);
  const yesterdayKey = [yesterday.getFullYear(), String(yesterday.getMonth()+1).padStart(2,"0"), String(yesterday.getDate()).padStart(2,"0")].join("-");
  $("#today-label").textContent = "TODAY / " + new Intl.DateTimeFormat("en",{weekday:"short",day:"2-digit",month:"short"}).format(now).toUpperCase();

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
    $("#daily-description").textContent=checked?"Bine. Nu trebuie să demonstrezi nimic în plus.":"Un check-in sincer. Nu trebuie să fie o zi perfectă.";
    checkinStatus.textContent=checked?"Check-in salvat. Mâine poți continua.":"Streak-ul urmărește consecvența check-in-ului, nu mâncarea sau corpul tău.";
    const count=streakLength(); $("#streak-count").textContent=count;
    $("#streak-copy").textContent=count===0?"Începe cu check-in-ul de azi.":count===1?"O zi în care ai revenit la tine.": "Consecvență, zi după zi.";
  }
  checkinButton.addEventListener("click",()=>{
    history[dateKey]=true;
    if(!safeSet("weak-checkin-history",history)) return showToast("Nu am putut salva check-in-ul.");
    renderCheckin(); showToast("Check-in salvat. Revino mâine.");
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

  if("serviceWorker" in navigator && location.protocol.startsWith("http")) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();