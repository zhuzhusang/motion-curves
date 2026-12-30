import { presets } from "./presets.js";
import { evaluate, cssEasing } from "./easing.js";

const $ = selector => document.querySelector(selector);
const list = $("#preset-list");
const rows = new Map();
const custom = presets.find(p => p.id === "custom");
let selected = presets.find(p => p.id === "ease-out");
let progress = 0;
let duration = 1000;
let playing = false;
let frameId = 0;
let startedAt = 0;
let geometry;
let activeDrag = null;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const percent = value => `${Math.round(value * 100)}%`;

function miniPath(preset) {
  if (preset.kind === "hold") return "M10 52H102V16";
  return Array.from({ length: 81 }, (_, i) => {
    const t = i / 80;
    return `${i ? "L" : "M"}${(10 + t * 92).toFixed(2)} ${(52 - evaluate(preset, t) * 36).toFixed(2)}`;
  }).join(" ");
}

for (const preset of presets) {
  const row = document.createElement("div");
  row.className = "preset-row";
  row.dataset.preset = preset.id;
  row.innerHTML = `<button type="button" class="preset-select" aria-pressed="false"><strong>${preset.label}</strong><span>${preset.chinese}</span></button>
    <svg class="mini-graph" viewBox="0 0 112 68" role="img" aria-label="${preset.label} 的时间与进度曲线"><path d="M10 16V52H102" stroke="#d5dae3" fill="none"/><path d="M10 16H102" stroke="#e3e6ed" stroke-dasharray="3 3" fill="none"/><path class="mini-path" d="${miniPath(preset)}" stroke="#7b8699" stroke-width="2" fill="none"/><circle class="mini-marker" cx="10" cy="52" r="3" fill="#2563eb"/></svg>
    <div><div class="motion-track" role="img" aria-label="${preset.label}：小球从相同起点移到相同终点"><span class="track-line"></span><span class="track-end"></span><span class="track-dot"></span></div><p class="row-use">${preset.use}</p></div>`;
  list.append(row);
  rows.set(preset.id, { preset, row, dot: row.querySelector(".track-dot"), track: row.querySelector(".motion-track"), marker: row.querySelector(".mini-marker"), distance: 0 });
  row.querySelector("button").addEventListener("click", () => {
    selectPreset(preset);
    if (matchMedia("(max-width: 820px)").matches) $(".detail").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  });
}

function measureTracks() {
  for (const row of rows.values()) {
    const margin = parseFloat(getComputedStyle(row.dot).left);
    row.distance = Math.max(0, row.track.clientWidth - margin * 2 - row.dot.offsetWidth);
  }
  renderFrame();
}

function getGeometry() {
  if (activeDrag) return activeDrag.geometry;
  const controls = selected.id === "custom" ? [custom.points[1], custom.points[3]] : [];
  return { left: 44, right: 286, top: 26, bottom: 224, min: Math.min(-0.13, ...controls.map(y => y - 0.08)), max: Math.max(1.13, ...controls.map(y => y + 0.08)) };
}
const plotX = t => geometry.left + t * (geometry.right - geometry.left);
const plotY = value => geometry.bottom - (value - geometry.min) / (geometry.max - geometry.min) * (geometry.bottom - geometry.top);

