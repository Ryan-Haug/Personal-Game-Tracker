/* app.js - extracted and formatted from original index.html
   It runs after DOM is ready and preserves original behavior.
*/

document.addEventListener('DOMContentLoaded',()=>{
  const KEY = "valorantTrackerGames.v1";
  const ids = ["id","date","time","sessionGame","result","map","agent","rank","rr","rw","rl","comms","energy","k","d","a","acs","adr","ddr","kast","hs","fb","fd","plants","defuses","ak","ad","dk","dd","tags","notes"];
  const AGENTS = ["Astra","Breach","Brimstone","Chamber","Cypher","Deadlock","Fade","Gekko","Harbor","Iso","Jett","KAY/O","Killjoy","Neon","Omen","Phoenix","Raze","Reyna","Sage","Skye","Sova","Viper","Yoru"];
  const RANKS = ["Unrated","Iron 1","Iron 2","Iron 3","Bronze 1","Bronze 2","Bronze 3","Silver 1","Silver 2","Silver 3","Gold 1","Gold 2","Gold 3","Platinum 1","Platinum 2","Platinum 3","Diamond 1","Diamond 2","Diamond 3","Ascendant 1","Ascendant 2","Ascendant 3","Immortal 1","Immortal 2","Immortal 3","Radiant"];

  let games = JSON.parse(localStorage.getItem(KEY) || "[]");
  const $ = id => document.getElementById(id);
  const n = id => $(id).value === "" ? null : Number($(id).value);
  const t = id => ($(id).value || "").trim();

  // Listen for escape key to close modal
  window.addEventListener('keydown', e => { if(e.key === "Escape" && !document.getElementById("gameModal").classList.contains("hidden")) closeGameModal(); });

  const sum = (arr,key) => arr.reduce((s,g)=>s + (Number(g[key])||0),0);
  const avg = (arr,key) => { const x = arr.map(g=>Number(g[key])).filter(Number.isFinite); return x.length ? x.reduce((a,b)=>a+b,0)/x.length : null; };
  const kd = (k,d) => (Number.isFinite(k) && Number.isFinite(d)) ? (d===0 ? k : k/d) : null;
  const pct = v => Number.isFinite(v) ? v.toFixed(1) + "%" : "—";
  const num = (v,d=1) => Number.isFinite(v) ? v.toFixed(d) : "—";

  const cls = (kind,v) => {
    if(!Number.isFinite(v)) return "";
    if(kind === "kast") return v>=70?"goodText":v<60?"badText":"warnText";
    if(kind === "ddr") return v>=0?"goodText":v<-20?"badText":"warnText";
    if(kind === "kd") return v>=1?"goodText":v<.85?"badText":"warnText";
    if(kind === "wr") return v>=55?"goodText":v<50?"badText":"warnText";
    if(kind === "fd") return v<=3?"goodText":v>=5?"badText":"warnText";
    return "";
  };

  const esc = s => String(s ?? "").replace(/[&<>\"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m]));

  function save(){ localStorage.setItem(KEY, JSON.stringify(games)); }
  function late(g){ if(!g.time) return false; let h = Number(g.time.split(":")[0]); return h>=22 || h<4; }
  function dt(g){ return new Date((g.date||"1970-01-01") + "T" + (g.time||"00:00")); }
  function wr(arr){ let played = arr.filter(g=>g.result!=="tie").length; if(!played) return null; return arr.filter(g=>g.result==="win").length/played*100; }

  function agg(arr){
    let k=sum(arr,"k"), d=sum(arr,"d"), ak=sum(arr,"ak"), ad=sum(arr,"ad"), dk=sum(arr,"dk"), dd=sum(arr,"dd"), fb=sum(arr,"fb"), fd=sum(arr,"fd");
    return {
      games: arr.length,
      w: arr.filter(g=>g.result==="win").length,
      l: arr.filter(g=>g.result==="loss").length,
      tie: arr.filter(g=>g.result==="tie").length,
      wr: wr(arr),
      kd: kd(k,d),
      kast: avg(arr,"kast"),
      ddr: avg(arr,"ddr"),
      acs: avg(arr,"acs"),
      adr: avg(arr,"adr"),
      fdAvg: avg(arr,"fd"),
      fbfd: fb - fd,
      atkKd: kd(ak,ad),
      defKd: kd(dk,dd),
      rr: sum(arr,"rr")
    };
  }

  function filtered(apply=true){
    let arr = [...games];
    if(apply){
      let m = $("fMap").value, a = $("fAgent").value, r = $("fResult").value, l = $("fLate").value, s = $("fSearch").value.toLowerCase();
      if(m) arr = arr.filter(g => g.map === m);
      if(a) arr = arr.filter(g => g.agent === a);
      if(r) arr = arr.filter(g => g.result === r);
      if(l === "late") arr = arr.filter(late);
      if(l === "notLate") arr = arr.filter(g => !late(g));
      if(s) arr = arr.filter(g => JSON.stringify(g).toLowerCase().includes(s));
    }
    let sort = $("sort").value;
    arr.sort((a,b)=> sort === "old" ? dt(a)-dt(b) : sort === "badKast" ? (a.kast??999)-(b.kast??999) : sort === "badDdr" ? (a.ddr??999)-(b.ddr??999) : sort === "fd" ? (b.fd??-1)-(a.fd??-1) : sort === "acs" ? (b.acs??-1)-(a.acs??-1) : dt(b)-dt(a));
    return arr;
  }

  function group(arr,key){
    let o = {};
    arr.forEach(g => (o[g[key]||"Unknown"] ??= []).push(g));
    return Object.entries(o).map(([name,list]) => ({ name, ...agg(list) })).sort((a,b) => b.games - a.games);
  }

  function renderDash(){
    let a = agg(filtered(false));
    let cards = [["Games",a.games,`${a.w}W/${a.l}L/${a.tie}T`,""],
      ["Win Rate",pct(a.wr),"",cls("wr",a.wr)],
      ["K/D",num(a.kd,2),"",cls("kd",a.kd)],
      ["KAST",pct(a.kast),"",cls("kast",a.kast)],
      ["DDΔ/R",num(a.ddr,1),"",cls("ddr",a.ddr)],
      ["First Deaths",num(a.fdAvg,1),"",cls("fd",a.fdAvg)],
      ["ACS",num(a.acs,0),"",""],["ADR",num(a.adr,0),"",""],["FB-FD",num(a.fbfd,0),"",a.fbfd>=0?"goodText":"badText"],["Attack K/D",num(a.atkKd,2),"",cls("kd",a.atkKd)],["Defense K/D",num(a.defKd,2),"",cls("kd",a.defKd)],["RR Total",num(a.rr,0),"",a.rr>=0?"goodText":"badText"]];

    $("dash").innerHTML = cards.map(c=>`<div class=stat><div class=stat-label>${c[0]}</div><b class="${c[3]}">${c[1]}</b><div class=small>${c[2]}</div></div>`).join("");

    // Render session meta
    let allGames = filtered(false);
    $("metaTotalGames").textContent = allGames.length;
    
    // Calculate streak
    let streak = 0, streakType = "—";
    for(let i = allGames.length - 1; i >= 0; i--){
      if(allGames[i].result === "win") { streak++; streakType = "W"; } else if(allGames[i].result === "loss" && streak > 0) break; else if(allGames[i].result === "loss") { streak++; streakType = "L"; } else break;
    }
    $("metaStreak").textContent = streak > 0 ? streak : "—";
    $("metaStreak").className = streak > 0 && streakType === "W" ? "goodText" : streak > 0 ? "badText" : "";
    $("metaStreakType").textContent = streak > 0 ? `${streakType} streak` : "no recent games";
    
    // Avg rounds
    let totalRounds = sum(allGames, "rw") + sum(allGames, "rl");
    let avgRounds = allGames.length ? (totalRounds / allGames.length).toFixed(1) : "—";
    $("metaAvgRounds").textContent = avgRounds;
    
    // Last game
    if(allGames.length > 0){
      let last = allGames[allGames.length - 1];
      $("metaLastGame").textContent = `${last.agent} ${last.result.toUpperCase()} on ${last.map}`;
      $("metaLastGame").style.fontSize = "13px";
      $("metaLastGameTime").textContent = `${last.date} ${last.time||""}`;
    } else {
      $("metaLastGame").textContent = "—";
      $("metaLastGameTime").textContent = "";
    }

    let issues = [];
    if(a.games){
      if(a.kast < 70) issues.push(`<div class=callout-item>KAST is ${num(a.kast)}%; work on tradeable deaths, assists, survival</div>`);
      if(a.ddr < 0) issues.push(`<div class=callout-item>DDΔ/R is ${num(a.ddr)}; fight quality/damage trading negative</div>`);
      if(a.fdAvg > 3) issues.push(`<div class=callout-item>First deaths avg ${num(a.fdAvg)}; too many 4v5 rounds</div>`);
      if(a.atkKd < .9) issues.push(`<div class=callout-item>Attack K/D is ${num(a.atkKd,2)}; entry timing/spacing needs work</div>`);
      if((a.defKd - a.atkKd) > .2) issues.push(`<div class=callout-item>Defense much stronger than attack; mechanics not core issue</div>`);
    }
    $("read").innerHTML = `<b>Performance Read</b>` + (a.games ? (issues.length ? issues.join("") : "<div class=callout-item>Most core stats are green. Keep the same process.</div>") : "<div class=callout-item>Add games to get insights.</div>");
  }

  function renderGroup(id,rows){
    $(id).innerHTML = rows.length ? rows.map(r=>`<tr><td><b>${esc(r.name)}</b></td><td>${r.games}</td><td class="${cls("wr",r.wr)}">${pct(r.wr)}</td><td class="${cls("kd",r.kd)}">${num(r.kd,2)}</td><td class="${cls("kast",r.kast)}">${pct(r.kast)}</td><td class="${cls("ddr",r.ddr)}">${num(r.ddr)}</td><td class="${r.fbfd>=0?"goodText":"badText"}">${num(r.fbfd,0)}</td></tr>`).join("") : `<tr><td colspan=7 class=muted>No data</td></tr>`;
  }

  function renderLog(){
    let arr = filtered(true);
    $("log").innerHTML = arr.length ? arr.map(g=>{
      let atk = kd(Number(g.ak), Number(g.ad)), def = kd(Number(g.dk), Number(g.dd)), fbfd = (Number(g.fb)||0) - (Number(g.fd)||0);
      return `<tr><td>${g.date||"—"}</td><td>${g.time||"—"}${late(g)?" 🌙":""}</td><td><span class="pill ${g.result}">${g.result.toUpperCase()}</span></td><td>${esc(g.map)}</td><td>${esc(g.agent)}</td><td>${esc(g.rank||"—")}</td><td class="${(g.rr||0)>=0?"goodText":"badText"}">${g.rr??"—"}</td><td>${g.k??"—"}/${g.d??"—"}/${g.a??0}</td><td>${g.acs??"—"}</td><td>${g.adr??"—"}</td><td class="${cls("kast",Number(g.kast))}">${g.kast??"—"}%</td><td class="${cls("ddr",Number(g.ddr))}">${g.ddr??"—"}</td><td class="${fbfd>=0?"goodText":"badText"}">${fbfd}</td><td class="${cls("kd",atk)}">${num(atk,2)}</td><td class="${cls("kd",def)}">${num(def,2)}</td><td>${esc(g.tags||"")}</td><td><button class=secondary onclick="editGame('${g.id}')">Edit</button> <button class=danger onclick="del('${g.id}')">Del</button></td></tr>`;
    }).join("") : `<tr><td colspan=17 class=muted>No games match filters.</td></tr>`;
  }

  function renderWeak(){
    let arr = filtered(false);
    let worst = [...arr].sort((a,b)=>score(b)-score(a)).slice(0,5);
    let maps = group(arr,"map").filter(x=>x.games>=2).sort((a,b)=>(a.wr??0)-(b.wr??0) || a.ddr - b.ddr).slice(0,3);
    let lateA = agg(arr.filter(late));
    let norm = agg(arr.filter(g=>!late(g)));
    
    let worstHTML = worst.length ? worst.map(g=>`<div class=callout-item>${g.date} ${g.time} on ${g.map} as ${g.agent}: ${g.result.toUpperCase()} | KAST ${g.kast??"—"}% | FD ${g.fd??"—"} | DDΔ/R ${g.ddr??"—"}</div>`).join("") : "<div class=callout-item>No games logged yet.</div>";
    let mapsHTML = maps.length ? maps.map(m=>`<div class=callout-item><b>${m.name}</b>: ${m.games}g | WR ${pct(m.wr)} | K/D ${num(m.kd,2)} | DDΔ/R ${num(m.ddr)}</div>`).join("") : "<div class=callout-item>Need 2+ games per map to analyze.</div>";
    
    $("weakRead").innerHTML = `<b>Review These Games</b><p style="font-size:12px;color:var(--muted);margin-top:4px">Games with lowest KAST, high FD, or negative DDΔ/R</p>${worstHTML}<hr style="border:0;border-top:1px solid var(--border);margin:12px 0"><b style="display:block;margin-top:12px">Weak Maps</b><p style="font-size:12px;color:var(--muted);margin-top:4px;margin-bottom:8px">Maps with lowest win rate and DDΔ/R</p>${mapsHTML}`;
    
    let lateWin = lateA.games ? pct(lateA.wr) : "—";
    let normWin = norm.games ? pct(norm.wr) : "—";
    let lateKast = lateA.games ? pct(lateA.kast) : "—";
    let normKast = norm.games ? pct(norm.kast) : "—";
    
    $("lateRead").innerHTML = `<b>Time-of-Day Analysis</b><p style="font-size:12px;color:var(--muted);margin-top:4px">Performance patterns by time</p><div class=callout-item><b>After 10 PM (${lateA.games}g):</b> WR ${lateWin} | KAST ${lateKast}% | DDΔ/R ${num(lateA.ddr)} | Avg FD ${num(lateA.fdAvg,1)}</div><div class=callout-item><b>Before 10 PM (${norm.games}g):</b> WR ${normWin} | KAST ${normKast}% | DDΔ/R ${num(norm.ddr)} | Avg FD ${num(norm.fdAvg,1)}</div>`;
  }

  function score(g){
    let s=0; if(g.kast<60) s+=4; if(g.fd>=5) s+=4; if(g.ddr<-25) s+=4; if(g.d>=20) s+=3; if(g.result==="loss") s+=1; if(late(g)) s+=1; return s;
  }

  function updateFilters(){
    let m = [...new Set(games.map(g=>g.map).filter(Boolean))].sort();
    let a = [...new Set(games.map(g=>g.agent).filter(Boolean))].sort();
    let cm = $("fMap").value, ca = $("fAgent").value;
    $("fMap").innerHTML = '<option value="">All</option>' + m.map(x=>`<option>${esc(x)}</option>`).join("");
    $("fAgent").innerHTML = '<option value="">All</option>' + a.map(x=>`<option>${esc(x)}</option>`).join("");
    $("fMap").value = m.includes(cm) ? cm : "";
    $("fAgent").value = a.includes(ca) ? ca : "";
  }

  function render(){ updateFilters(); renderDash(); renderGroup("mapBody", group(filtered(true),"map")); renderGroup("agentBody", group(filtered(true),"agent")); renderWeak(); renderLog(); }

  function resetForm(){
    $("form").reset(); $("id").value = ""; $("formTitle").textContent = "Add Game";
    if(!$("agent").innerHTML) $("agent").innerHTML = AGENTS.map(a=>`<option>${a}</option>`).join("");
    if(!$("rank").innerHTML) $("rank").innerHTML = '<option></option>' + RANKS.map(r=>`<option>${r}</option>`).join("");
    $("agent").value = "Jett";
  }

  // Form submit + CRUD
  const form = $("form");
  form.addEventListener('submit', e => {
    e.preventDefault();
    // Auto-set date/time to current on submit
    let now = new Date();
    $("date").value = now.toISOString().slice(0,10);
    $("time").value = now.toTimeString().slice(0,5);
    
    let g = {};
    ids.forEach(x => g[x] = ["sessionGame","rr","rw","rl","k","d","a","acs","adr","ddr","kast","hs","fb","fd","plants","defuses","ak","ad","dk","dd"].includes(x) ? n(x) : t(x));
    g.id = g.id || crypto.randomUUID();
    let i = games.findIndex(x => x.id === g.id);
    i >= 0 ? games[i] = g : games.push(g);
    save(); resetForm(); closeGameModal(); render();
  });

  // Expose a couple functions globally for buttons in the log
  window.editGame = id => { let g = games.find(x=>x.id===id); if(!g) return; ids.forEach(x=>$(x).value = g[x] ?? ""); $("formTitle").textContent = "Edit Game"; openGameModal(); window.scrollTo({top:0,behavior:"smooth"}); };
  window.del = id => { if(confirm("Delete this game?")){ games = games.filter(g=>g.id!==id); save(); render(); } };

  function file(name,text){ let b = new Blob([text],{type: 'application/octet-stream'}), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; a.click(); URL.revokeObjectURL(u); }
  function exportJSON(){ file("valorant-games.json", JSON.stringify(games,null,2)); }
  function exportCSV(){ let h=["date","time","sessionGame","result","map","agent","rank","rr","rw","rl","comms","energy","k","d","a","acs","adr","ddr","kast","hs","fb","fd","plants","defuses","ak","ad","dk","dd","tags","notes"]; let rows = games.map(g => h.map(x=>`"${String(g[x]??"").replaceAll('"','""')}"`).join(',')); file("valorant-games.csv", [h.join(','), ...rows].join('\n')); }

  // Import handler
  $("importFile").addEventListener('change', async e => {
    let f = e.target.files[0]; if(!f) return; let data = JSON.parse(await f.text()); if(!Array.isArray(data)) return alert("JSON must be an array.");
    games = [...games, ...data.map(g => ({...g, id: g.id || crypto.randomUUID()}))]; save(); render(); e.target.value = "";
  });

  // Example fill
  window.fillExample = () => {
    resetForm(); $("time").value = "22:35"; $("sessionGame").value = 4; $("result").value = "loss"; $("map").value = "Ascent"; $("rank").value = "Immortal 1"; $("rr").value = -18; $("rw").value = 9; $("rl").value = 13; $("comms").value = "No comms"; $("energy").value = "Tired"; $("k").value = 14; $("d").value = 18; $("a").value = 3; $("acs").value = 190; $("adr").value = 132; $("ddr").value = -22; $("kast").value = 58; $("hs").value = 42; $("fb").value = 2; $("fd").value = 5; $("ak").value = 5; $("ad").value = 11; $("dk").value = 9; $("dd").value = 7; $("tags").value = "late night, no comms, bad attack"; $("notes").value = "Died first too much on attack and kept forcing A main fights.";
    render();
  };

  // Wire filter inputs
  ["fMap","fAgent","fResult","fLate","fSearch","sort"].forEach(id=>$(id).addEventListener('input', render));

  // Global functions for button handlers
  window.clearFilters = () => { ["fMap","fAgent","fResult","fLate","fSearch"].forEach(id=>$(id).value = ""); $("sort").value = "new"; render(); };
  window.deleteAll = () => { if(confirm("Delete ALL games? Export first if needed.")){ games = []; save(); render(); } };

  // Initial state
  resetForm(); render();
});
