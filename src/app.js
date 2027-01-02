"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const html = value => String(value).replace(/[&<>"']/g,c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
function icon(name,size=18) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}
const button = (action,symbol,label,style="square") => `<button type="button" data-do="${action}" aria-label="${label}" class="${style}">${icon(symbol)}</button>`;
const num = n => n.toLocaleString("en-AU",{maximumFractionDigits:2});
const grams = w => w == null ? "—" : num(w/10) + " g";
const dateText = ms => new Date(ms).toLocaleDateString("en-AU",{day:"numeric",month:"short",year:"numeric"});
const stamp = ms => new Date(ms).toLocaleString("en-AU",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
function local(ms) {
  const d = new Date(ms);
  return new Date(ms - d.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
function elapsed(diff) {
  const m = Math.max(0,Math.floor(diff/60000));
  return (m >= 1440 ? Math.floor(m/1440)+"d " : "") + Math.floor(m/60)%24 + "h " + String(m%60).padStart(2,"0") + "m";
}
function flash(message) {
  $("#toast").textContent = message;
  $("#toast").hidden = false;
  clearTimeout(flash.timer);
  flash.timer = setTimeout(()=>$("#toast").hidden = true,2200);
}
function warn(message) {
  $("#warning").textContent = message;
  $("#warning").hidden = !message;
  if (message) $("#saved").textContent = "Not saved · Back up";
}
const key = "biltong-timer-v1";
const native = typeof desktopData !== "undefined";
let blocked = false, state, savedJSON, seq = 0;
function readDesktopData() {
  return new Promise(resolve=>{
    const bridge = window.chrome.webview;
    const receive = ({data})=>{
      bridge.removeEventListener("message",receive);
      resolve(data==="empty" ? null : data.slice(5));
    };
    bridge.addEventListener("message",receive);
    bridge.postMessage("load");
  });
}
try {
  savedJSON = native ? await readDesktopData() : localStorage.getItem(key);
  state = savedJSON === null ? Model.fresh() : Model.validate(JSON.parse(savedJSON));
} catch {
  state = Model.fresh();
  blocked = true;
  warn("Couldn’t read saved batches. Autosave is off to protect the original. Use the backup menu below to save a copy or import a backup.");
}
function syncHookAlerts(reset=false) {
  if (!native || blocked) return;
  const schedule={enabled:state.hookAlertsEnabled,reset,hooks:Model.hookSchedule(state)};
  window.chrome.webview.postMessage("alerts:"+JSON.stringify(schedule));
}
if (native) {
  window.chrome.webview.addEventListener("message", ({data}) => {
    if (data==="alerts-fired") refreshClocks();
    if (data==="alert-error" || data==="alert-test-sent") {
      const message=data==="alert-error"?"Couldn’t send a Windows notification. Check your notification settings.":
        "Test sent to Windows. If there’s no banner, check Notifications and Do not disturb in Windows settings.";
      if (dialog.open && $("#alertHelp")) $("#alertHelp").textContent=message;
      else flash(message);
    }
    if (data === "exported") flash("Backup saved");
    if (data === "export-error") flash("Couldn’t write the backup");
    if (data === "report-saved") flash("Batch record saved");
    if (data === "report-error") flash("Couldn’t save this record. Try another file name.");
    if (data === "folder-error") flash("Couldn’t open the data folder.");
    if (data === "saved:"+seq) saved();
    if (data === "error:"+seq) warn("Couldn’t save to this device. Export a backup before closing.");
  });
  syncHookAlerts(true);
} else {
  window.addEventListener("storage", e => {
    if (e.key === key && e.newValue !== savedJSON) {
      blocked = true;
      warn("Batches changed in another window. Autosave is paused. Export any changes here before reloading.");
    }
  });
}
function saved() {
  warn("");
  $("#saved").textContent = "Saved locally";
}
function persist() {
  if (blocked) return;
  try {
    const json = JSON.stringify(Model.validate(state));
    if (native) {
      $("#saved").textContent = "Saving…";
      window.chrome.webview.postMessage("save:"+ (++seq) + ":" + json);
      syncHookAlerts();
    } else {
      localStorage.setItem(key,json);
      savedJSON = json;
      saved();
    }
  } catch { warn("Changes couldn’t be saved. Export a backup before closing."); }
}

let b = state.batches[state.current];
function firstHook() {
  const ids=Model.positions(b);
  return ids.find(id=>b.hooks[id] && !Model.removed(b.hooks[id])) ?? ids.find(id=>b.hooks[id]) ?? ids[0];
}
let page = "dryer", view = "map", selected = firstHook(), drafts = {};
const dialog = $("dialog");
function navigate(name) {
  $("#toast").hidden=true;
  page = name;
  for (const tab of $$("nav button")) {
    if (tab.dataset.page === name) tab.setAttribute("aria-current","page");
    else tab.removeAttribute("aria-current");
  }
  $("#heading").hidden = name === "guide";
  $("footer>div").hidden = name === "guide";
  for (const id of ["dryer","recipe","guide"]) $("#"+id).hidden = name !== id;
  render();
  window.scrollTo(0,0);
}
function render() {
  hideTip();
  if (page === "guide") return;
  heading();
  if (page === "dryer") {rack(); targetControls(); editor();}
  if (page === "recipe") recipe();
  tick();
}
function changeBatch(i,tab="dryer") {
  state.current = i;
  b = state.batches[i];
  selected = firstHook();
  view = "map";
  $("#loadedOnly").checked = false;
  drafts = {};
  persist();
  dialog.close();
  navigate(tab);
}
function heading() {
  const t = Model.totals(b), removed=Model.removals(b).length;
  const finishLabel=b.end?"Reopen":"Finish";
  $("#heading").innerHTML = `
    <div class="identity">
      <div class="name"><h1 data-help="batchName">${html(b.name)}</h1>
        <div class="nameTools">
          ${button("edit","Pencil","Edit batch and timer","quiet square")}
          <button type="button" class="finishBatch" data-do="finish" aria-haspopup="dialog"
            aria-label="${finishLabel} batch" ${b.start?"":"disabled"}>
            ${icon(b.end?"RotateCcw":"CircleCheck",16)}<span>${finishLabel}<span class="batchWord"> batch</span></span>
          </button>
        </div>
      </div>
      <div class="meta">
        <span data-help="batchDate">${icon("CalendarDays",16)} ${dateText(b.start ?? b.created)}</span>
        <span id="clock"></span>
        <button type="button" class="link" data-do="batchGraph" aria-haspopup="dialog" ${t.count?"":"disabled"}>${icon("ChartLine",16)}Batch graph</button>
      </div>
    </div>
    <button data-do="report" class="outline exportBatch">${icon("FileDown",17)}Export batch</button>
    <div class="stats">
      <div data-help="count"><small>${removed?"In dryer":"Hooks loaded"}</small><strong>${t.count-removed} <em>/ ${Model.capacity(b.layout)}</em></strong></div>
      <div data-help="totalStart"><small>Meat at start</small><strong>${t.count ? num(t.start/10) : "—"} <em>g</em></strong></div>
      <div data-help="totalTarget"><small>Meat target</small><strong>${t.count ? num(t.goal/10) : "—"} <em>g</em></strong></div>
    </div>`;
  tick();
}
function tick() {
  const r = b.recipe, now = Date.now(), due = r.since + r.hours*3600000;
  const left = due - now;
  if ($("#clock")) {
    const clock = b.start ? (b.stoppedEarly?"Stopped early · ":b.end ? "Finished in " : "Drying ") + elapsed((b.end ?? now)-b.start) :
      r.since && !r.stopped ? (left <= 0 ? "Marinade check due" : "Marinating " + elapsed(now-r.since)) : "Dryer idle";
    $("#clock").innerHTML = icon("Timer",16) + (b.pausedAt!=null?"Paused · ":"")+clock;
  }
  refreshFinish(now);
  if ($("#reminder")) {
    $("#reminder").textContent = r.stopped ? "Marinated for " + elapsed(r.stopped-r.since) :
      left <= 0 ? "Check was due " + stamp(due) : elapsed(left+59999) + " left · Check " + stamp(due);
  }
}
function modal(title,content,submit) {
  $("#modal").innerHTML = `<div class="row"><h2 id="dialogName">${html(title)}</h2>${button("close","X","Close","square quiet")}</div>${content}`;
  const form = $("#modal form");
  if (form) form.onsubmit = e => {
    e.preventDefault();
    const err = submit(new FormData(form));
    if (err) $("#formError").textContent = err;
  };
  if (!dialog.open) dialog.showModal();
  const field = $("#modal input");
  if (field) {field.focus(); if (field.type === "text") field.select();}
}
const controls = (label,style="primary") => `<div class="error" id="formError" role="alert"></div><div class="buttons">
  <button type="button" class="outline" data-do="close">Cancel</button>
  <button class="${style}" type="submit">${label}</button></div>`;
function confirmChange(title,message,action,callback,danger=true) {
  modal(title,`<form><p>${html(message)}</p>${controls(action,danger ? "danger":"primary")}</form>`,()=>{
    dialog.close();
    callback();
  });
}
function finishHint(hold=Model.dryingHold(b)) {
  if (!b.start) return "Save the first starting weight to enable Finish batch.";
  if (b.end) return "Reopen this record. Closed time is excluded from active drying.";
  if (hold.changed) return "Finishing is locked. Review the recipe process evidence.";
  if (hold.blocked) return hold.waiting.length?
    `Finishing is locked until each piece reaches ${Model.finishHours(b)} active hours. Select for details.`:
    "All pieces were removed early. This batch cannot be marked finished.";
  return hold.phase==="warning"?"Under 72 hours. You can finish after reviewing a warning.":
    "The batch has reached 72 active hours. Confirm to finish.";
}
function refreshFinish(now=Date.now()) {
  const hold=Model.dryingHold(b,now), phase=b.end || !b.start?"idle":hold.phase;
  const symbol=phase==="blocked"?"Lock":phase==="warning"?"CircleAlert":"CircleCheck";
  for (const el of $$(".finishBatch")) {
    if (el.dataset.phase===phase) continue;
    el.dataset.phase=phase;
    el.setAttribute("aria-description",finishHint(hold));
    if (!b.end) el.querySelector("svg").outerHTML=icon(symbol,16);
  }
  const panel=$("#finishDecision");
  if (panel && dialog.open && panel.dataset.phase!==phase) finishBatch();
}
function finishBatch() {
  if (!b.start) return;
  const reopening=!!b.end, t=Model.totals(b), hold=Model.dryingHold(b);
  if (!reopening && hold.blocked) {
    const ids=hold.waiting;
    modal("Drying checks pending",`<div id="finishDecision" data-phase="blocked" class="finishNote">${icon("Lock",20)}
      <div>${hold.changed?"Recipe changed. Review the evidence under Recipe → Process minimum before finishing.":ids.length?
      `<strong>Finish locked until ${Model.finishHours(b)} active hours</strong>${ids.length} ${ids.length===1?"piece needs":"pieces need"} more time · ${ids.join(", ")}.`:
      "All pieces were removed early. This batch cannot be marked finished."}</div></div>
      <p>Finishing is locked before 48 active hours. From 48 to under 72 hours you’ll see a warning. A longer review time or recipe minimum still applies.</p>
      <button class="primary full" data-do="close">Keep batch open</button>
      <button class="link red full" data-do="stopEarly">Record stopped batch…</button>`);
    $("#modal .primary").focus();
    return;
  }
  const warning=!reopening && hold.phase==="warning";
  const message=reopening ? "The batch clock includes the break. Active drying time excludes it." :
    `${t.reached} of ${t.count} pieces at target. ${Model.removals(b).length} removed. ${hold.early.length?"Early removals excluded · "+hold.early.join(", ")+". ":""}Finishing stops the timer and locks the weights.`;
  const notice=warning?`<div class="finishNote" data-phase="warning">${icon("CircleAlert",21)}
    <div><strong>Under 72 active hours</strong>At least one piece has less than 72 hours of active drying. You can finish now. Time and weight alone cannot confirm food safety.</div></div>`:"";
  modal(`${reopening?"Reopen":"Finish"} ${b.name}?`,`<form id="finishDecision" data-phase="${reopening?"idle":hold.phase}">
    ${notice}<p>${html(message)}</p>${controls(reopening?"Reopen batch":warning?"Finish anyway":"Finish batch")}</form>`,()=>{
    try {if (reopening) Model.reopenBatch(b); else Model.closeBatch(b);}
    catch(error) {return error.message;}
    dialog.close();persist();render();
  });
  $("#modal .buttons [data-do=close]").focus();
}
function editBatch(isNew) {
  const obj = isNew ? Model.batch(state.batches.length+1,b,Date.now(),state.defaultLayout,state.defaultCabinet,state.defaultHookWeight) : b;
  if (isNew) obj.reviewHours=state.defaultReviewHours;
  modal(isNew ? "New batch" : "Batch details",`<form>
    <label>Batch name<input name="name" value="${html(obj.name)}" required maxlength="60" autocomplete="off"></label>
    ${isNew ? `<p>${Model.capacity(obj.layout)} hooks · ${obj.layout.columns} columns × ${obj.layout.rows} rows. The new batch uses your cabinet settings and keeps your target and recipe. Your current batch stays in Batches.</p>` :
      obj.start ? `<label>Drying started<input type="datetime-local" required name="start" max="${local(obj.end??Date.now())}" value="${local(obj.start)}"></label>
        ${obj.end?"":`<label class="check"><input name="allHooks" type="checkbox">Apply hang time to all ${Object.keys(obj.hooks).length} loaded hooks</label>
        <small>Use this when you entered weights after hanging the strips. It replaces their loading times, including removed pieces. Weights and weigh-in times stay unchanged.</small>`}` : "<p>The drying clock starts when you save the first hook.</p>"}
    ${obj.end?"":`<label>Earliest review per piece (active hours)
      <input name="reviewHours" required inputmode="decimal" value="${obj.reviewHours}"></label>
      <small>Finish requires at least 48 active hours. A longer review or recipe minimum still applies.${isNew?" Cure #1 starts off.":""}</small>
      <label class="check" id="reduceMinimum" hidden><input type="checkbox" name="confirmMinimum">Confirm the earlier review time</label>`}
    ${controls(isNew?"Create batch":"Save changes")}</form>
    ${obj.start ? `<button data-do="finish" class="finishBatch full">${icon(b.end?"RotateCcw":"CircleCheck",16)}${b.end ? "Reopen batch" : "Finish batch and stop timer"}</button>` : ""}`,form=>{
    const name = form.get("name").trim();
    if (!name) return "Enter a name for the batch.";
    const text=form.get("reviewHours")?.trim();
    const minimum=obj.end?obj.reviewHours:text?Model.read(text,0.1,9999,1):null;
    if (!obj.end && minimum==null) return "Enter 0.1–9,999 hours, up to one decimal.";
    if (obj.start && minimum<obj.reviewHours && !form.has("confirmMinimum")) return "Confirm the shorter minimum before saving.";
    if (obj.start && (form.has("allHooks") || form.get("start") !== local(obj.start))) {
      const start = new Date(form.get("start")).getTime();
      try {Model.setBatchStart(obj,start,form.has("allHooks"));}
      catch(error) {return error.message;}
    }
    obj.name = name;
    obj.reviewHours=minimum;
    if (isNew) {
      state.batches.push(obj);
      changeBatch(state.batches.length-1,page === "recipe" ? "recipe" : "dryer");
    } else {persist(); dialog.close(); render();}
  });
  const hours=$("#modal [name=reviewHours]");
  refreshFinish();
  const finish=$("#modal [data-do=finish]");
  if (finish && hours) hours.form.addEventListener("input",()=>{finish.hidden=true;});
  if (hours && obj.start && obj.reviewHours) hours.oninput=()=>{
    $("#reduceMinimum").hidden=Model.read(hours.value,0.1,9999,1)>=obj.reviewHours;
    $("#reduceMinimum input").checked=false;
  };
}
function batches() {
  modal("Batches",`<div class="batchlist">${state.batches.map((item,i)=>{
    const t = Model.totals(item);
    return `<button data-batch="${i}" class="${i === state.current ? "active":""}">
      <div><strong>${html(item.name)}</strong><small>${dateText(item.start??item.created)} · ${t.count}/${Model.capacity(item.layout)} hooks · ${Model.keep(item)}% remaining</small></div>
      <span>${item.stoppedEarly?"Stopped early":item.end ? "Finished" : item.start ? "Drying" : "Prep"} ${icon(i===state.current?"Check":"ChevronRight",16)}</span></button>`;
  }).reverse().join("")}</div>
  <div class="row"><button class="link" data-do="backups">${icon("Database",16)}Backups</button><button class="primary" data-do="new">${icon("Plus")}New batch</button></div>`);
}
function backups() {
  modal("Local data",`<p>${native ? "Your Windows profile holds batches.json and the previous save, batches.json.bak." : "Your batches live in this browser on this device. Moving the HTML file or clearing browser data may hide or erase them."} Export a backup to keep a separate copy or transfer batches between versions.</p>
    ${native?`<div class="dataFolder"><code>%LOCALAPPDATA%\\Biltong Timer</code>
      <button data-do="openFolder" class="link">${icon("FolderOpen",16)}Open data folder</button></div>`:""}
    <button class="primary full" data-do="export">${icon("Download")}Export all batches and recipes</button>
    <button class="outline full" data-do="import">${icon("Upload")}Restore from backup</button>
    <button class="link full" data-do="licenses">Biltong Timer 1.11 · Licences</button>`);
}
function exportData() {
  const json = JSON.stringify(state,null,2);
  if (native) window.chrome.webview.postMessage("export:" + json);
  else {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([json],{type:"application/json"}));
    a.download = "Biltong Timer "+local(Date.now()).slice(0,10)+".json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  dialog.close();
}
$("#restore").onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  try {
    const data = Model.validate(JSON.parse(await file.text()));
    confirmChange("Restore backup?",`Replace local batches and saved recipes with this backup? It contains ${data.batches.length} batches and ${data.recipes.length} saved recipes. Export your current data first to keep a copy.`,"Replace data",()=>{
      state = data;
      blocked = false;
      syncHookAlerts(true);
      changeBatch(data.current);
    });
  } catch {modal("Backup unavailable","<p>Choose a valid Biltong Timer JSON backup. Your batches haven’t been changed.</p>");}
};

const actions = {
  close:()=>dialog.close(), new:()=>editBatch(true), edit:()=>editBatch(false), history:batches,
  backups, export:exportData, import:()=>$("#restore").click(),
  openFolder:()=>{if(native) {dialog.close();window.chrome.webview.postMessage("open-folder");}},
  licenses:()=>modal("Licences","<pre>"+html($("#credits").content.textContent)+"</pre>"),
  finish:finishBatch,
  minimum:()=>{editBatch(false);$("#modal [name=reviewHours]")?.focus();},
  stopEarly:()=>{
    confirmChange("Record an early stop?","This will lock the record as Stopped early. The batch will not be marked finished. You can reopen the record later.","Stop early",()=>{
      Model.closeBatch(b,true);
      persist();render();
    });
    $("#modal .buttons [data-do=close]").focus();
  },
};
document.addEventListener("click", e=>{
  const el = e.target.closest("button");
  if (!el || el.disabled) return;
  const d = el.dataset;
  if (d.page) navigate(d.page);
  if (d.do) actions[d.do]();
  if (d.reading !== undefined) editReading(Number(d.reading),true);
  if (d.batch !== undefined) changeBatch(Number(d.batch));
  if (d.hook) selectHook(d.hook);
  if (d.view) {view=d.view; rack();}
});
$$("[data-icon]").forEach(i=>i.outerHTML=icon(i.dataset.icon));
$$("a").forEach(a=>{a.target="_blank";a.rel="noopener noreferrer";a.insertAdjacentHTML("beforeend",icon("ExternalLink",15));});
function refreshClocks() {
  tick();
  if (page==="dryer" && b.reviewHours && !b.end) refreshDryingTime();
}
setInterval(refreshClocks,10000);
document.addEventListener("visibilitychange",()=>{if (!document.hidden) refreshClocks();});
