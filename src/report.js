/* Both exports describe the same snapshot. The hook weight in a reading is
   the tare actually applied when it was entered, independent of display mode. */
function reportLoss(base,weight) {
  const {loss,percent}=Model.weightChange(base,weight);
  // Keep tiny changes numeric when rounding to one decimal would report zero.
  const magnitude=percent || Number((Math.abs(loss)*100/base).toFixed(4));
  return {loss,percent:loss<0?-magnitude:magnitude};
}
function snapshot(batch,now=Date.now()) {
  const r=batch.recipe, q=Model.quantities(r), t=Model.totals(batch);
  const label = batch.stoppedEarly?"Stopped early":batch.end ? "Finished" : batch.start ? "Drying" : "Preparation";
  const summary=[
    ["Batch",batch.name],["Status",label],["Prepared by",batch.operator],["Lot / supplier",batch.lot],
    ["Exported",now],["Created",batch.created],["Marinade started",r.since],["Marinade stopped",r.stopped],
    ["Drying started",batch.start],["Drying finished",batch.end],["Notes",batch.notes]
  ];
  const settings=[
    ["Columns",batch.layout.columns],["Rows",batch.layout.rows],["Hooks",Model.capacity(batch.layout)],
    ["Loaded",t.count],["At target",t.reached],["Starting meat (g)",t.count?t.start/10:null],
    ["Target meat (g)",t.count?t.goal/10:null],["Weight remaining (%)",Model.keep(batch)],
    ["Weight loss (%)",100-Model.keep(batch)],["Raw beef (g)",r.raw],["Target salt (%)",r.salt],["Plain salt (g)",q?.salt],
    ["Vinegar (mL/kg)",r.vinegar],["Vinegar (mL)",q?.vinegar],["Assumed acidity (%)",5],
    ["Coriander (g)",q?.coriander],["Black pepper (g)",q?.pepper],["Marinade reminder (h)",r.hours],
    ["Excluded positions",batch.layout.disabled.join(", ") || "None"]
  ];
  const {temperatureC,humidityPct}=Model.visibleCabinet(state,batch);
  const cabinet=[["Current hook weight (g)",batch.hookWeight/10]];
  if (batch.reviewHours) {
    const hold=Model.dryingHold(batch,now);
    cabinet.push(["Earliest review (active h)",batch.reviewHours],["Finish minimum (active h)",Model.finishHours(batch)],
      ["Time pending",hold.waiting.join(", ") || "None"],
      ["Removed early",hold.early.join(", ") || "None"]);
  }
  const clock=Model.dryingClock(batch,null,now);
  if (clock) cabinet.push(["Wall time",elapsed(clock.wall)],["Active drying",elapsed(clock.dried)],["Interrupted",elapsed(clock.interrupted)]);
  const breaks=Model.interruptions(batch,now);
  const removed=Model.removals(batch);
  if (removed.length) {
    cabinet.push(["Pieces removed",removed.length],["Removed meat (g)",removed.reduce((sum,h)=>sum+h.logs.at(-1).weight,0)/10]);
  }
  const recipeFields=[];
  if (r.name) recipeFields.push(["Recipe",r.name]);
  if (r.process) recipeFields.push(["Process minimum (active h)",r.process.hours],["Process reference",r.process.reference],
    ["Evidence",r.process.method===Model.method(r)?"User supplied":"Recipe changed · review required"]);
  if (r.cure) recipeFields.push(["Cure #1",r.cure.name||"Premix"],["Cure #1 (% of beef)",r.cure.rate],["Cure #1 (g)",q?.cure],
    ["Salt in blend (%)",r.cure.salt],["Nitrite in blend (%)",r.cure.nitrite],["Salt from blend (g)",q?.saltFromCure],
    ["Total added salt (g)",q?.totalSalt],["Nitrite added (mg/kg raw)",Model.cureFigures(r.cure).nitriteMgKg]);
  if (r.spices) recipeFields.push(["Coriander (g/kg)",r.coriander],["Black pepper (g/kg)",r.pepper]);
  for (const e of r.extras) {
    const total=Model.scaled(r.raw,e.amount);
    recipeFields.push([e.name+" ("+e.unit+"/kg)",e.amount],[e.name+" ("+e.unit+")",total===0?"<0.01":total]);
  }
  if (temperatureC!=null) cabinet.push(["Cabinet temperature setpoint (°C)",temperatureC]);
  if (humidityPct!=null) cabinet.push(["Cabinet humidity setpoint (% RH)",humidityPct]);
  const rows=[],checks=[];
  for (const id of Model.positions(batch)) {
    const p=Model.piece(batch,id);
    if (!p) continue;
    const timing=Model.dryingTime(batch,p,now), c=p.correlation;
    const shelf=Model.shelfCheck(batch,p,batch.end??now);
    checks.push([id,timing?.dried==null?"Unknown":elapsed(timing.dried),p.reached?"Met":"Pending",
      !timing?"Unrecorded":timing.pending?(p.removedAt?"Removed early":"Pending"):"Met",shelf.label]);
    if (p.slice) recipeFields.push([id+" · Raw slice (g)",p.slice.raw/10],[id+" · Thickness (mm)",p.slice.mm]);
    if (c) recipeFields.push([id+" · Lab reference",c.reference],[id+" · Test date",dateText(c.tested)],[id+" · Lab loss threshold (%)",c.loss]);
    for (const {entry,index,time,weight,previous} of Model.history(p)) {
      rows.push({
        id,type:index===-1?"Start":entry.final?(Model.dryingTime(batch,p,time)?.pending?"Removed early":"Removed"):"Weigh-in",time,weight,
        withHook:entry.withHook,tare:Model.tareOf(entry),conditions:entry.conditions,
        reopenedAt:entry.reopenedAt,target:p.goal,
        sinceStart:index===-1?null:reportLoss(p.initial,weight),
        sincePrevious:index===-1?null:reportLoss(previous,weight)
      });
    }
  }
  const recorded=key=>rows.some(l=>l.conditions?.[key]!=null) ||
    batch.changes.some(c=>c.before.conditions?.[key]!=null || c.after?.conditions?.[key]!=null);
  const legacy=[];
  if (recorded("temperatureC")) legacy.push(["temperatureC","Legacy temperature (°C)","Temp °C"]);
  if (recorded("humidityPct")) legacy.push(["humidityPct","Legacy humidity (% RH)","RH %"]);
  const showMeter=state.meterEnabled || recorded("waterActivity");
  return {summary,settings,cabinet,recipeFields,rows,changes:batch.changes,legacy,showMeter,checks,breaks};
}
const checkColumns=["Hook","Active drying","Texture","Time target","Shelf stability evidence"];
const iso=ms=>ms==null?"":new Date(ms).toISOString();
function reportCsv(record) {
  const csvCell = value=>{
    const s=String(value??"");
    // Avoid spreadsheet formulas in user-entered notes and names.
    const prefix=typeof value==="string" && /^[\s\x00-\x1f]*[=+@-]/.test(s) ? "'" : "";
    return '"'+prefix+s.replaceAll('"','""')+'"';
  };
  const headings=["Batch","Section","Item","Value","Hook","Measured UTC","Scale (g)","Tare (g)","Meat (g)",
    "Target meat (g)","Loss since start (g)","Loss since start (%)","Loss since previous (g)","Loss since previous (%)",
    "Action","Changed UTC","Previous scale (g)","Previous tare (g)","Previous meat (g)"];
  const labels=record.legacy.map(([,label])=>label);
  headings.push(...labels,...labels.map(label=>label.replace("Legacy","Previous legacy")));
  if (record.showMeter) headings.push("Water activity (aw)","Previous water activity (aw)");
  if (record.rows.some(l=>l.reopenedAt) || record.changes.some(c=>c.after?.time))
    headings.push("Hook reopened UTC","Corrected removal UTC");
  const legacy=r=>record.legacy.map(([key])=>r?.conditions?.[key]);
  const conditions=(r,previous)=>[...legacy(r),...legacy(previous),
    ...(record.showMeter?[r?.conditions?.waterActivity,previous?.conditions?.waterActivity]:[])];
  const values=r=>r ? [(r.weight+Model.tareOf(r))/10,Model.tareOf(r)/10,r.weight/10] : ["","",""];
  const lossValues=c=>c ? [c.loss/10,c.percent] : ["",""];
  const name=record.summary[0][1];
  const lines=[headings];
  for (const [key,v] of record.summary) lines.push([name,"Batch",key,typeof v==="number"?iso(v):v]);
  for (const [key,v] of record.settings) lines.push([name,"Settings",key,v]);
  for (const [key,v] of [...record.cabinet,...record.recipeFields]) lines.push([name,"Settings",key,v]);
  for (const [start,end] of record.breaks) lines.push([name,"Interruption","From / until UTC",iso(start)+" / "+iso(end)]);
  for (const row of record.checks) for (let i=1;i<row.length;i++)
    lines.push([name,"Check",checkColumns[i],row[i],row[0]]);
  lines.push([name,"Check","Food safety","Unverified. Texture, time and shelf stability do not establish pathogen reduction."]);
  for (const l of record.rows) lines.push([name,"Reading",l.type,"",l.id,iso(l.time),...values(l),l.target/10,
    ...lossValues(l.sinceStart),...lossValues(l.sincePrevious),
    "","","","","",...conditions(l),iso(l.reopenedAt)]);
  for (const c of record.changes) lines.push([name,"Correction",c.start?"Start":c.final?"Removal":"Weigh-in","",c.id,
    iso(c.originalTime),...values(c.after),"",...lossValues(null),...lossValues(null),
    c.action,iso(c.time),...values(c.before),...conditions(c.after,c.before),"",iso(c.after?.time)]);
  return lines.map(row=>headings.map((_,i)=>csvCell(row[i])).join(",")).join("\r\n")+"\r\n";
}
function displayReport(record) {
  const {summary,settings,cabinet,recipeFields,rows,changes,legacy,showMeter,checks,breaks}=record;
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  const time=ms=>ms==null?"Not recorded":new Date(ms).toLocaleString("en-AU",{
    day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false
  });
  const shown=v=>html(v==null || v===""?"Not recorded":v);
  const lossCell=c=>c ? `${grams(c.loss)}\n${c.percent}%` : "-";
  const table=(cols,data)=>`<table><thead><tr>${cols.map(h=>`<th>${html(h)}</th>`).join("")}</tr></thead>
    <tbody>${data.map(row=>`<tr>${row.map(v=>`<td>${shown(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const fields=items=>`<div class="reportFields">${items.map(([k,v])=>
    `<div><span>${html(k)}</span><b>${shown(v)}</b></div>`).join("")}</div>`;
  const changed=r=>r?[`${grams(r.weight+Model.tareOf(r))} ${r.withHook?"with "+grams(Model.tareOf(r))+" hook":"meat only"}`,
    climateText(r.conditions),r.time?time(r.time):""].filter(Boolean).join("\n"):"Deleted";
  $("#report").innerHTML=`<div class="reportTop">BILTONG TIMER &nbsp; / &nbsp; BATCH RECORD <span>${html(summary[1][1])}</span></div>
    <h1>${shown(summary[0][1])}</h1>
    <div class="printMeta">Exported ${time(summary[4][1])} · All times in ${html(zone)}</div>
    ${fields(summary.slice(2,10).filter(([k])=>k!=="Exported").map(([k,v])=>[k,typeof v==="number"?time(v):v]))}
    ${summary[10][1]?`<p class="reportNotes"><b>Notes</b> ${shown(summary[10][1])}</p>`:""}
    <h2>Dryer and target</h2>${fields([...settings.slice(0,9),...cabinet])}
    ${breaks.length?table(["Interruption began","Ended or exported","Duration"],breaks.map(([a,z])=>[time(a),time(z),elapsed(z-a)])):""}
    ${settings.at(-1)[1]!=="None"?`<p>Excluded positions · ${shown(settings.at(-1)[1])}</p>`:""}
    <h2>Recipe settings and calculated quantities</h2>${fields([...settings.slice(9,-1),...recipeFields])}
    <h2>Recorded weights${showMeter?" and water activity":""}</h2>
    <p>Weights in grams. Tare is the hook weight. Targets and loss use meat only. Percentages use the starting or previous weight on that hook. Negative loss means a gain.${legacy.length?" Temperature or RH in this table came from older per-hook entries.":""}${showMeter?" Water activity (aw) is a manual meter reading.":""}</p>
    ${rows.length?table(["Hook","Entry","Recorded","Scale","Tare","Meat","Target","Loss since\nstart","Loss since\nprevious",...legacy.map(([, ,label])=>label),...(showMeter?["aw"]:[])],
      rows.map(l=>[l.id,l.type,time(l.time)+(l.reopenedAt?"\nReopened "+time(l.reopenedAt):""),(l.weight+l.tare)/10,l.tare/10,l.weight/10,l.target/10,
        lossCell(l.sinceStart),lossCell(l.sincePrevious),
        ...legacy.map(([key])=>l.conditions?.[key]??"-"),...(showMeter?[activityText(l.conditions?.waterActivity)]:[])])):"<p>No weights recorded.</p>"}
    ${checks.length?`<div class="reportChecks"><h2>Drying checks · safety unverified</h2>
      <p>Texture and time targets do not establish pathogen reduction. Shelf stability is assessed separately. Refrigeration cannot replace pathogen reduction.</p>
      ${table(checkColumns,checks)}</div>`:""}
    <div class="corrections">
    ${changes.length?"<h2>Reading corrections</h2>"+table(["Hook","Entry","Original time","Changed","Action","Before","After"],changes.map(c=>
      [c.id,c.start?"Start":c.final?"Removal":"Weigh-in",time(c.originalTime),time(c.time),c.action,changed(c.before),changed(c.after)])):
      ""}
    <div class="printFooter">${changes.length?"":"No corrections recorded. "}This report shows saved settings and manual entries at export. Correction tracking began in version 1.1. This record cannot establish food safety or certify compliance.</div></div>`;
}
function exportBatch() {
  modal("Export batch",`<form id="exportForm">
    <p><b>${html(b.name)}</b> · ${Model.totals(b).count} pieces · ${Model.removals(b).length} removed · ${b.changes.length} corrections</p>
    <label>Format<select name="format" id="format">
      <option value="pdf">${native?"PDF report":"Print or save as PDF"}</option>
      <option value="csv">CSV spreadsheet</option>
    </select></label>
    <label>Prepared by<input name="operator" maxlength="100" placeholder="Optional" value="${html(b.operator)}"></label>
    <label>Lot / supplier<input name="lot" maxlength="120" placeholder="Optional" value="${html(b.lot)}"></label>
    <label>Notes<textarea name="notes" rows="3" maxlength="1000" placeholder="Optional observations, temperatures or checks">${html(b.notes)}</textarea></label>
    <small>Export saves these details with this batch. Both formats include the recipe, cabinet settings, readings, corrections and meat loss in grams and percent since the start and the previous weigh-in.</small>
    ${controls("Export batch")}</form>`,form=>{
    for(const key of ["operator","lot","notes"]) b[key]=form.get(key).trim();
    persist();
    const record=snapshot(b), pdf=form.get("format")==="pdf";
    dialog.close();
    if (pdf) displayReport(record);
    if (native) {
      window.chrome.webview.postMessage(pdf?"report-pdf":"report-csv:"+reportCsv(record));
    } else if (pdf) window.print();
    else {
      const a=document.createElement("a");
      a.download="Biltong batch "+(state.current+1)+" "+local(Date.now()).slice(0,10)+".csv";
      a.href=URL.createObjectURL(new Blob(["\uFEFF",reportCsv(record)],{type:"text/csv;charset=utf-8"}));
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }
  });
  $("#format").focus();
}
actions.report=exportBatch;
window.addEventListener("beforeprint",()=>displayReport(snapshot(b)));
