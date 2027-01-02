// Graphs are read-only views. Selections live only while the dialog is open.
const graphColours=["#126754","#b65413","#2968b0","#8a4d9e","#aa345b","#628022","#087f91","#776036","#4b4db0","#b32f27","#39764d","#9d6710","#0075b5","#75526a","#646d78"];
const graphDot=s=>`<i class="graphDot" style="--series:${s.colour}"></i>${s.id}`;
const graphPct=n=>n==null?"—":num(n)+"%";
const graphNumber=n=>n!==0 && Math.abs(n)<.1?String(Number(n.toPrecision(2))):num(n);
const graphRate=n=>n==null?"—":graphNumber(n)+" g/h";

function graphSummary(series,single,ranks) {
  const metric=(label,value,note)=>`<div><small>${label}</small><strong>${value}</strong><small>${note}</small></div>`;
  if (single || series.length===1) {
    const {points,last,goal}=series[0], start=points[0].weight;
    const rate=last.gramsPerHour, prev=points.at(-2)?.gramsPerHour;
    const change=rate==null?"Needs a timed interval":rate<0?"Weight increased":prev==null?"Since previous reading":
      `${graphRate(rate)===graphRate(prev)?"Steady":rate<prev?"Slower":"Faster"} · was ${graphRate(prev)}`;
    return metric(series[0].removed?"Final weight":points.length>1?"Latest weight":"Starting weight",grams(last.weight),
      last.weight<=goal?"At target weight":grams(last.weight-goal)+" to target")+
      metric("Lost since start",graphPct(last.loss),grams(start-last.weight)+" of "+grams(start))+
      metric("Latest loss rate",graphRate(rate),change);
  }
  const {ranked,fastest,slowest}=ranks;
  const extreme=(label,items)=>{
    const ids=items.length>3?items.length+" tied":items.map(graphDot).join(" ");
    return metric(label,ids,graphPct(items[0].percentPerDay)+" per 24 hours");
  };
  const comparison=ranked.length>=2?extreme("Fastest",fastest)+extreme("Slowest",slowest):
    metric("Hooks with rates",ranked.length+" of "+series.length,"Need 2 to compare")+
    metric("Total loss",grams(series.reduce((sum,s)=>sum+s.points[0].weight-s.last.weight,0)),"Across selected hooks");
  return comparison+
    metric("At target weight",series.filter(s=>s.points.length>1 && s.last.weight<=s.goal).length+" of "+series.length,
      (100-Model.keep(b))+"% loss target");
}

function graphTable(series,single,clock,{ranked}) {
  const table=(head,rows)=>`<div class="graphTable"><table><thead><tr>${head.map(t=>`<th scope="col">${t}</th>`).join("")}</tr></thead>
    <tbody>${rows.join("")}</tbody></table></div>`;
  const name=clock==="active"?"Active":"Elapsed";
  if (single) {
    const {points}=series[0];
    return table(["Reading",name+" time","Meat","Lost since start","Since previous","Loss rate"],points.map((p,i)=>{
      const delta=i?points[i-1].weight-p.weight:null;
      const label=i?(p.final?"Removal":"Weigh-in"):"Start";
      return `<tr><th scope="row">${label} <small>${stamp(p.time)}</small></th>
        <td>${activeHours(p.ms)}</td><td>${grams(p.weight)}</td><td>${graphPct(p.loss)}</td>
        <td>${delta<0?grams(-delta)+" gain":grams(delta)}</td><td>${graphRate(p.gramsPerHour)}</td></tr>`;
    }));
  }
  return table(["Hook","Last reading",name+" time","Meat","Lost","Avg. loss / 24 h"],[...ranked,...series.filter(s=>s.percentPerDay==null)].map(s=>
    `<tr data-series="${s.id}"><th scope="row"><button class="link" data-detail="${s.id}" data-help="graphDetail">${graphDot(s)} ${icon("ChartLine",14)}</button></th>
      <td>${s.behind?`<span class="graphBehind" data-help="weighReminder">${icon("Clock3",15)}</span> `:""}${stamp(s.last.time)}${s.removed?" · Removed":s.points.length===1?" · Start":""}</td>
      <td>${activeHours(s.last.ms)}</td><td>${grams(s.last.weight)}</td><td>${graphPct(s.last.loss)}</td><td>${graphPct(s.percentPerDay)}</td></tr>`));
}

