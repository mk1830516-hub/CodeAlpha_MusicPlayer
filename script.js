// ---- Playlist ----
// Demo songs are generated tones. For real music use: {title, artist, hue, src:"songs/name.mp3"}
const NOTE = {C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392,A4:440,B4:493.88,C5:523.25,D5:587.33,E5:659.25};
const songs = [
  {title:"Morning Walk", artist:"Demo Artist", hue:205, notes:"C4 E4 G4 E4 C4 E4 G4 C5 G4 E4 G4 C5 E5 C5 G4 E4", tempo:.35},
  {title:"Slow Rain", artist:"Rain Club", hue:225, notes:"A4 A4 E4 E4 F4 F4 C4 C4 D4 D4 A4 A4 G4 F4 E4 D4", tempo:.5},
  {title:"Night Bus", artist:"Demo Artist", hue:190, notes:"G4 B4 D5 B4 G4 B4 D5 G4 E4 G4 B4 G4 D4 G4 B4 D5", tempo:.28},
  {title:"Sky Steps", artist:"Blue Hour", hue:170, notes:"C4 D4 E4 G4 A4 G4 E4 D4 C4 E4 G4 C5 D5 C5 G4 E4", tempo:.3},
  {title:"Paper Boats", artist:"Rain Club", hue:250, notes:"E4 G4 B4 G4 E4 A4 C5 A4 F4 A4 C5 A4 D4 F4 A4 D5", tempo:.4}
];
function makeWav(list, tempo){
  const rate = 22050, names = list.split(" "), per = Math.floor(rate * tempo);
  const data = new Int16Array(per * names.length * 2); let n = 0;
  for (let r = 0; r < 2; r++) for (const nm of names) for (let i = 0; i < per; i++)
    data[n++] = Math.sin(2*Math.PI*NOTE[nm]*i/rate) * Math.min(1,i/400) * Math.max(0,1-i/per) * 9000;
  const buf = new ArrayBuffer(44 + data.length*2), v = new DataView(buf);
  const w = (o,s) => [...s].forEach((c,i) => v.setUint8(o+i, c.charCodeAt(0)));
  w(0,"RIFF"); v.setUint32(4,36+data.length*2,true); w(8,"WAVEfmt "); v.setUint32(16,16,true);
  v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,rate,true); v.setUint32(28,rate*2,true);
  v.setUint16(32,2,true); v.setUint16(34,16,true); w(36,"data"); v.setUint32(40,data.length*2,true);
  new Int16Array(buf,44).set(data);
  return URL.createObjectURL(new Blob([buf],{type:"audio/wav"}));
}
songs.forEach(s => { if (!s.src) s.src = makeWav(s.notes, s.tempo); });

// ---- State ----
const $ = id => document.getElementById(id);
const store = {
  get(k,d){ try{ const v = localStorage.getItem("wave_"+k); return v===null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k,v){ try{ localStorage.setItem("wave_"+k, JSON.stringify(v)); }catch(e){} }
};
const audio = new Audio();
let index = Math.min(store.get("index",0), songs.length-1);
let shuffle = store.get("shuffle",false), repeat = store.get("repeat",0), autoplay = store.get("autoplay",true);
let favs = new Set(store.get("favs",[])), tab = "all", query = "", seeking = false, sleepTimer = null, lastVol = .7;
const fmt = t => isFinite(t) ? Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0") : "0:00";
const toast = msg => { const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove("show"), 1600); };

// ---- Playlist UI ----
function renderList(){
  const ul = $("playlist"); ul.innerHTML = ""; let shown = 0;
  songs.forEach((s,i) => {
    const q = query.toLowerCase();
    if (tab==="fav" && !favs.has(i)) return;
    if (q && !(s.title+" "+s.artist).toLowerCase().includes(q)) return;
    shown++;
    const li = document.createElement("li"); if (i===index) li.className = "active";
    li.innerHTML = `<div class="dot" style="--h:${s.hue}">${s.title[0]}</div>
      <div class="info"><b>${s.title}</b><small>${s.artist}</small></div>
      <span class="dur">${s.dur ? fmt(s.dur) : ""}</span>
      <button class="icon heart ${favs.has(i)?"on":""}" aria-label="Favorite ${s.title}">${favs.has(i)?"&#9829;":"&#9825;"}</button>`;
    li.addEventListener("click", () => { load(i); play(); });
    li.querySelector(".heart").addEventListener("click", e => { e.stopPropagation(); toggleFav(i); });
    ul.appendChild(li);
  });
  $("empty").hidden = shown > 0;
}
songs.forEach((s,i) => { const p = new Audio(s.src); p.addEventListener("loadedmetadata", () => { s.dur = p.duration; renderList(); }); });

