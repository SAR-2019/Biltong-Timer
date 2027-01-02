function caution(p) {
  return !!(p?.reached && !p.removedAt && p.timing && !p.timing.pending && p.timing.until72>0);
}
function hookStatus(p) {
  if (!p) return "Empty";
  if (p.removedAt) return p.timing?.pending?"Removed early":"Removed";
  if (p.reached) return p.timing?.pending?"Time pending":!p.timing?"Weight only":caution(p)?"Under 72 h":"72 h+";
  return b.end?"Recorded":"Drying";
}
function activeHours(ms) {
  const minutes=Math.floor(ms/60000);
  return Math.floor(minutes/60)+"h "+String(minutes%60).padStart(2,"0")+"m";
}
function timeText(p) {
  const t=p.timing;
  if (!t) return "No review checkpoint recorded";
  if (t.remaining==null) return "No loading time · Log a weight to start";
  const active=activeHours(t.dried)+" active";
  if (!t.pending) {
    const time=caution(p) && !b.end?activeHours(t.until72+59999)+" to 72 h":active;
    return (p.reached?"Weight met · "+time+" · Safety unverified":"Time checkpoint reached · "+active)+
      (t.changed?" · Review recipe changes":"");
  }
  if (p.removedAt || b.end) return activeHours(t.remaining+59999)+" short of time target";
  const left=t.review||t.remaining, goal=t.review?"review":b.recipe.process?.hours>=48?"recipe minimum":"finish";
  return active+" · "+activeHours(left+59999)+" to "+goal+(b.pausedAt!=null?" · Paused":"");
}
// Refresh on each piece's transition, even when another piece keeps the
// batch in the same phase. Do not recreate a partially completed weigh-in.
const clockKey=hold=>hold.waiting.join()+"|"+hold.cautions.join();
let rackClock="";
function updateBatchClock() {
  const clock=Model.dryingClock(b);
  if (clock && $("#activeTime")) $("#activeTime").textContent=activeHours(clock.dried)+" active · "+activeHours(clock.interrupted)+" interrupted";
}
function refreshDryingTime() {
  updateBatchClock();
  if (clockKey(Model.dryingHold(b))!==rackClock) {
    rack();
    const p=Model.piece(b,selected), badge=$("#editor .badge");
    if (badge) {
      badge.className="badge "+badgeState(p);
      badge.dataset.help=badgeState(p);
      badge.textContent=hookStatus(p);
    }
    const remove=$("#editor [data-do=finishHook]");
    if (remove && p) remove.innerHTML=icon("Archive",17)+(p.timing.pending?"Remove early":"Finish hook");
  }
  const p=Model.piece(b,selected), el=$("#pieceTime");
  if (el && p?.timing) {
    el.classList.toggle("pending",p.timing.pending || caution(p));
    el.textContent=timeText(p);
  }
  if (p && $("#shelfStatus")) $("#shelfStatus").textContent=Model.shelfCheck(b,p).label;
}
const hanging=id=>b.hooks[id] && !Model.removed(b.hooks[id]);
const reading = (net,withHook=b.withHook,tare=b.hookWeight) => grams(Model.scale(net,withHook,tare));
const basis = () => b.withHook ? "with "+grams(b.hookWeight)+" hook" : "meat only";
const activityText=n=>n==null?"-":n.toFixed(Number(n.toFixed(3))===n?3:4);
function climateText(c) {
  return [c?.temperatureC!=null?c.temperatureC+" °C":"",c?.humidityPct!=null?c.humidityPct+"% RH":"",
    c?.waterActivity!=null?"aw "+activityText(c.waterActivity):""].filter(Boolean).join(" · ");
}
function meterField(values) {
  if (!state.meterEnabled) return "";
  return `<label class="meterField">Water activity <small>Optional</small>
    <span class="field"><input name="waterActivity" placeholder="0–1" inputmode="decimal" autocomplete="off" value="${html(values?.waterActivity??"")}"><span>a<sub>w</sub></span></span>
  </label>`;
}
function colour(p) {return !p ? "empty" : p.removedAt ? "removed" : p.reached ? (p.timing?.pending?"waiting":"reached") : "drying";}
const badgeState=p=>caution(p)?"caution":colour(p);
const cautionMark=p=>caution(p)?'<span class="timeCaution" aria-hidden="true">!</span>':"";
let round;
function behindText(id) {
  const time=round.times[id];
  if (time==null) return "No recorded time";
  const minutes=Math.ceil((round.newest-time)/60000);
  const hours=Math.floor(minutes/60);
  return (minutes%60?hours+"h "+minutes%60+"m":hours+" h")+" behind";
}
function clockBadge(id) {
  return round.behind.includes(id) ? `<span class="weighClock" aria-hidden="true">${icon("Clock3",15)}</span>` : "";
}
function weighReminder() {
  const reminder=$("#weighReminder"), n=round.behind.length;
  reminder.hidden=!n;
  if (!n) return;
  const unknown=round.behind.some(id=>round.times[id]==null);
  reminder.querySelector("div").innerHTML=`<strong>${n} ${n===1?"hook":"hooks"} to weigh</strong>
    <span>${unknown?"Over 6 h behind or missing a time":"Over 6 h behind"} · Latest ${stamp(round.newest)}</span>`;
}
function description(id,p) {
  return `Hook ${id}, ${hookStatus(p)}` + (p ? `, ${basis()}, start ${reading(p.initial)}, target ${reading(p.goal)}, latest ${reading(p.last)}` : "")+
    (round.behind.includes(id)?", to weigh, "+behindText(id):"")+(p?.timing?", "+timeText(p):"");
}
function hookTip(el,box) {
  const id = el.dataset.hook, p = Model.piece(b,id);
  box.innerHTML = `<strong>Hook ${id} · ${hookStatus(p)}</strong>` + (p ?
    `<div>Start · meat <b>${grams(p.initial)}</b></div>`+
     (p.withHook && Model.tareOf(p)!==b.hookWeight ? `<div>Recorded · ${grams(Model.tareOf(p))} hook <b>${grams(p.initial+Model.tareOf(p))}</b></div>` : "")+
     `<div>Start · ${grams(b.hookWeight)} hook <b>${reading(p.initial,true)}</b></div>
     <div>Target · meat <b>${grams(p.goal)}</b></div><div>Target · ${grams(b.hookWeight)} hook <b>${reading(p.goal,true)}</b></div>`+
      (p.removedAt ? `<div>Final meat <b>${grams(p.last)}</b></div><small>Removed ${stamp(p.removedAt)}</small>` :
        p.logs.length ? `<div>Latest · ${basis()} <b>${reading(p.last)}</b></div>` : "") :
    `<small>${b.end ? "No strip recorded" : "Select to add a strip"}</small>`);
  const climate=climateText((p?.logs.at(-1)??p)?.conditions);
  if (p?.timing) box.insertAdjacentHTML("beforeend",`<small>Hung · ${stamp(Model.dryingStart(b,p))}${p.loadedAt==null?" (batch start)":""}</small><small class="timeNote ${p.timing.pending || caution(p)?"pending":""}">${timeText(p)}</small>`);
  if (climate) box.insertAdjacentHTML("beforeend",`<small>Recorded · ${climate}</small>`);
  if (p && !p.removedAt && round.times[id]!=null)
    box.insertAdjacentHTML("beforeend",`<small>Last reading · ${stamp(round.times[id])}</small>`);
  if (round.behind.includes(id))
    box.insertAdjacentHTML("beforeend",`<small class="behindText">${icon("Clock3",15)} To weigh · ${behindText(id)}</small>`);
  if (p) box.insertAdjacentHTML("beforeend",`<small>${p.removedAt||b.end?"Select to review this piece’s history.":"Select to weigh this piece or finish the hook."}</small>`);
}
function hookButton(id) {
  const p = Model.piece(b,id);
  const skip = b.spaced && !Model.alternate(id) && !p;
  return `<button data-hook="${id}" class="hook ${colour(p)} ${skip?"skipped":""}" aria-pressed="${selected===id}" aria-label="${description(id,p)}">
    <span class="disc">${p?.removedAt?icon("Archive",19):p ? (p.reached ? icon("Check",21) : icon("Beef",20)) : icon("Plus",18)}${clockBadge(id)}${cautionMark(p)}</span>
    <span class="coord">${id}${p ? `<small>${reading(p.goal)}</small>` : ""}</span>
  </button>`;
}
$("#loadedOnly").onchange = () => {
  if ($("#loadedOnly").checked && !hanging(selected)) {
    selected = firstHook();
    editor();
  }
  rack();
};
function rack() {
  hideTip();
  const hold=Model.dryingHold(b);
  rackClock=clockKey(hold);
  $("#waitingLegend").hidden=!b.reviewHours;
  $("#cautionLegend").hidden=!hold.cautions.length;
  $(".legend .reached").parentNode.lastChild.textContent=b.reviewHours?"Weight met":"Weight only";
  round=Model.weighingStatus(b);
  weighReminder();
  const area = $("#rack");
  const filter = $("#loadedOnly");
  const removed=Model.removals(b).length;
  $("#removedLegend").hidden=!removed;
  $("#removedLegend").lastChild.textContent=removed+" removed";
  $("#filterLabel").lastChild.textContent=removed?"In dryer only":"Loaded only";
  $("#filterLabel").hidden = view==="map" || !Object.keys(b.hooks).some(hanging);
  if (view==="map" || !hanging(selected)) filter.checked=false;
  $("#rackTitle").textContent = view==="map" ? "Dryer map" : "Hook list";
  const cabinet=climateText(Model.visibleCabinet(state,b)), info=$("#cabinetInfo");
  info.hidden=!cabinet && (b.end || (!state.temperatureEnabled && !state.humidityEnabled));
  info.textContent=cabinet ? "Cabinet set to "+cabinet : "Set cabinet";
  info.disabled=!!b.end;
  $("#basis").textContent = (view==="map" ? "Targets" : "Weights")+" · "+basis();
  $$(".seg [data-view]").forEach(btn=>btn.setAttribute("aria-pressed",btn.dataset.view===view));
  $(".legend .drying").parentNode.lastChild.textContent = b.end?"Recorded":"Drying";
  const ids=Model.positions(b);
  const prior=$(".rackScroll") ?? $(".list");
  const y=prior?.scrollTop ?? 0, x=prior?.scrollLeft ?? 0;
  if (view === "map") {
    const {columns,rows}=b.layout, enabled=new Set(ids);
    const rail=c=>Array.from({length:rows},(_,r)=>{
      const id=Model.coordinate(c,r+1);
      return enabled.has(id) ? hookButton(id) : '<span class="gap" aria-hidden="true"></span>';
    }).join("");
    area.innerHTML = `<div class="cabinet">
      <span class="screw"></span><span class="screw"></span><span class="screw"></span><span class="screw"></span>
      <div class="chamber">
        <div class="vents"></div>
        <div class="rackScroll"><div class="rails" style="--cols:${columns};--rows:${rows}">
          ${Array.from({length:columns},(_,c)=>`<div class="rail">${rail(c)}</div>`).join("")}
        </div></div>
        <span class="front">FRONT</span>
      </div>
    </div>`;
    $(".rackScroll").scrollTop=y;
    $(".rackScroll").scrollLeft=x;
  } else {
    const row = (id,p) => `<button class="listrow ${colour(p)}" data-hook="${id}" aria-pressed="${selected===id}" aria-label="${description(id,p)}">
        <span class="listId"><b class="dot ${colour(p)}"></b>${id}${clockBadge(id)}</span>
        <span>${reading(p?.initial)}</span><span>${p?.logs.length?reading(p.last):"—"}</span>
        <strong>${reading(p?.goal)}</strong><span>${cautionMark(p)}${hookStatus(p)}</span></button>`;
    area.innerHTML = `<div class="list">
      <div class="listrow titles"><span>Hook</span><span>Start</span><span>Latest</span><span>Target</span><span>Status</span></div>
      ${ids.filter(id=>!filter.checked || hanging(id)).map(id=>row(id,Model.piece(b,id))).join("")}</div>`;
    $(".list").scrollTop = y;
  }
  showSelection();
}
function showSelection() {
  const el=$('[data-hook="'+selected+'"]');
  if (!el) return;
  const list = view==="list", area=list ? $(".list") : $(".rackScroll");
  const frame=area.getBoundingClientRect(), box=el.getBoundingClientRect();
  const top=frame.top+(list?$(".titles").offsetHeight:0);
  if (box.top<top) area.scrollTop+=box.top-top;
  else if (box.bottom>frame.bottom) area.scrollTop+=box.bottom-frame.bottom;
  if (box.left<frame.left) area.scrollLeft+=box.left-frame.left;
  else if (box.right>frame.right) area.scrollLeft+=box.right-frame.right;
}
function selectHook(id,focus=true) {
  selected = id;
  hideTip();
  if (drafts[id] && drafts[id].withHook !== b.withHook) {
    b.withHook=drafts[id].withHook;
    persist();rack();
  }
  $$("[data-hook]").forEach(el => el.setAttribute("aria-pressed",el.dataset.hook===id));
  showSelection();
  editor();
  if (focus) {
    $("#grams")?.focus({preventScroll:true});
    if (matchMedia("(max-width: 810px)").matches) $("#editor").scrollIntoView({block:"nearest"});
  }
}
function targetControls() {
  const off = b.end ? "disabled" : "";
  $("#target").innerHTML = `
    <h2>${icon("Target",21)}Drying target</h2>
    <div class="targetRow">
      <div class="stepper">
        <button data-do="minus" aria-label="Decrease target" ${off}>${icon("Minus",16)}</button>
        <label><input id="percent" aria-label="Target percentage" value="${b.percent}" inputmode="numeric" maxlength="3" ${off}>%</label>
        <button data-do="plus" aria-label="Increase target" ${off}>${icon("Plus",16)}</button>
      </div>
      <select id="mode" aria-label="Target calculation" ${off}>
        <option value="keep">Weight remaining</option><option value="lose">Weight loss</option>
      </select>
    </div><div id="example"></div>
    <button class="minimumLink" data-do="minimum" ${off}>${icon("Timer",16)} Earliest review
      <strong>${b.reviewHours?b.reviewHours+" h":"Not set"}</strong>${b.end?"":icon("Pencil",13)}
    </button>
    ${b.recipe.process?`<small>Recipe minimum · ${b.recipe.process.hours} h${b.recipe.process.method!==Model.method(b.recipe)?" · Check recipe changes":""}</small>`:""}
    <button class="minimumLink" data-do="interruptions" id="pauseControl" ${b.start?"":"hidden"}>
      <span id="activeTime"></span><strong>${b.end?"Breaks":b.pausedAt!=null?"Resume":"Pause / log"}</strong>
    </button>`;
  updateBatchClock();
  const pct = $("#percent");
  $("#mode").value = b.loss?"lose":"keep";
  $("#mode").onchange = e=>{b.loss=e.target.value==="lose"; refreshTarget();};
  pct.onfocus = ()=>pct.select();
  pct.oninput = ()=>{
    const value = Model.read(pct.value,1,99);
    pct.setAttribute("aria-invalid",value===null);
    if (value===null) {
      $("#example").innerHTML = `<span class="error">Enter 1–99%. Using ${b.percent}% until changed.</span>`;
    } else {b.percent=value;refreshTarget();}
  };
  pct.onblur = ()=>{pct.value=b.percent;pct.removeAttribute("aria-invalid");example();};
  pct.onkeydown = e=>{if(e.key==="Enter") pct.blur();};
  example();
}
function example() {
  $("#example").innerHTML = `<span>e.g. 200 g meat ${icon("ArrowRight",15)} <strong>${grams(Model.target(b,2000))}</strong></span>
    <span>${b.loss ? Model.keep(b)+"% remaining" : (100-Model.keep(b))+"% loss"}</span>`;
}
function refreshTarget() {
  persist();
  example(); heading(); rack(); editor();
}
function bump(n) {
  b.percent = Math.max(1,Math.min(99,b.percent+n));
  $("#percent").value = b.percent;
  refreshTarget();
}
// These are view preferences for this session, separate from the batch's drying target.
let historySort="time", historyDescending=false, lossBasis="start";
function lossControls() {
  return `<div class="lossControls"><span>Loss since</span>
    <div class="seg" role="group" aria-label="Compare meat weight with">
      <button type="button" data-compare="start" aria-pressed="${lossBasis==="start"}">Start</button>
      <button type="button" data-compare="previous" aria-pressed="${lossBasis==="previous"}">Previous weigh-in</button>
    </div></div>`;
}
function bindLossControls(parent,update) {
  const buttons=parent.querySelectorAll("[data-compare]");
  for (const button of buttons) button.onclick=()=>{
    lossBasis=button.dataset.compare;
    for (const item of buttons) item.setAttribute("aria-pressed",item===button);
    update();
  };
}
function lossText(initial,previous,current) {
  const base=lossBasis==="start"?initial:previous;
  const {loss,percent}=Model.weightChange(base,current);
  const amount=grams(Math.abs(loss))+(loss>0?" lost":loss<0?" gained":"");
  return {amount,percent:(loss && !percent?"&lt;0.1":num(percent))+"%",gain:loss<0};
}
function editor() {
  const p = Model.piece(b,selected);
  const next = Model.next(b,selected,!p);
  const initial = p ? `<div class="readings">
    <div data-help="startWeight"><small>Start ${b.end?"":button("correct","Pencil","Edit starting weight","editWeight")}</small><strong>${reading(p.initial)}</strong></div>
    <div data-help="latestWeight"><small>${p.removedAt?"Final":"Latest"} ${!b.end && p.logs.length ? button("latest","Pencil",p.removedAt?"Edit final weight and time":"Edit latest weigh-in","editWeight"):""}</small><strong>${p.logs.length?reading(p.last):"—"}</strong></div>
    <div data-help="goalWeight"><small>Target</small><strong>${reading(p.goal)}</strong></div>
    </div>${round.behind.includes(selected)?`<div class="behindText" data-help="weighReminder">
      ${icon("Clock3",16)} ${round.times[selected]==null?"Reading time unknown":"Last reading · "+stamp(round.times[selected])}
      <strong>${round.times[selected]==null?"To weigh":behindText(selected)}</strong></div>`:""}` : "";
  const entry = `<form id="weigh" novalidate>
    <label><span class="row">${p ? "New weigh-in" : "Starting weight · drained"}<small id="net"></small></span>
      <span class="field"><input id="grams" autocomplete="off" inputmode="decimal" placeholder="0" maxlength="10" aria-label="${p?"New weigh-in":"Starting weight"} in grams, ${basis()}" value="${html(drafts[selected]?.value??"")}"><span>g</span></span>
    </label>
    ${meterField(drafts[selected])}
    <div id="climateError" class="error" role="alert"></div>
    ${p?.logs.length?lossControls():""}
    <div id="result" aria-live="polite"></div>
    <div class="weighButtons">
      <button type="submit" class="primary full" id="submit">${p?"Log weight":next===selected?"Save weight":"Save &amp; next"} ${icon(!p && next!==selected?"ArrowRight":"Check",18)}</button>
      ${p?`<button type="button" class="outline full" data-do="finishHook">${icon("Archive",17)}${p.timing?.pending?"Remove early":"Finish hook"}</button>`:""}
    </div>
    ${!p && Model.canSpace(b.layout) ? `<div class="order"><label for="order">Entry order</label>
      <select id="order" class="inlineSelect">
        <option value="all">All hooks</option><option value="spaced" ${b.spaced?"selected":""}>${b.layout.rows===5?"3 per rail (1, 3, 5)":"Odd rows only"}</option>
      </select></div>` : ""}
  </form>`;
  $("#editor").innerHTML = `<div class="row">
    <h2>${icon("Hook",22)}Hook ${selected} <span data-help="${badgeState(p)}" class="badge ${badgeState(p)}">${hookStatus(p)}</span></h2>
    <div class="arrows">${button("prev","ChevronLeft",p?"Previous loaded hook":"Previous hook")}${button("next","ChevronRight",p?"Next loaded hook":"Next hook")}</div>
    </div>
    <div class="row scaleMode"><span>On the scale</span><div class="seg" role="group" aria-label="On the scale">
      <button data-do="meat" aria-pressed="${!b.withHook}">Meat only</button>
      <button data-do="hook" aria-pressed="${b.withHook}">With ${grams(b.hookWeight)} hook</button>
    </div></div>${initial}
    ${p?.timing?`<div class="timeNote ${p.timing.pending || caution(p)?"pending":""}" data-help="pieceTime" id="pieceTime">${timeText(p)}</div>`:""}
    ${p?`<button data-do="shelf" class="shelfLink"><span>Shelf stability</span><strong id="shelfStatus">${Model.shelfCheck(b,p,b.end??Date.now()).label}</strong>${icon("ChevronRight",14)}</button>`:""}
    ${p?.removedAt ? `${lossControls()}<div class="removalSummary" data-help="removed"><strong>${grams(p.last)} final meat</strong>
      <div id="finalChange" aria-live="polite"></div>
      <small>Removed ${stamp(p.removedAt)} · ${elapsed(p.removedAt-(p.loadedAt??b.start))} ${p.loadedAt?"since loading":"since batch start"}</small></div>
      ${b.end?"":`<button class="outline full" data-do="reopenHook">${icon("RotateCcw",16)}Reopen hook</button>`}` :
      b.end ? `<p>Batch ${b.stoppedEarly?"stopped early":"finished"}. Reopen it to edit hook weights.</p><button class="primary full" data-do="finish">Reopen batch</button>` : entry}
    ${p ? `<div class="hookActions"><button class="link" data-do="logs">${icon("History",16)}Weigh-ins (${p.logs.length})</button>
    <button type="button" class="link" data-do="hookGraph" aria-haspopup="dialog" aria-label="Hook ${selected} graph">${icon("ChartLine",16)}Graph</button>
    ${!b.end?`<button class="link" data-do="editStart">${icon("Pencil",14)}Edit start</button>`:""}</div>`:""}`;
  const prior=p?.logs.at(-2)?.weight??p?.initial;
  if (p?.removedAt) {
    const update=()=>{
      const change=lossText(p.initial,prior,p.last);
      $("#finalChange").innerHTML=change.amount+" · "+change.percent;
    };
    bindLossControls($("#editor"),update);
    update();
    return;
  }
  if (b.end) return;
  const field = $("#grams");
  function preview(submit=false) {
    const w = Model.netWeight(field.value,b.withHook,p?.initial,b.hookWeight);
    const invalid = w===null && (field.value!=="" || submit);
    const result = $("#result");
    $("#net").textContent = b.withHook && w!==null ? grams(w)+" meat" : "";
    field.setAttribute("aria-invalid",invalid);
    result.className = invalid?"invalid":"";
    if (invalid) {
      result.textContent = `Enter ${num(Model.scale(p?1:100,b.withHook,b.hookWeight)/10)}–${reading(p?.initial??999999)}, up to one decimal.`;
    } else if (!p) {
      result.innerHTML = `<span>${b.withHook?"Target with hook":"Target weight"}</span><strong>${w===null?"— g":reading(Model.target(b,w))}</strong>`;
    } else {
      const last = w??p.last;
      const change=lossText(p.initial,w===null?prior:p.last,last);
      const summary=w===null && !p.logs.length?"First weigh-in":change.amount+" · "+change.percent;
      result.innerHTML = `<span>${summary}</span><strong>${last<=p.goal?"At target weight":grams(last-p.goal)+" to lose"}</strong>`;
    }
    return w;
  }
  const {waterActivity}=$("#weigh").elements;
  const conditionsFromForm=()=>Model.parseConditions(null,null,waterActivity?.value);
  function remember() {
    const draft={value:field.value,withHook:b.withHook,waterActivity:waterActivity?.value};
    if (draft.value || draft.waterActivity) drafts[selected]=draft;
    else delete drafts[selected];
    $("#climateError").textContent="";
    try { conditionsFromForm(); }
    catch (error) {$("#climateError").textContent=error.message;}
    preview();
  }
  $("#weigh").oninput=remember;
  bindLossControls($("#editor"),()=>preview());
  remember();
  if ($("#order")) $("#order").onchange = e=>{
    b.spaced = e.target.value === "spaced";
    persist();
    rack();
    const go = b.spaced && !Model.alternate(selected) && !field.value ? Model.next(b,selected,true) : selected;
    selectHook(go);
    flash(b.spaced ? "Next follows odd rows. Any hook still works." : "Next follows all empty hooks.");
  };
  $("#weigh").onsubmit = e=>{
    e.preventDefault();
    const w = preview(true);
    if (w===null) return field.focus();
    let conditions;
    try {conditions=conditionsFromForm();}
    catch (error) {$("#climateError").textContent=error.message;return;}
    const id = selected;
    if (p) Model.log(b,id,w,Date.now(),conditions);
    else Model.load(b,id,w,Date.now(),conditions);
    delete drafts[id];
    persist();
    heading(); rack();
    $("#pauseControl").hidden=false;updateBatchClock();
    selectHook(p?id:next);
    flash(p ? `${id} · Logged ${reading(w)} (${basis()})` : `${id} · ${reading(w)} → ${reading(Model.target(b,w))} target (${basis()})`);
  };
}
function removalField(p,time,editing) {
  return `<label>Removed at<input required type="datetime-local" name="removedAt"
    min="${local(Model.earliestRemoval(b,p,editing))}" value="${local(time)}"></label>`;
}
function removalTime(value,p,original,editing) {
  if (value===local(original)) return original;
  const min=Model.earliestRemoval(b,p,editing);
  // A minute picker omits seconds. Preserve chronology within the loading minute.
  return value===local(min)?min:new Date(value).getTime();
}
function finishHook() {
  const p=Model.piece(b,selected), draft=drafts[selected], now=Date.now();
  if (b.end || !p || p.removedAt) return;
  modal((p.timing?.pending?"Remove early · ":"Finish hook ")+selected+"?",`<form id="removal">
    <p>Record the final weight when you take this piece out. Its history stays on ${selected}. The batch timer keeps running.</p>
    <label>Final scale reading (g)<input name="finalWeight" inputmode="decimal" required autocomplete="off"
      value="${html(draft?.value??"")}" placeholder="0"></label>
    ${p.logs.length?`<button type="button" class="link" id="useLatest">Use latest weight · ${reading(p.last)}</button>`:""}
    <label class="check"><input type="checkbox" name="withHook" ${b.withHook?"checked":""}>This reading includes the ${grams(b.hookWeight)} hook</label>
    ${meterField(draft)}
    ${removalField(p,now,false)}
    ${earlyRemovalField()}
    <div id="correctionPreview" aria-live="polite"></div>
    ${controls("Finish hook")}</form>`,form=>{
    try {
      Model.finishHook(b,selected,form.get("finalWeight"),form.has("withHook"),
        removalTime(form.get("removedAt"),p,now,false),Model.parseConditions(null,null,form.get("waterActivity")),form.has("earlyRemoval"));
    } catch (error) {return error.message;}
    delete drafts[selected];
    persist();dialog.close();render();
    flash(Model.piece(b,selected).timing?.pending?selected+" · Early removal recorded":
      Object.keys(b.hooks).some(hanging)?selected+" · Removal saved":"All pieces removed. Choose Finish batch to stop the timer.");
  });
  const form=$("#removal"), {finalWeight,withHook}=form.elements;
  form.oninput=()=>{
    $("#formError").textContent="";
    const net=Model.netWeight(finalWeight.value,withHook.checked,p.initial,b.hookWeight);
    updateEarlyRemoval(form,p,now,false);
    $("#correctionPreview").textContent=net===null ? "" :
      `${grams(net)} meat · ${num(Math.round((1-net/p.initial)*1000)/10)}% loss · Target ${grams(p.goal)}`;
    if ($("#useLatest")) $("#useLatest").textContent="Use latest weight · "+reading(p.last,withHook.checked);
  };
  if ($("#useLatest")) $("#useLatest").onclick=()=>{
    finalWeight.value=Model.scale(p.last,withHook.checked,b.hookWeight)/10;
    form.oninput();
  };
  form.oninput();
}
function earlyRemovalField() {
  return b.reviewHours?`<label class="check earlyNotice" hidden><input type="checkbox" name="earlyRemoval">
    I took this piece out before its time target. Record it as an early removal and exclude it from the batch time check.</label>`:"";
}
function updateEarlyRemoval(form,p,previous,editing) {
  if (!b.reviewHours) return;
  const field=form.elements.earlyRemoval;
  const time=removalTime(form.elements.removedAt.value,p,previous,editing);
  const log=editing?{...p,logs:p.logs.slice(0,-1)}:p;
  const early=Model.dryingTime(b,log,time).pending;
  field.closest("label").hidden=!early;
  if (!early) field.checked=false;
  const save=form.querySelector('[type="submit"]');
  save.disabled=early && !field.checked;
  if (!editing) save.textContent=early?"Record early removal":"Finish hook";
}
function editReading(index,fromHistory=false) {
  const p = Model.piece(b,selected);
  if (b.end || !p) return;
  const start=index===-1, entry=start ? p : p.logs[index];
  if (!entry) return;
  const tare=entry.withHook?Model.tareOf(entry):b.hookWeight;
  const field=start?"initial":"weight", value=Model.scale(entry[field],entry.withHook,tare)/10;
  const final=entry.final && !entry.reopenedAt;
  modal(selected+" · Edit "+(start?"starting weight":final?"removal":"weigh-in"),`<form id="correction">
    <p>${start?"This updates the target and keeps every weigh-in.":final?"Correct the final weight or removal time. Earlier readings stay unchanged.":stamp(entry.time)+" · This keeps the original time and all other readings."}</p>
    <label>Scale reading (g)<input name="${field}" inputmode="decimal" autocomplete="off" required value="${value}"></label>
    <label class="check"><input type="checkbox" name="withHook" ${entry.withHook?"checked":""}>This reading includes a hook</label>
    <label id="readingTareRow">Hook weight for this reading (g)<input name="readingTare" inputmode="decimal" autocomplete="off" value="${tare/10}"></label>
    ${start?`<label>Hang time · ${selected}<input type="datetime-local" required name="hangTime" value="${local(Model.dryingStart(b,p))}" max="${local(Date.now())}"></label>
      <small>${p.loadedAt==null?"Using the batch start. ":""}For all hooks, use the pencil beside the batch name.</small>`:""}
    ${meterField(entry.conditions)}
    ${final?removalField(p,entry.time,true)+earlyRemovalField():""}
    ${!state.meterEnabled && entry.conditions?.waterActivity!=null ? `<small>Saved water activity · ${activityText(entry.conditions.waterActivity)}. Enable the meter in Options to edit.</small>`:""}
    <div id="correctionPreview" aria-live="polite"></div>
    ${controls("Save changes")}</form>
    ${start && !p.removedAt?`<button data-do="clear" class="link red full">${icon("Trash2",16)}Clear hook</button>`:""}`,form=>{
    try {
      const aw=form.has("waterActivity")?form.get("waterActivity"):entry.conditions?.waterActivity;
      const conditions=Model.parseConditions(entry.conditions?.temperatureC,entry.conditions?.humidityPct,aw);
      const retime=start && form.get("hangTime")!==local(Model.dryingStart(b,p));
      const hang=retime?new Date(form.get("hangTime")).getTime():null;
      if (retime) {
        Model.checkHangTime(p,hang);
        if (hang<b.start && local(hang)!==local(b.start)) return "Move the batch start earlier first using the batch pencil.";
      }
      Model.correctReading(b,selected,index,form.get(field),form.has("withHook"),conditions,
        final?removalTime(form.get("removedAt"),p,entry.time,true):undefined,Model.parseHookWeight(form.get("readingTare")),form.has("earlyRemoval"));
      if (retime) b.hooks[selected].loadedAt=Math.max(hang,b.start);
    }
    catch (err) {return err.message;}
    persist();render();
    if (fromHistory) logs();
    else {dialog.close();flash(selected+" · Reading updated");}
  });
  const form=$("#correction");
  form.oninput=()=>{
    $("#formError").textContent="";
    const withHook=form.elements.withHook.checked;
    if (final) updateEarlyRemoval(form,p,entry.time,true);
    $("#readingTareRow").hidden=!withHook;
    const hookWeight=Model.parseHookWeight(form.elements.readingTare.value);
    const net=Model.netWeight(form.elements[field].value,withHook,start?null:p.initial,hookWeight);
    $("#correctionPreview").textContent=net===null ? "" :
      `${grams(net)} meat · Target ${grams(start ? Model.target(b,net) : p.goal)} meat`;
  };
  form.oninput();
}
function logs() {
  const p = Model.piece(b,selected);
  const dateFormat=new Intl.DateTimeFormat("en-AU",{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"});
  function line({entry,index,time,weight,previous}) {
    const start=index===-1;
    const label=start?"Starting weight":(entry.final?"Removed · ":"")+dateFormat.format(time);
    const change=start?null:lossText(p.initial,previous,weight);
    const climate=climateText(entry.conditions);
    const tare=Model.tareOf(entry);
    return `<div class="row historyRow">
      <div>${label}${start && time!=null?`<small>${dateFormat.format(time)}</small>`:""}
        <small>${reading(weight,entry.withHook,tare)} ${entry.withHook?`with hook · <span class="tareLabel">${grams(tare)} tare</span>`:"without hook"}</small>
        ${climate?`<small>${climate}</small>`:""}
        ${entry.reopenedAt?`<small>Reopened ${dateFormat.format(entry.reopenedAt)}</small>`:""}
      </div>
      <strong>${grams(weight)} meat</strong>
      <div class="historyChange${change?.gain?" gain":""}" data-help="historyChange">
        ${change?`${change.amount}<small>${change.percent}</small>`:'<span aria-label="Starting measurement">—</span>'}
      </div>
      ${b.end?"":`<button class="square" data-reading="${index}" aria-label="Edit ${label}">${icon("Pencil",15)}</button>`}
    </div>`;
  }
  modal("Hook "+selected+" · Weigh-ins",`<p>Target · ${grams(p.goal)} meat / ${reading(p.goal,true)} with ${grams(b.hookWeight)} hook</p>
    ${p.logs.length?lossControls():""}
    <div class="loglist ${b.end?"locked":""}">
      ${p.logs.length?`<div class="historyRow historyHead">
        <button type="button" data-sort="time"></button>
        <button type="button" data-sort="weight"></button>
        <span data-help="historyChange">Change</span>
      </div>`:""}
      <div id="historyRows" aria-live="polite"></div>
      ${p.logs.length?"":"<p>No weigh-ins yet.</p>"}
    </div>
    ${!b.end && p.logs.length && !p.logs.at(-1).final ? `<button class="outline full" data-do="undo">${icon("RotateCcw",16)}Undo last weigh-in</button>` : ""}`);
  const sortButtons=$$(".historyHead button");
  function paint() {
    for (const button of sortButtons) {
      const active=button.dataset.sort===historySort, byTime=button.dataset.sort==="time";
      const label=byTime?"Date & time":"Meat weight";
      const order=byTime?(historyDescending?"Newest first":"Oldest first"):(historyDescending?"Heaviest first":"Lightest first");
      const arrow=active?(historyDescending?"↓":"↑"):"↕";
      button.setAttribute("aria-pressed",active);
      button.setAttribute("aria-label",active?label+" · "+order+", reverse order":"Sort by "+label.toLowerCase());
      const shortLabel=byTime?(historyDescending?"Newest":"Oldest"):(historyDescending?"Heaviest":"Lightest");
      const caption=active?`${shortLabel}<span class="sortDetail"> first</span>`:
        byTime?'Date<span class="sortDetail"> &amp; time</span>':'Meat<span class="sortDetail"> weight</span>';
      button.innerHTML=`<span>${caption}</span><span class="sortArrow" aria-hidden="true">${arrow}</span>`;
    }
    $("#historyRows").innerHTML=Model.history(p,historySort,historyDescending).map(line).join("");
  }
  for (const button of sortButtons) button.onclick=()=>{
    historyDescending=button.dataset.sort===historySort && !historyDescending;
    historySort=button.dataset.sort;
    paint();
    $(".loglist").scrollTop=0;
  };
  bindLossControls($("#modal"),()=>{paint();editor();});
  paint();
}
function scaleMode(withHook) {
  if (b.withHook===withHook) return;
  b.withHook=withHook;
  if (drafts[selected]) drafts[selected].withHook=withHook;
  persist();rack();editor();
  $("#grams")?.focus({preventScroll:true});
}
function move(dir) {
  const all=Model.positions(b),loaded = all.filter(hanging);
  if (b.hooks[selected] && loaded.length && (!hanging(selected) || loaded.length>1)) {
    const order=dir===1?all:all.slice().reverse(), i=order.indexOf(selected);
    return selectHook([...order.slice(i+1),...order.slice(0,i)].find(hanging));
  }
  if (loaded.length === 1 && $("#loadedOnly").checked) return flash("This is the only loaded hook.");
  const ids = all;
  selectHook(ids[(ids.indexOf(selected)+dir+ids.length)%ids.length]);
}
Object.assign(actions,{
  nextBehind:()=>{
    const ids=Model.positions(b), start=ids.indexOf(selected)+1;
    const next=ids.slice(start).concat(ids.slice(0,start)).find(id=>round.behind.includes(id));
    if (next) selectHook(next);
  },
  finishHook,
  reopenHook:()=>confirmChange("Reopen hook "+selected+"?","This returns the piece to the dryer map as active. The earlier removal and weight stay in its history.","Reopen hook",()=>{
    Model.reopenHook(b,selected);persist();render();
  },false),
  meat:()=>scaleMode(false),hook:()=>scaleMode(true),
  minus:()=>bump(-1),plus:()=>bump(1),prev:()=>move(-1),next:()=>move(1),logs,
  correct:()=>editReading(-1),editStart:()=>editReading(-1),latest:()=>editReading(b.hooks[selected].logs.length-1),
  undo:()=>confirmChange("Undo last weigh-in?",`Remove the last saved reading for ${selected} (${grams(b.hooks[selected].logs.at(-1).weight)} meat, ${stamp(b.hooks[selected].logs.at(-1).time)})?`,"Undo entry",()=>{
    Model.removeReading(b,selected,false);persist();render();
  }),
  clear:()=>confirmChange("Clear hook "+selected+"?","This removes the starting weight and all its weigh-ins. Other hooks will stay as they are.","Clear hook",()=>{
    Model.removeReading(b,selected,true);delete drafts[selected];
    persist();render();
  })
});