function renderGraph() {
  geometry = getGeometry();
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const grid = ticks.map(t => `<line x1="${plotX(t)}" y1="${geometry.top}" x2="${plotX(t)}" y2="${geometry.bottom}" stroke="#e4e7ed"/><line x1="${geometry.left}" y1="${plotY(t)}" x2="${geometry.right}" y2="${plotY(t)}" stroke="#e4e7ed"/><text x="${plotX(t)}" y="246" text-anchor="middle">${Math.round(t * 100)}</text><text x="35" y="${plotY(t)+4}" text-anchor="end">${Math.round(t * 100)}</text>`).join("");
  const path = selected.kind === "hold" ? `M${plotX(0)} ${plotY(0)}H${plotX(1)}V${plotY(1)}` : Array.from({length:121}, (_,i) => `${i ? "L" : "M"}${plotX(i/120).toFixed(2)} ${plotY(evaluate(selected,i/120)).toFixed(2)}`).join(" ");
  const handles = selected.id === "custom" ? `<line x1="${plotX(0)}" y1="${plotY(0)}" x2="${plotX(custom.points[0])}" y2="${plotY(custom.points[1])}" stroke="#aeb7c6" stroke-width="2"/><line x1="${plotX(1)}" y1="${plotY(1)}" x2="${plotX(custom.points[2])}" y2="${plotY(custom.points[3])}" stroke="#aeb7c6" stroke-width="2"/>` : "";
  $("#detail-graph").innerHTML = `<title>${selected.label}：横轴时间，纵轴运动进度</title><g font-size="11" font-family="Inter, sans-serif" fill="#8992a1">${grid}<text x="20" y="16">进度 %</text><text x="164" y="266" text-anchor="middle">时间 %</text></g><line x1="44" y1="${plotY(0)}" x2="286" y2="${plotY(0)}" stroke="#bec6d3"/><line x1="44" y1="26" x2="44" y2="224" stroke="#bec6d3"/>${handles}<path d="${path}" stroke="#2563eb" stroke-width="3" fill="none"/><line id="detail-time-guide" x1="44" x2="44" y1="26" y2="224" stroke="#a2bce9" stroke-dasharray="3 3"/><circle cx="${plotX(0)}" cy="${plotY(0)}" r="3.5" fill="white" stroke="#2563eb" stroke-width="2"/><circle cx="${plotX(1)}" cy="${plotY(1)}" r="3.5" fill="white" stroke="#2563eb" stroke-width="2"/><circle id="detail-live-marker" cx="44" cy="${plotY(0)}" r="5" fill="#2563eb" stroke="white" stroke-width="2"/>`;
  for (let i=0; i<2; i++) {
    const handle = $(`#handle-${i+1}`);
    handle.hidden = selected.id !== "custom";
    if (!handle.hidden) {
      handle.style.left = `${plotX(custom.points[i*2])/320*100}%`;
      handle.style.top = `${plotY(custom.points[i*2+1])/270*100}%`;
      handle.setAttribute("aria-label", `控制点 ${i+1}：X ${custom.points[i*2]}，Y ${custom.points[i*2+1]}，方向键调整`);
    }
  }
}

function renderDetail() {
  $("#detail-kicker").textContent = selected.chinese;
  $("#detail-title").textContent = selected.label;
  $("#detail-feel").textContent = selected.feel;
  $("#detail-use").textContent = selected.when;
  $("#detail-avoid").textContent = selected.avoid;
  $("#detail-duration").textContent = selected.duration;
  $("#detail-code").textContent = cssEasing(selected);
  $("#custom-editor").hidden = selected.id !== "custom";
  renderGraph();
}

function selectPreset(preset) {
  selected = preset;
  for (const row of rows.values()) {
    const active = row.preset === selected;
    row.row.classList.toggle("selected", active);
    row.row.querySelector("button").setAttribute("aria-pressed", String(active));
    row.row.querySelector(".mini-path").setAttribute("stroke", active ? "#2563eb" : "#7b8699");
  }
  renderDetail();
  renderFrame();
}

function renderFrame() {
  for (const row of rows.values()) {
    const value = evaluate(row.preset, progress);
    row.dot.style.transform = `translateX(${row.distance * value}px)`;
    row.marker.setAttribute("cx", String(10 + progress * 92));
    row.marker.setAttribute("cy", String(52 - value * 36));
  }
  $("#time").value = String(Math.round(progress * 1000));
  $("#time-label").textContent = percent(progress);
  $("#read-time").textContent = percent(progress);
  $("#read-progress").textContent = percent(evaluate(selected, progress));
  const marker = $("#detail-live-marker");
  if (marker) {
    marker.setAttribute("cx", String(plotX(progress)));
    marker.setAttribute("cy", String(plotY(evaluate(selected, progress))));
    $("#detail-time-guide").setAttribute("x1", String(plotX(progress)));
    $("#detail-time-guide").setAttribute("x2", String(plotX(progress)));
  }
  $("#play").textContent = playing ? "暂停" : progress >= 1 ? "再播放" : progress > 0 ? "继续" : "同时播放";
}

