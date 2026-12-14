(function(){
const $ = s => document.querySelector(s);
const byId = Object.fromEntries(NODES.map(n => [n.id, n]));
$("#rq").textContent = RQ;

function renderMap(){
  const cols = $("#cols"); cols.innerHTML = "";
  const maxCol = Math.max(...NODES.map(n => n.col));
  for(let c=0;c<=maxCol;c++){
    const col = document.createElement("div"); col.className = "col";
    NODES.filter(n => n.col===c).sort((a,b)=>a.order-b.order).forEach(n=>{
      const d = document.createElement("div");
      d.className = "card " + n.status; d.dataset.id = n.id;
      d.innerHTML = `<div class="tag">${STATUS_LABEL[n.status]}</div><h3>${n.title}</h3><p>${n.summary}</p><div class="why">${n.why}</div>`;
      d.addEventListener("click", () => openNode(n.id));
      col.appendChild(d);
    });
    cols.appendChild(col);
  }
  requestAnimationFrame(drawEdges);
}

function drawEdges(){
  const canvas = $("#canvas"), svg = $("#edges");
  const cr = canvas.getBoundingClientRect();
  svg.setAttribute("width", canvas.scrollWidth); svg.setAttribute("height", canvas.scrollHeight);
  let out = '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#5d7388"/></marker></defs>';
  EDGES.forEach(([a,b])=>{
    const ea = document.querySelector(`.card[data-id="${a}"]`), eb = document.querySelector(`.card[data-id="${b}"]`);
    if(!ea||!eb) return;
    const ra = ea.getBoundingClientRect(), rb = eb.getBoundingClientRect();
    const na = byId[a], nb = byId[b];
    const dashed = (nb.status==="empty") ? ' stroke-dasharray="5 5"' : "";
    const sel = (na.status==="selected" && nb.status==="selected") ? "#2fbf8a" : "#5d7388";
    let d;
    if(nb.col > na.col){
      const x1 = ra.right-cr.left, y1 = ra.top+ra.height/2-cr.top, x2 = rb.left-cr.left, y2 = rb.top+rb.height/2-cr.top, mx=(x1+x2)/2;
      d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
    } else {
      const x1 = ra.left+ra.width/2-cr.left, y1 = ra.bottom-cr.top, x2 = rb.left+rb.width/2-cr.left, y2 = rb.top-cr.top;
      d = `M${x1},${y1} L${x2},${y2}`;
    }
    out += `<path d="${d}" fill="none" stroke="${sel}" stroke-width="2"${dashed} marker-end="url(#ar)"/>`;
  });
  svg.innerHTML = out;
}

let walkIdx = -1;
function openNode(id){
  const n = byId[id]; if(!n) return;
  walkIdx = WALK.indexOf(id);
  $("#mstatus").textContent = STATUS_LABEL[n.status];
  $("#mtitle").textContent = n.title;
  $("#mwhy").textContent = n.why;
  $("#mbody").innerHTML = n.body;
  const inWalk = walkIdx >= 0;
  $("#prev").style.visibility = inWalk && walkIdx>0 ? "visible" : "hidden";
  $("#next").style.visibility = inWalk && walkIdx<WALK.length-1 ? "visible" : "hidden";
  $("#mpos").textContent = inWalk ? `Step ${walkIdx+1} of ${WALK.length}` : "";
  $("#overlay").hidden = false;
  $(".modal").scrollTop = 0;
}
function closeModal(){ $("#overlay").hidden = true; }
function step(d){ const i = walkIdx + d; if(i>=0 && i<WALK.length) openNode(WALK[i]); }

$("#close").onclick = closeModal;
$("#overlay").addEventListener("click", e => { if(e.target.id==="overlay") closeModal(); });
$("#prev").onclick = () => step(-1);
$("#next").onclick = () => step(1);
$("#walk").onclick = () => openNode(WALK[0]);
document.addEventListener("keydown", e => {
  if($("#overlay").hidden) return;
  if(e.key==="Escape") closeModal();
  if(e.key==="ArrowRight") step(1);
  if(e.key==="ArrowLeft") step(-1);
});

function renderOnion(){
  const c = 380; let s = `<svg viewBox="0 0 760 760" xmlns="http://www.w3.org/2000/svg">`;
  ONION.forEach(r=>{
    s += `<g class="ringg" data-id="${r.id}"><circle class="ring" cx="${c}" cy="${c}" r="${r.r}" fill="${r.fill}" stroke="#4a6076" stroke-width="1.5"/></g>`;
  });
  ONION.forEach((r,i)=>{
    const y = c - r.r + 26;
    const words = r.label.split(" "); let lines=[], cur="";
    const max = i===ONION.length-1 ? 20 : 46;
    words.forEach(w=>{ if((cur+" "+w).trim().length>max){lines.push(cur.trim());cur=w;} else cur+=" "+w; });
    lines.push(cur.trim());
    const ys = i===ONION.length-1 ? c-30 : y;
    lines.forEach((ln,k)=>{ s += `<text x="${c}" y="${ys+k*17}" text-anchor="middle" ${i===ONION.length-1?'style="font-weight:700"':''}>${ln}</text>`; });
  });
  s += `<text x="${c}" y="${c+30}" text-anchor="middle" class="small">Stage 1 cues, Stage 2 conflict, Stage 3 override</text>`;
  s += `<text x="${c}" y="${c+48}" text-anchor="middle" class="small">measured by response-time indices</text>`;
  s += `<text x="${c}" y="${c+78}" text-anchor="middle" class="small">Open branches sit in the decision ring:</text>`;
  s += `<text x="${c}" y="${c+95}" text-anchor="middle" class="small">dual-process tradition, attention, PCS, diffusion</text>`;
  s += `</svg>`;
  $("#onion").innerHTML = s;
  document.querySelectorAll("#onion .ringg").forEach(g => g.addEventListener("click", () => openNode(g.dataset.id)));
}

function renderLog(){
  const extra = JSON.parse(localStorage.getItem("extraLog")||"[]");
  const all = [...LOG, ...extra].sort((a,b)=> b.date.localeCompare(a.date));
  $("#loglist").innerHTML = all.map(e => `<div class="entry"><div class="d">${e.date}</div>${e.text}</div>`).join("");
}
$("#logform").addEventListener("submit", e => {
  e.preventDefault();
  const extra = JSON.parse(localStorage.getItem("extraLog")||"[]");
  extra.push({date:new Date().toISOString().slice(0,10), text:$("#logtext").value});
  localStorage.setItem("extraLog", JSON.stringify(extra));
  $("#logtext").value = ""; renderLog();
});

document.querySelectorAll("nav button[data-view]").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll("nav button[data-view]").forEach(x=>x.classList.toggle("active", x===b));
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active", v.id==="view-"+b.dataset.view));
  if(b.dataset.view==="map") requestAnimationFrame(drawEdges);
}));
window.addEventListener("resize", drawEdges);

renderMap(); renderOnion(); renderLog();
})();
