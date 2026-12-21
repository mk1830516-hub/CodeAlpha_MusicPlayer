// ---- Playlist ----
// Demo songs are synthesized in the browser so this file works on its own.
// To use real files, replace `notes` with `src: "songs/your-song.mp3"`.
const NOTE = {C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392,A4:440,B4:493.88,C5:523.25,D5:587.33,E5:659.25};
const songs = [
  {title:"Morning Walk", artist:"Demo Artist", notes:"C4 E4 G4 E4 C4 E4 G4 C5 G4 E4 G4 C5 E5 C5 G4 E4", tempo:0.35},
  {title:"Slow Rain", artist:"Demo Artist", notes:"A4 A4 E4 E4 F4 F4 C4 C4 D4 D4 A4 A4 G4 F4 E4 D4", tempo:0.5},
  {title:"Night Bus", artist:"Demo Artist", notes:"G4 B4 D5 B4 G4 B4 D5 G4 E4 G4 B4 G4 D4 G4 B4 D5", tempo:0.28}
];

function makeWav(noteList, tempo){
  const rate = 22050, names = noteList.split(" ");
  const per = Math.floor(rate * tempo), data = new Int16Array(per * names.length * 2);
  let n = 0;
  for (let round = 0; round < 2; round++) for (const name of names){
    const f = NOTE[name];
    for (let i = 0; i < per; i++){
      const env = Math.min(1, i / 400) * Math.max(0, 1 - i / per);
      data[n++] = Math.sin(2 * Math.PI * f * i / rate) * env * 9000;
    }
  }
  const buf = new ArrayBuffer(44 + data.length * 2), v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0,"RIFF"); v.setUint32(4, 36 + data.length * 2, true); w(8,"WAVEfmt ");
  v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
  v.setUint32(24,rate,true); v.setUint32(28,rate*2,true); v.setUint16(32,2,true); v.setUint16(34,16,true);
  w(36,"data"); v.setUint32(40, data.length * 2, true);
  new Int16Array(buf, 44).set(data);
  return URL.createObjectURL(new Blob([buf], {type:"audio/wav"}));
}
songs.forEach(s => { if (!s.src) s.src = makeWav(s.notes, s.tempo); });

// ---- Elements ----
const audio = new Audio();
const $ = id => document.getElementById(id);
const playBtn = $("play"), progress = $("progress"), volume = $("volume"), autoBtn = $("auto");
let index = 0, autoplay = true, seeking = false;

const fmt = t => isFinite(t) ? Math.floor(t/60) + ":" + String(Math.floor(t%60)).padStart(2,"0") : "0:00";

// ---- Playlist UI ----
const list = $("playlist");
songs.forEach((s, i) => {
  const li = document.createElement("li");
  li.innerHTML = `<span>${s.title}<br><small>${s.artist}</small></span><small id="d${i}">–</small>`;
  li.addEventListener("click", () => { load(i); play(); });
  list.appendChild(li);
  const probe = new Audio(s.src);
  probe.addEventListener("loadedmetadata", () => { $("d"+i).textContent = fmt(probe.duration); });
});

// ---- Core functions ----
function load(i){
  index = (i + songs.length) % songs.length;
  const s = songs[index];
  audio.src = s.src;
  $("title").textContent = s.title;
  $("artist").textContent = s.artist;
  $("current").textContent = "0:00";
  $("duration").textContent = "0:00";
  progress.value = 0;
  [...list.children].forEach((li, k) => li.classList.toggle("active", k === index));
}
function play(){ audio.play().catch(() => {}); }
function pause(){ audio.pause(); }

playBtn.addEventListener("click", () => audio.paused ? play() : pause());
$("next").addEventListener("click", () => { const was = !audio.paused; load(index + 1); if (was) play(); });
$("prev").addEventListener("click", () => {
  const was = !audio.paused;
  if (audio.currentTime > 3) audio.currentTime = 0; else { load(index - 1); if (was) play(); }
});

audio.addEventListener("play", () => { playBtn.innerHTML = "&#9208;"; playBtn.setAttribute("aria-label","Pause"); $("player").classList.add("playing"); });
audio.addEventListener("pause", () => { playBtn.innerHTML = "&#9654;"; playBtn.setAttribute("aria-label","Play"); $("player").classList.remove("playing"); });
audio.addEventListener("loadedmetadata", () => { $("duration").textContent = fmt(audio.duration); });
audio.addEventListener("timeupdate", () => {
  if (!seeking && audio.duration) progress.value = audio.currentTime / audio.duration * 100;
  $("current").textContent = fmt(audio.currentTime);
});
audio.addEventListener("ended", () => {
  if (autoplay) { load(index + 1); play(); } else { audio.currentTime = 0; }
});

progress.addEventListener("input", () => {
  seeking = true;
  if (audio.duration) $("current").textContent = fmt(progress.value / 100 * audio.duration);
});
progress.addEventListener("change", () => {
  if (audio.duration) audio.currentTime = progress.value / 100 * audio.duration;
  seeking = false;
});
volume.addEventListener("input", () => { audio.volume = volume.value; });
autoBtn.addEventListener("click", () => {
  autoplay = !autoplay;
  autoBtn.setAttribute("aria-pressed", autoplay);
  autoBtn.textContent = autoplay ? "Autoplay on" : "Autoplay off";
});

// Keyboard: space = play/pause, arrows = prev/next
document.addEventListener("keydown", e => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "BUTTON") return;
  if (e.code === "Space") { e.preventDefault(); audio.paused ? play() : pause(); }
  if (e.code === "ArrowRight") $("next").click();
  if (e.code === "ArrowLeft") $("prev").click();
});

audio.volume = 0.7;
load(0);