// ---- Core ----
function load(i){
  index = (i + songs.length) % songs.length; const s = songs[index];
  audio.src = s.src; audio.playbackRate = +$("speed").value;
  $("title").textContent = s.title; $("artist").textContent = s.artist; $("artLetter").textContent = s.title[0];
  $("now").style.setProperty("--h", s.hue);
  $("current").textContent = "0:00"; $("duration").textContent = fmt(s.dur); progress.value = 0;
  updateFav(); renderList(); store.set("index", index);
  if ("mediaSession" in navigator) { try{ navigator.mediaSession.metadata = new MediaMetadata({title:s.title, artist:s.artist}); }catch(e){} }
}
function play(){ initViz(); if (actx && actx.state==="suspended") actx.resume(); audio.play().catch(()=>{}); }
function pickNext(){
  if (shuffle && songs.length > 1){ let r; do { r = Math.floor(Math.random()*songs.length); } while (r===index); return r; }
  return index + 1;
}
function next(){ const was = !audio.paused; load(pickNext()); if (was) play(); }
function prev(){ const was = !audio.paused; if (audio.currentTime > 3) audio.currentTime = 0; else { load(index-1); if (was) play(); } }
function toggleFav(i){
  favs.has(i) ? favs.delete(i) : favs.add(i);
  store.set("favs",[...favs]); toast(favs.has(i) ? "Added to favorites" : "Removed from favorites"); updateFav(); renderList();
}
function updateFav(){ const on = favs.has(index), b = $("fav"); b.innerHTML = on ? "&#9829;" : "&#9825;"; b.setAttribute("aria-pressed", on); b.style.color = on ? "#ef5b7a" : ""; }
function setVolume(v){ audio.volume = v; volume.value = v; $("mute").innerHTML = v==0 ? "&#128263;" : "&#128266;"; store.set("volume", v); }

// ---- Visualizer ----
const canvas = $("viz"), ctx = canvas.getContext("2d"); let actx, analyser, freq;
function initViz(){
  if (actx || !(location.protocol!=="file:" || audio.src.startsWith("blob:"))) return;
  try{
    actx = new (window.AudioContext||window.webkitAudioContext)();
    analyser = actx.createAnalyser(); analyser.fftSize = 64;
    const src = actx.createMediaElementSource(audio); src.connect(analyser); analyser.connect(actx.destination);
    freq = new Uint8Array(analyser.frequencyBinCount);
  }catch(e){ actx = null; }
}
function draw(t){
  requestAnimationFrame(draw);
  const w = canvas.width, h = canvas.height, n = 32, bw = w/n;
  ctx.clearRect(0,0,w,h);
  const color = getComputedStyle(document.documentElement).getPropertyValue("--accent");
  if (analyser) analyser.getByteFrequencyData(freq);
  for (let i = 0; i < n; i++){
    let v = 0.06;
    if (!audio.paused) v = analyser ? freq[i]/255 : .25 + .2*Math.sin(t/180 + i*.7);
    const bh = Math.max(4, v*h);
    ctx.fillStyle = color; ctx.globalAlpha = .35 + v*.65;
    ctx.beginPath(); ctx.roundRect(i*bw+2, h-bh, bw-4, bh, 4); ctx.fill();
  }
}
requestAnimationFrame(draw);