function openGraph(hook=null) {
  const ids=Model.positions(b).filter(id=>b.hooks[id]);
  if (!ids.length) return;
  const shown=new Set(ids), behind=new Set(Model.weighingStatus(b).behind);
  let metric=hook?"weight":"loss", batchMetric="loss", clock="dried";
  const toggle=(kind,key,label,help)=>`<button type="button" data-${kind}="${key}" data-help="${help}">${label}</button>`;
  modal("Drying graph",`<div id="graphs">
    <div class="graphToolbar">
      <div class="seg" role="group" aria-label="Graph measurement">
        ${toggle("metric","weight","Weight","graphWeight")}
        ${toggle("metric","loss","Loss %","graphLoss")}
        ${toggle("metric","rate","Rate","graphRate")}
      </div>
      <div class="seg" role="group" aria-label="Time scale">
        ${toggle("clock","dried","Active time","graphActive")}
        ${toggle("clock","wall","Elapsed","graphWall")}
      </div>
      <button class="link" data-help="batchGraph" id="graphBack">${icon("ChevronLeft",15)}Batch graph</button>
    </div>
    <div id="graphFilters">
      <div class="graphToolbar"><strong id="graphCount"></strong>
        ${toggle("filter","all","All","graphAll")}
        ${!b.end && Model.removals(b).length?toggle("filter","hanging","In dryer","graphHanging"):""}
        ${toggle("filter","extremes","Fastest + slowest","graphExtremes")}
        ${toggle("filter","none","Clear","graphClear")}
      </div>
      <div id="graphChips" role="group" aria-label="Hooks to compare"></div>
    </div>
    <div id="graphResult"></div>
  </div>`);
  const root=$("#graphs"), result=$("#graphResult"), chips=$("#graphChips");
  let series, visible, ranks;
  function loadSeries() {
    series=ids.map((id,i)=>({...Model.dryingSeries(b,id,clock),behind:behind.has(id),
      colour:graphColours[i]??`hsl(${(i*137.508)%360} 64% 35%)`}));
  }
  loadSeries();
  chips.innerHTML=series.map(s=>`<button data-curve="${s.id}" data-help="graphToggle" style="--series:${s.colour}">${graphDot(s)}${s.removed?icon("Archive",13):""}${s.behind?`<span class="graphBehind">${icon("Clock3",13)}</span>`:""}</button>`).join("");

  function paint() {
    visible=series.filter(s=>hook?s.id===hook:shown.has(s.id));
    const time=clock==="wall"?"elapsed":"active";
    $("#dialogName").textContent=hook?"Hook "+hook+" · Drying graph":b.name+" · Batch graph";
    $("#graphFilters").hidden=!!hook;
    $("#graphBack").hidden=!hook;
    $("#graphCount").textContent=shown.size+" of "+ids.length+" hooks";
    ranks=Model.dryingRanks(visible);
    const {ranked,fastest,slowest}=ranks;
    $("#graphs [data-filter=extremes]").disabled=ranked.length<2 || fastest.length+slowest.length>=visible.length || fastest.length===ranked.length;
    $("#graphs [data-metric=rate]").hidden=!hook;
    for (const el of root.querySelectorAll("[data-metric],[data-clock],[data-curve]")) {
      const d=el.dataset;
      el.setAttribute("aria-pressed",String(d.curve?shown.has(d.curve):d.metric?metric===d.metric:clock===d.clock));
    }
    if (!visible.length) {
      result.innerHTML='<p class="graphEmpty">Select a hook above to draw its curve.</p>';
      return;
    }
    const hasLogs=visible.some(s=>s.points.length>1);
    const tip=!hasLogs?"Log a weigh-in to see the drying curve.":hook?
      "Rates use the time between consecutive readings. A negative rate means weight gain.":
      "Ranked by the percentage of starting weight lost per 24 "+time+" hours through each hook’s last reading. Select a hook below for its graph.";
    result.innerHTML=`<div class="graphSummary" aria-live="polite">${graphSummary(visible,hook,ranks)}</div>
      <div id="graphPlot"></div><p class="graphTip">${tip}</p>${graphTable(visible,hook,time,ranks)}`;
    draw();
  }
  function draw() {
    if (visible.length) drawGraph($("#graphPlot"),visible,metric,clock);
  }
  root.onclick=e=>{
    const el=e.target.closest("button");
    if (!el) return;
    const d=el.dataset;
    if (d.filter) {
      shown.clear();
      if (d.filter==="extremes") {
        for (const s of [...ranks.fastest,...ranks.slowest]) shown.add(s.id);
      } else {
        for (const s of series) if (d.filter==="all" || d.filter==="hanging" && !s.removed) shown.add(s.id);
      }
    } else if (d.curve) {
      if (shown.has(d.curve)) shown.delete(d.curve);
      else shown.add(d.curve);
    } else if (d.metric) metric=d.metric;
    else if (d.clock) {clock=d.clock;loadSeries();}
    else if (d.detail || el.id==="graphBack") {
      if (d.detail) {batchMetric=metric;hook=d.detail;metric="weight";}
      else {hook=null;metric=batchMetric;}
      dialog.scrollTop=0;
    } else return;
    paint();
    if (d.detail) $("#graphBack").focus();
    if (el.id==="graphBack") $("#graphs [data-metric][aria-pressed=true]").focus();
  };
  paint();
  let width=root.clientWidth;
  const observer=new ResizeObserver(()=>{
    if (root.clientWidth!==width && dialog.open) {width=root.clientWidth;draw();}
  });
  observer.observe(root);
  dialog.addEventListener("close",()=>observer.disconnect(),{once:true});
}
Object.assign(actions,{batchGraph:()=>openGraph(),hookGraph:()=>openGraph(selected)});