function pause() {
  playing = false;
  cancelAnimationFrame(frameId);
  frameId = 0;
  renderFrame();
}
function animate(now) {
  progress = clamp((now - startedAt) / duration, 0, 1);
  if (progress >= 1) {
    playing = false;
    frameId = 0;
    $("#status").textContent = "所有曲线已到达终点";
  }
  renderFrame();
  if (playing) frameId = requestAnimationFrame(animate);
}
$("#play").addEventListener("click", () => {
  if (playing) { pause(); $("#status").textContent = "已暂停，可以拖动时间观察"; return; }
  if (progress >= 1) progress = 0;
  playing = true;
  startedAt = performance.now() - progress * duration;
  $("#status").textContent = "所有曲线正在同时播放";
  renderFrame();
  frameId = requestAnimationFrame(animate);
});
$("#reset").addEventListener("click", () => { pause(); progress = 0; renderFrame(); $("#status").textContent = "已回到起点"; });
$("#time").addEventListener("input", event => {
  const nextProgress = Number(event.target.value)/1000;
  pause();
  progress = nextProgress;
  renderFrame();
});
$("#duration").addEventListener("input", event => {
  duration = Number(event.target.value);
  $("#duration-label").textContent = `${(duration/1000).toFixed(1)} 秒`;
  if (playing) startedAt = performance.now() - progress * duration;
});

function updateCustom() {
  pause();
  progress = 0.5;
  ["x1","y1","x2","y2"].forEach((id,i) => { $("#"+id).value = String(custom.points[i]); });
  rows.get("custom").row.querySelector(".mini-path").setAttribute("d", miniPath(custom));
  renderDetail();
  renderFrame();
}
["x1","y1","x2","y2"].forEach((id,index) => {
  const input = $("#"+id);
  input.addEventListener("input", () => {
    if (input.value === "" || !input.validity.valid) return;
    custom.points[index] = Number(input.value);
    updateCustom();
  });
  input.addEventListener("blur", () => { if (input.value === "" || !input.validity.valid) input.value = String(custom.points[index]); });
});
$("#custom-reset").addEventListener("click", () => { custom.points = [0.5,0,0.5,1]; updateCustom(); });
for (let index=0; index<2; index++) {
  const handle = $(`#handle-${index+1}`);
  handle.addEventListener("pointerdown", event => {
    event.preventDefault();
    handle.focus();
    activeDrag = { index, geometry: { ...geometry } };
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener("pointermove", event => {
    if (!activeDrag || activeDrag.index !== index) return;
    const rect = $("#graph-wrap").getBoundingClientRect();
    const x = (event.clientX-rect.left)/rect.width*320;
    const y = (event.clientY-rect.top)/rect.height*270;
    const g = activeDrag.geometry;
    custom.points[index*2] = Math.round(clamp((x-g.left)/(g.right-g.left),0,1)*100)/100;
    custom.points[index*2+1] = Math.round(clamp(g.min+(g.bottom-y)/(g.bottom-g.top)*(g.max-g.min),-0.5,1.5)*100)/100;
    updateCustom();
  });
  const endDrag = () => { if (!activeDrag) return; activeDrag = null; renderGraph(); renderFrame(); };
  handle.addEventListener("pointerup", endDrag);
  handle.addEventListener("pointercancel", endDrag);
  handle.addEventListener("lostpointercapture", endDrag);
  handle.addEventListener("keydown", event => {
    const direction = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,1], ArrowDown:[0,-1] }[event.key];
    if (!direction) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.1 : 0.05;
    custom.points[index*2] = Math.round(clamp(custom.points[index*2]+direction[0]*step,0,1)*100)/100;
    custom.points[index*2+1] = Math.round(clamp(custom.points[index*2+1]+direction[1]*step,-0.5,1.5)*100)/100;
    updateCustom();
  });
}

$("#copy").addEventListener("click", async () => {
  const css = `transition: transform ${duration}ms ${cssEasing(selected)};`;
  try {
    await navigator.clipboard.writeText(css);
    $("#status").textContent = "CSS 已复制";
    $("#copy").textContent = "已复制";
    setTimeout(() => { $("#copy").textContent = "复制 CSS"; }, 1500);
  } catch { $("#status").textContent = "未能复制，请选择曲线参数手动复制"; }
});
document.addEventListener("visibilitychange", () => { if (document.hidden && playing) pause(); });
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const updateReducedMotion = () => { $("#reduced-note").hidden = !reducedMotion.matches; if (reducedMotion.matches) pause(); };
reducedMotion.addEventListener("change", updateReducedMotion);
new ResizeObserver(measureTracks).observe($(".comparison"));
selectPreset(selected);
measureTracks();
updateReducedMotion();
