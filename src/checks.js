// Recipe and drying records. None of these checks approves a batch for eating.
const precise=n=>n.toLocaleString("en-AU",{maximumFractionDigits:4});
const reviewLabel="Texture and time targets met - safety unverified";
function cureFields(c) {
  return `<div class="cureFields">
    <label>Blend name<input id="blendName" maxlength="60" placeholder="Brand or product" value="${html(c?.name??"")}"></label>
    <div class="baseSpices">
      <label>Sodium nitrite (%)<input id="blendNitrite" inputmode="decimal" placeholder="From packet" value="${c?.nitrite??""}"></label>
      <label>Salt (%)<input id="blendSalt" inputmode="decimal" placeholder="From packet" value="${c?.salt??""}"></label>
    </div>
    <label>Cure #1 as % of raw beef<input id="blendRate" inputmode="decimal" placeholder="From tested method" value="${c?.rate??""}"></label>
    <small id="blendPreview" aria-live="polite"></small>
  </div>`;
}
function readCure(defaults=false) {
  const name=$("#blendName").value.trim(), rateText=$("#blendRate").value.trim();
  $("#blendPreview").textContent="";
  if (defaults && !name && !rateText && !$("#blendNitrite").value.trim() && !$("#blendSalt").value.trim()) return null;
  const nitrite=Model.read($("#blendNitrite").value,0.001,99.999,3);
  const salt=Model.read($("#blendSalt").value,0.001,99.999,3);
  const rate=Model.read(rateText,0.001,0.999,3);
  const c={name,nitrite,salt,rate};
  if (!Model.validCure({...c,rate:null},true)) throw Error("Use the packet’s salt and sodium nitrite percentages for a premixed Cure #1. Check they total no more than 100%.");
  if (defaults && !rateText) return c;
  if (rate==null) throw Error("Enter the rate as a percentage below 1%, with up to three decimals. Check the units against your method.");
  const {perKg,nitriteMgKg}=Model.cureFigures(c);
  $("#blendPreview").textContent=`${perKg} g blend per kg of raw beef · ${nitriteMgKg} mg sodium nitrite added per kg of raw beef. This does not measure residual nitrite.`;
  return c;
}
function editBlend() {
  if (b.end) return;
  const r=b.recipe;
  modal("Cure #1 · This batch",`<form id="blendForm">
    <p>Check the exact premix and directions for your biltong process. Never substitute pure nitrite or Cure #2. There is no universal 0.25% rate.</p>
    ${cureFields(r.cure??state.defaultCure)}
    <label class="check"><input type="checkbox" id="blendConfirm" required>I checked this blend and rate against the packet and a validated biltong method.</label>
    ${controls("Use in this batch")}</form>`,()=>{
    try {r.cure=readCure();}
    catch(err) {return err.message;}
    dialog.close();persist();recipe();
  });
  const preview=()=>{
    $("#blendConfirm").checked=false;
    try {readCure();$("#formError").textContent="";}
    catch(err) {$("#formError").textContent=err.message;}
  };
  $("#blendForm .cureFields").oninput=preview;
  if (r.cure || state.defaultCure?.rate) preview();
}
function editProcess() {
  if (b.end) return;
  const r=b.recipe, process=r.process;
  modal("Recipe process minimum",`<form id="processForm">
    <p>The ${b.reviewHours} h review checks texture. Only enter a separate minimum if you have supporting evidence for this formulation, strip dimensions, cabinet and operating conditions.</p>
    <label>Minimum active hours<input name="processHours" required inputmode="decimal" value="${process?.hours??""}"></label>
    <label>Validation reference<input name="reference" required maxlength="180" placeholder="Method, version and supporting evidence" value="${html(process?.reference??"")}"></label>
    <label class="check"><input name="evidenceMatch" type="checkbox" required>I checked that the evidence applies to this recipe and dryer.</label>
    <small>The later time controls finishing. The app cannot verify your evidence or confirm pathogen reduction.</small>
    ${controls("Save minimum")}</form>
    ${process?'<button class="link red full" data-do="removeProcess">Remove process minimum</button>':""}`,form=>{
    const hours=Model.read(form.get("processHours"),0.1,9999,1), reference=form.get("reference").trim();
    if (!hours || !reference) return "Enter 0.1–9,999 active hours and the supporting reference.";
    r.process={hours,reference,method:Model.method(r)};
    persist();dialog.close();recipe();
  });
}
function editShelf() {
  const h=b.hooks[selected], c=h.correlation;
  const info=`<p>${html(Model.shelfCheck(b,h,b.end??Date.now()).label)}. The latest measurement takes priority. Water activity below 0.85 is a separate check. Refrigeration cannot replace pathogen reduction.</p>`;
  if (b.end) return modal("Shelf stability · "+selected,info+(h.slice?`<p>Raw slice · ${grams(h.slice.raw)}${h.slice.mm?" · "+h.slice.mm+" mm":""}</p>`:"")+(c?`<p>${html(c.reference)} · ${dateText(c.tested)} · ${c.loss}% loss threshold</p>`:""));
  modal("Shelf stability · "+selected,`<form id="shelfForm">${info}
    <h3>Optional raw measurements</h3>
    <p>Before marinating, record this strip separately if you plan to compare with lab results. Your dryer target always uses the drained starting weight.</p>
    <div class="baseSpices">
      <label>Raw slice (g)<input name="sliceGrams" inputmode="decimal" value="${h.slice?h.slice.raw/10:""}"></label>
      <label>Thickness (mm)<input name="sliceMm" inputmode="decimal" value="${h.slice?.mm??""}"></label>
    </div>
    <label class="check"><input type="checkbox" name="hasLab" ${c?"checked":""}>Use a validated lab correlation</label>
    <fieldset id="labEvidence">
    <small>Revalidate annually and whenever the recipe or process changes.</small>
    <label>Lab loss threshold for aw below 0.85 (%)<input name="labLoss" required inputmode="decimal" value="${c?.loss??""}"></label>
    <label>Lab test date<input type="date" name="labDate" required max="${local(Date.now()).slice(0,10)}" value="${c?local(c.tested).slice(0,10):""}"></label>
    <label>Lab report reference<input name="reference" required maxlength="180" value="${html(c?.reference??"")}"></label>
    <label class="check"><input name="evidenceMatch" type="checkbox" required>I matched the recipe, drying method, raw weight and thickness to the tested sample.</label>
    </fieldset>
    ${controls("Save details")}</form>`,form=>{
    const raw=Model.read(form.get("sliceGrams"),0.1,99999.9,1), mm=Model.read(form.get("sliceMm"),0.1,999,1);
    if ((form.get("sliceGrams").trim() || form.get("sliceMm").trim()) && (!raw || (form.get("sliceMm").trim() && !mm)))
      return "Enter the raw weight in grams and optional thickness in mm, up to one decimal.";
    if (!form.has("hasLab")) {
      delete h.correlation;
      if (raw) h.slice={raw:Math.round(raw*10),mm}; else delete h.slice;
      dialog.close();persist();editor();return;
    }
    const tested=new Date(form.get("labDate")+"T00:00").getTime();
    const record={raw:Math.round(raw*10),mm,loss:Model.read(form.get("labLoss"),0.01,99.99,2),
      tested,reference:form.get("reference").trim(),method:Model.method(b.recipe)};
    if (!Model.validCorrelation(record) || tested>Date.now()) return "Check the slice size, test date, loss threshold and report reference.";
    h.slice={raw:record.raw,mm};
    h.correlation=record;
    dialog.close();persist();editor();
  });
  const lab=$("#shelfForm [name=hasLab]");
  lab.onchange=()=>{$("#labEvidence").hidden=$("#labEvidence").disabled=!lab.checked;};
  lab.onchange();
}
function interruptionLog() {
  const times=Model.interruptions(b,b.end??Date.now()), clock=Model.dryingClock(b);
  const canEdit=!b.end && b.pausedAt==null;
  modal("Drying interruptions",`<p>Batch wall time ${elapsed(clock.wall)} · Active ${elapsed(clock.dried)} · Interrupted ${elapsed(clock.interrupted)}</p>
    ${times.map(([from,to])=>`<p>${stamp(from)} – ${from===b.pausedAt?"Paused":stamp(to)}</p>`).join("")}
    ${b.end?"":`<button class="primary full" data-do="pauseDrying">${canEdit?"Pause now":"Resume now"}</button>`}
    ${canEdit?`<form id="breakForm"><h3>Record a past interruption</h3>
      <label>Stopped<input name="breakStart" type="datetime-local" required min="${local(b.start)}" max="${local(Date.now())}"></label>
      <label>Restarted<input name="breakEnd" type="datetime-local" required min="${local(b.start)}" max="${local(Date.now())}"></label>
      ${controls("Add interruption")}</form>`:""}
    <p>Only active drying counts towards time targets. Consult your process if conditions changed. Extra drying time cannot undo unsafe handling.</p>`,form=>{
    const from=new Date(form.get("breakStart")).getTime();
    try {Model.pauseDrying(b,local(from)===local(b.start)?b.start:from,new Date(form.get("breakEnd")).getTime());}
    catch(err) {return err.message;}
    dialog.close();persist();render();
  });
}
Object.assign(actions,{
  blend:editBlend,process:editProcess,shelf:editShelf,interruptions:interruptionLog,
  pauseDrying:()=>{
    try {if (b.pausedAt!=null) Model.resumeDrying(b); else Model.pauseDrying(b,Date.now());}
    catch(err) {return flash(err.message);}
    dialog.close();persist();render();
  },
  removeProcess:()=>confirmChange("Remove process minimum?","The review checkpoint remains in place. This changes only the current batch.","Remove",()=>{
    b.recipe.process=null;persist();recipe();
  })
});