function graphAxis(lo,hi,count) {
  const raw=(hi-lo || Math.abs(hi)*.1 || 1)/count;
  const unit=10**Math.floor(Math.log10(raw));
  const step=([1,2,2.5,5,10].find(n=>n*unit>=raw)??10)*unit;
  const first=Math.floor(lo/step), last=Math.max(first+1,Math.ceil(hi/step));
  const ticks=Array.from({length:last-first+1},(_,i)=>(first+i)*step);
  return {ticks,min:ticks[0],max:ticks.at(-1)};
}

function drawGraph(host,series,metric,clock) {
  const rate=metric==="rate", loss=metric==="loss", single=series.length===1;
  const target=loss?100-Model.keep(b):!rate && single?series[0].goal/10:null;
  const title=loss?"Weight lost (%)":rate?"Loss rate (g/h)":"Meat weight (g)";
  const value=p=>loss?p.loss:rate?p.gramsPerHour:p.weight/10;
  const width=Math.max(220,host.clientWidth), compact=width<530, height=compact?215:245;
  let lo=target??Infinity, hi=target??-Infinity, end=0;
  for (const s of series) {
    end=Math.max(end,s.last.ms);
    for (const p of s.points) {
      const n=value(p);
      if (n!=null) {lo=Math.min(lo,n);hi=Math.max(hi,n);}
    }
  }
  if (!Number.isFinite(lo)) {
    host.innerHTML='<p class="graphEmpty">A rate needs two readings with time between them. Try Elapsed if the dryer was paused.</p>';
    return;
  }
  if (rate) {lo=Math.min(0,lo);hi=Math.max(0,hi);}
  const unit=end>0 && end<60000?1000:end>0 && end<3600000?60000:3600000;
  const timeName=clock==="wall"?"Elapsed":"Active";
  const xTitle=`${timeName} time since hanging (${unit===1000?"s":unit===60000?"min":"h"})`;
  const xAxis=graphAxis(0,end/unit||1,compact?4:8), yAxis=graphAxis(lo,hi,5);
  const left=Math.max(34,...yAxis.ticks.map(t=>graphNumber(t).length*7+14)), right=width-(single || compact?16:40);
  const bottom=height-29, top=13;
  const x=ms=>left+(right-left)*(ms/unit)/xAxis.max;
  const y=n=>bottom-(bottom-top)*(n-yAxis.min)/(yAxis.max-yAxis.min);
  const xGrid=xAxis.ticks.map(t=>`<g transform="translate(${x(t*unit)} 0)">
    <path d="M0 ${top}V${bottom}" stroke="#edf0ec"/><text y="${height-7}" text-anchor="middle">${graphNumber(t)}</text></g>`).join("");
  const yGrid=yAxis.ticks.map(t=>`<g transform="translate(0 ${y(t)})">
    <path d="M${left} 0H${right}" stroke="${t===0?"#bdcdc5":"#dfe6e1"}"/><text x="${left-9}" y="4" text-anchor="end">${graphNumber(t)}</text></g>`).join("");
  const labels=[], marks=[];
  const curves=series.map(s=>{
    const dots=[];
    let line="", jumps="";
    for (const [i,p] of s.points.entries()) {
      const n=value(p);
      if (n==null) continue;
      const cx=x(p.ms),cy=y(n);
      // Each rate describes the whole preceding interval. Never smooth a
      // transition or infer a rate across a zero-duration interval.
      line+=rate?`M${x(s.points[i-1].ms)} ${cy}H${cx}`:`${i?"L":"M"}${cx} ${cy}`;
      const from=rate?x(s.points[i-1].ms):cx;
      if (rate && s.points[i-1].gramsPerHour!=null) jumps+=`M${from} ${y(s.points[i-1].gramsPerHour)}V${cy}`;
      marks.push({s,p,cx,cy,from});
      dots.push(`<circle cx="${cx}" cy="${cy}" r="${p===s.last?4.4:3.5}" fill="${p===s.last?s.colour:"white"}" stroke="${s.colour}" stroke-width="2"/>`);
    }
    const last=marks.at(-1);
    let tag="";
    if (!single && !compact && !labels.some(l=>Math.abs(l.cy-last.cy)<15 && Math.abs(l.cx-last.cx)<34)) {
      labels.push(last);
      tag=`<text x="${last.cx+8}" y="${last.cy+4}" fill="${s.colour}" font-weight="700" stroke="white" stroke-width="3" paint-order="stroke">${s.id}</text>`;
    }
    return `<g class="graphCurve" data-series="${s.id}">
      ${jumps?`<path d="${jumps}" stroke="${s.colour}" stroke-dasharray="3 4" opacity=".5"/>`:""}
      <path d="${line}" fill="none" stroke="${s.colour}" stroke-width="${single?2.8:2.2}" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots.join("")}${tag}</g>`;
  }).join("");
  host.innerHTML=`<div class="graphCaption"><strong>${title}</strong>${target==null?"":`<span>Target ${num(target)}${loss?"%":" g"}</span>`}</div>
    <svg class="graphCanvas" viewBox="0 0 ${width} ${height}" role="img" tabindex="0" aria-label="${title} by ${xTitle}. Use the arrow keys to explore readings. Data in the table below.">
      ${xGrid}${yGrid}
      ${target==null?"":`<path class="graphGoal" d="M${left} ${y(target)}H${right}" stroke="#aa631b" stroke-width="1.6" stroke-dasharray="6 4"/>`}
      ${curves}<circle id="graphMarker" r="8" fill="none" stroke-width="2" visibility="hidden"/>
    </svg><small class="graphAxis">${xTitle}</small>
    <div id="graphReadout" aria-live="polite"></div>`;
  const svg=host.querySelector("svg"), marker=$("#graphMarker"), readout=$("#graphReadout");
  let current=-1;
  function inspect(index) {
    if (current===index) return;
    current=index;
    const {s,p,cx,cy}=marks[index];
    for (const g of svg.querySelectorAll(".graphCurve")) g.classList.toggle("dim",g.dataset.series!==s.id);
    marker.setAttribute("visibility","visible");
    marker.setAttribute("stroke",s.colour);
    marker.setAttribute("cx",cx);
    marker.setAttribute("cy",cy);
    readout.innerHTML=`<strong>${graphDot(s)}</strong><span>${p===s.points[0]?"Start · ":p.final?"Removed · ":""}${stamp(p.time)}</span>
      <span>${activeHours(p.ms)} ${timeName.toLowerCase()}</span><b>${grams(p.weight)}</b><span>${graphPct(p.loss)} lost</span>
      ${p.gramsPerHour==null?"":`<span>${graphRate(p.gramsPerHour)}</span>`}`;
  }
  function reset() {
    current=-1;
    for (const g of svg.querySelectorAll(".dim")) g.classList.remove("dim");
    marker.setAttribute("visibility","hidden");
    readout.textContent="Hover, tap or use the arrow keys to inspect a reading.";
  }
  svg.onpointermove=svg.onpointerdown=e=>{
    const {x:mx,y:my}=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    let nearest=Infinity, index=0;
    marks.forEach(({cx,cy,from},i)=>{
      const distance=Math.max(0,from-mx,mx-cx)**2+(my-cy)**2;
      if (distance<nearest) {nearest=distance;index=i;}
    });
    inspect(index);
  };
  svg.onpointerleave=e=>{if (e.pointerType==="mouse" && document.activeElement!==svg) reset();};
  svg.onblur=reset;
  // Highlight one curve without changing the comparison, even where several
  // readings land on the same pixel.
  const root=$("#graphs");
  root.onmouseover=root.onfocusin=e=>{
    const el=e.target.closest("[data-curve],[data-detail]");
    if (!el) return;
    const i=marks.findLastIndex(m=>m.s.id===(el.dataset.curve||el.dataset.detail));
    if (i>=0) inspect(i);
  };
  root.onmouseout=root.onfocusout=e=>{
    if (e.target.closest("[data-curve],[data-detail]")) reset();
  };
  svg.onkeydown=e=>{
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(e.key)) return;
    e.preventDefault();
    const step=["ArrowLeft","ArrowUp"].includes(e.key)?-1:1;
    inspect(e.key==="Home"?0:e.key==="End"?marks.length-1:Math.max(0,Math.min(marks.length-1,current+step)));
  };
  reset();
}