// ---- Events ----
const progress = $("progress"), volume = $("volume");
$("play").addEventListener("click", () => audio.paused ? play() : audio.pause());
$("next").addEventListener("click", next); $("prev").addEventListener("click", prev);
$("fav").addEventListener("click", () => toggleFav(index));
$("shuffle").addEventListener("click", () => {
  shuffle = !shuffle; store.set("shuffle", shuffle); $("shuffle").setAttribute("aria-pressed", shuffle); toast(shuffle ? "Shuffle on" : "Shuffle off");
});
$("repeat").addEventListener("click", () => {
  repeat = (repeat+1) % 3; store.set("repeat", repeat); paintRepeat(); toast(["Repeat off","Repeat all","Repeat one"][repeat]);
});
function paintRepeat(){ const b = $("repeat"); b.innerHTML = repeat==2 ? "&#10227;<sup>1</sup>" : "&#10227;"; b.setAttribute("aria-pressed", repeat>0); b.setAttribute("aria-label", ["Repeat off","Repeat all","Repeat one"][repeat]); }
$("mute").addEventListener("click", () => { if (audio.volume > 0){ lastVol = audio.volume; setVolume(0); } else setVolume(lastVol || .7); });
volume.addEventListener("input", () => setVolume(+volume.value));
$("speed").addEventListener("change", e => { audio.playbackRate = +e.target.value; toast("Speed "+e.target.value+"x"); });
$("sleep").addEventListener("change", e => {
  clearTimeout(sleepTimer); const m = +e.target.value;
  if (m){ sleepTimer = setTimeout(() => { audio.pause(); $("sleep").value = "0"; toast("Sleep timer: paused"); }, m*60000); toast("Pausing in "+m+" min"); }
});
$("auto").addEventListener("click", () => { autoplay = !autoplay; store.set("autoplay", autoplay); paintAuto(); });
function paintAuto(){ const b = $("auto"); b.setAttribute("aria-pressed", autoplay); b.textContent = autoplay ? "Autoplay on" : "Autoplay off"; }
$("search").addEventListener("input", e => { query = e.target.value.trim(); renderList(); });
function setTab(t){ tab = t; $("tabAll").setAttribute("aria-pressed", t==="all"); $("tabFav").setAttribute("aria-pressed", t==="fav"); renderList(); }
$("tabAll").addEventListener("click", () => setTab("all")); $("tabFav").addEventListener("click", () => setTab("fav"));
$("theme").addEventListener("click", () => {
  const d = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = d; store.set("theme", d);
});

audio.addEventListener("play", () => { $("play").innerHTML = "&#9208;"; $("play").setAttribute("aria-label","Pause"); $("now").classList.add("playing"); });
audio.addEventListener("pause", () => { $("play").innerHTML = "&#9654;"; $("play").setAttribute("aria-label","Play"); $("now").classList.remove("playing"); });
audio.addEventListener("loadedmetadata", () => { songs[index].dur = audio.duration; $("duration").textContent = fmt(audio.duration); });
audio.addEventListener("timeupdate", () => {
  if (!seeking && audio.duration) progress.value = audio.currentTime/audio.duration*100;
  $("current").textContent = fmt(audio.currentTime);
});
audio.addEventListener("ended", () => {
  if (repeat === 2){ audio.currentTime = 0; play(); return; }
  const last = index === songs.length-1 && !shuffle;
  if (autoplay && (repeat === 1 || !last)){ load(pickNext()); play(); }
});
progress.addEventListener("input", () => { seeking = true; if (audio.duration) $("current").textContent = fmt(progress.value/100*audio.duration); });
progress.addEventListener("change", () => { if (audio.duration) audio.currentTime = progress.value/100*audio.duration; seeking = false; });

document.addEventListener("keydown", e => {
  if (["INPUT","SELECT","TEXTAREA"].includes(e.target.tagName)) return;
  const k = e.key;
  if (k === " " && e.target.tagName !== "BUTTON"){ e.preventDefault(); audio.paused ? play() : audio.pause(); }
  else if (k === "ArrowRight") e.shiftKey ? next() : audio.currentTime += 5;
  else if (k === "ArrowLeft") e.shiftKey ? prev() : audio.currentTime -= 5;
  else if (k === "ArrowUp"){ e.preventDefault(); setVolume(Math.min(1, audio.volume+.05)); }
  else if (k === "ArrowDown"){ e.preventDefault(); setVolume(Math.max(0, audio.volume-.05)); }
  else if (k.toLowerCase() === "m") $("mute").click();
  else if (k.toLowerCase() === "s") $("shuffle").click();
  else if (k.toLowerCase() === "f") toggleFav(index);
});
if ("mediaSession" in navigator){
  const h = (a,f) => { try{ navigator.mediaSession.setActionHandler(a,f); }catch(e){} };
  h("play", play); h("pause", () => audio.pause()); h("nexttrack", next); h("previoustrack", prev);
}

// ---- Init ----
document.documentElement.dataset.theme = store.get("theme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
setVolume(store.get("volume", .7)); $("shuffle").setAttribute("aria-pressed", shuffle);
paintRepeat(); paintAuto(); load(index);
