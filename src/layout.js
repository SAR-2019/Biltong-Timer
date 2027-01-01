function layoutOptions() {
  const initial = b.end ? state.defaultLayout : b.layout;
  const cabinet = b.end ? state.defaultCabinet : b.cabinet;
  const initialWeight=b.end?state.defaultHookWeight:b.hookWeight;
  let layout = Model.copyLayout(initial);
  const toggle=(id,label)=>`<label class="check switch"><input type="checkbox" role="switch" id="${id}" ${state[id]?"checked":""}>${label}</label>`;
  const setpoint=(id,label,key,unit)=>`<div class="optionRow">
    ${toggle(id,label)}
    <span class="field"><input id="${key}" aria-label="Cabinet ${label.toLowerCase()} setpoint (${unit})"
      inputmode="decimal" autocomplete="off" placeholder="—" value="${cabinet[key]??""}"><span>${unit}</span></span>
  </div>`;
  const number = (id,label,max,value) => `<label>${label}
    <input type="number" inputmode="numeric" min="1" max="${max}" step="1" required id="${id}" value="${value}">
  </label>`;
  modal("Dryer options",`<form id="layoutForm" novalidate>
    <div class="seg optionPages" role="group" aria-label="Options sections">
      <button type="button" aria-controls="cabinetPanel" aria-pressed="true">Cabinet</button>
      <button type="button" aria-controls="layoutPanel" aria-pressed="false">Hook layout</button>
      <button type="button" aria-controls="defaultsPanel" aria-pressed="false">Defaults</button>
    </div>
    <section id="cabinetPanel">
      <div class="optionRow hookSetting">
        <label for="hookWeight">Hook weight</label>
        <span class="field"><input id="hookWeight" inputmode="decimal" autocomplete="off" required
          aria-describedby="hookWeightNote" value="${initialWeight/10}"><span>g</span></span>
      </div>
      <small id="hookWeightNote">Weigh one empty hook. Changes apply to ${b.end?"new batches":"this batch and new batches"}. Saved readings keep their original hook weight.</small>
      <h3>Cabinet setpoints</h3>
      <p>${b.end?"This batch is finished. Set the controls for new batches here.":"Enter the settings on your cabinet once for this batch and new batches."} Actual conditions may differ.</p>
      ${setpoint("temperatureEnabled","Temperature","temperatureC","°C")}
      ${setpoint("humidityEnabled","Humidity","humidityPct","% RH")}
      <div class="optionRow">${toggle("meterEnabled","Water activity meter")}<span>Per piece</span></div>
      <small>These switches apply across the app. Turning a setpoint off hides it from the dryer and exports. Saved readings stay in history and exports.</small>
      ${native?`<h3>Windows notifications</h3>
      <div class="optionRow">${toggle("hookAlertsEnabled","When a hook turns green")}
        <button type="button" class="link" id="testHookAlert">Send test</button>
      </div>
      <small id="alertHelp" role="status">Applies to all drying batches. Keep Biltong Timer open or minimised to get alerts.</small>`:""}
    </section>
    <section id="layoutPanel" hidden>
    <label>Apply layout to<select id="scope">
      ${b.end?"":`<option value="both">This batch and new batches</option>
      <option value="current">This batch only</option>`}
      <option value="future">New batches only</option>
    </select></label>
    ${b.end ? "<small>This batch is finished. Reopen it to change its layout.</small>" : ""}
    <div class="dimensions">
      ${number("columns","Columns",Model.maxColumns,layout.columns)}
      ${number("rows","Rows",Model.maxRows,layout.rows)}
      ${number("totalHooks","Total hooks",layout.columns*layout.rows,Model.capacity(layout))}
    </div>
    <p>Columns run left to right. Rows run from back to front. Set a total for even spacing, or tap positions to add or remove hooks.</p>
    <div id="layoutPreview"><div id="layoutGrid"></div></div>
    <div class="row previewFooter"><small id="summary" aria-live="polite"></small>
      <button type="button" class="link" id="resetLayout">Reset to 3 × 5</button></div>
    </section>
    <section id="defaultsPanel" hidden>
      <label>Earliest review for new batches (hours)<input inputmode="decimal" id="defaultReviewHours" value="${state.defaultReviewHours}"></label>
      <small>48 h is a review checkpoint only. Change the current batch under Drying target.</small>
      <h3>Default Cure #1 blend</h3>
      <small>Optional. New batches start with Cure #1 off. When you enable it in Recipe, review these values or override them for that batch.</small>
      ${cureFields(state.defaultCure)}
      <button type="button" class="link" id="clearBlend">Clear blend default</button>
    </section>
    ${controls("Save options")}</form>`,()=>{
      if (!check()) return;
      state.defaultReviewHours=Model.read($("#defaultReviewHours").value,0.1,9999,1);
      state.defaultCure=readCure(true);
      const useLayout=modified || scope.value!== (b.end?"future":"both");
      if (useLayout && scope.value!=="future") {
        Model.setLayout(b,layout);
        if (!Model.positions(b).includes(selected)) selected=firstHook();
      }
      if (useLayout && scope.value!=="current") state.defaultLayout=Model.copyLayout(layout);
      const values=readCabinet();
      for (const [id,key] of options) {
        const enabled=$("#"+id).checked;
        state[id]=enabled;
        if (enabled && (values[key]!==cabinet[key] || edited.has(key))) {
          cabinet[key]=values[key];
          state.defaultCabinet[key]=values[key];
        }
      }
      state.meterEnabled=$("#meterEnabled").checked;
      if (native) state.hookAlertsEnabled=$("#hookAlertsEnabled").checked;
      const weight=Model.parseHookWeight($("#hookWeight").value);
      if (weight!==initialWeight || edited.has("hookWeight")) {
        state.defaultHookWeight=weight;
        if (!b.end) b.hookWeight=weight;
      }
      dialog.close();
      persist();
      render();
      flash(useLayout ? `${Model.capacity(layout)} hooks · ${scope.value==="future"?"Saved for new batches":"Layout saved"}` : "Options saved");
    });
  const scope = $("#scope"), columns=$("#columns"), rows=$("#rows"), total=$("#totalHooks");
  const grid = $("#layoutGrid"), submit=$("#layoutForm [type=submit]");
  const options=[["temperatureEnabled","temperatureC"],["humidityEnabled","humidityPct"]];
  const edited=new Set();
  if (native) {
    const toggle=$("#hookAlertsEnabled"),test=$("#testHookAlert");
    toggle.onchange=()=>{test.disabled=!toggle.checked;};
    toggle.onchange();
    test.onclick=()=>window.chrome.webview.postMessage("alert-test");
  }
  $("#defaultsPanel").oninput=check;
  $("#clearBlend").onclick=()=>{
    for (const el of $$("#defaultsPanel .cureFields input")) el.value="";
    check();
  };
  $("#hookWeight").oninput=()=>{edited.add("hookWeight");check();};
  const readCabinet=()=>Model.parseCabinet($("#temperatureEnabled").checked ? $("#temperatureC").value : null,
    $("#humidityEnabled").checked ? $("#humidityPct").value : null);
  const tabs=$$(".optionPages button");
  for (const tab of tabs) tab.onclick=()=>{
    for (const button of tabs) {
      button.setAttribute("aria-pressed",button===tab);
      $("#"+button.getAttribute("aria-controls")).hidden=button!==tab;
    }
  };
  for (const [id,key] of options) {
    const toggle=$("#"+id), field=$("#"+key);
    const sync=()=>{
      field.disabled=!toggle.checked;
      field.parentElement.hidden=!toggle.checked;
    };
    sync();
    toggle.onchange=()=>{sync();check();};
    field.oninput=()=>{edited.add(key);check();};
  }
  const protectedIds = [...new Set([...Object.keys(b.hooks),...Object.keys(drafts)])];
  const reserved = () => scope.value==="future" ? [] : protectedIds;
  let modified=false;
  function problem(message) {
    $("#formError").textContent=message;
    submit.disabled=!!message;
    return !message;
  }
  function check() {
    if (Model.read($("#defaultReviewHours").value,0.1,9999,1)==null) return problem("Under Defaults, enter a review time of 0.1–9,999 hours.");
    try {readCure(true);}
    catch (err) {return problem("Defaults · "+err.message);}
    const badWeight=Model.parseHookWeight($("#hookWeight").value)===null;
    $("#hookWeight").setAttribute("aria-invalid",badWeight);
    if (badWeight) return problem("Under Cabinet, enter a hook weight from 0.1 to 999.9 g with up to one decimal.");
    try {readCabinet();}
    catch (error) {return problem(error.message);}
    if (!columns.validity.valid || !rows.validity.valid)
      return problem(`Use 1–${Model.maxColumns} columns and 1–${Model.maxRows} rows.`);
    if (!total.validity.valid) return problem(`Choose 1–${total.max} hooks for this grid.`);
    const available = new Set(Model.enabled(layout));
    const missing=reserved().filter(id=>!available.has(id));
    if (missing.length) return problem(`This would hide ${missing.slice(0,5).join(", ")}${missing.length>5?" and more":""}. Keep these positions or choose “New batches only”.`);
    if (Number(total.value)<reserved().length)
      return problem(`Keep at least ${reserved().length} hooks to include all recorded positions.`);
    if (total.valueAsNumber!==available.size) return problem("Re-enter the hook total to refresh the layout.");
    return problem("");
  }
  function paint() {
    const required=new Set(reserved()), off=new Set(layout.disabled);
    grid.style.setProperty("--cols",layout.columns);
    grid.style.setProperty("--rows",layout.rows);
    grid.innerHTML=Model.cells(layout).map(id=>{
      const fixed=required.has(id) && !off.has(id);
      return `<button type="button" data-cell="${id}" aria-pressed="${!off.has(id)}"
        aria-label="${id}${fixed?" · Already in use":""}" ${fixed?"disabled":""}>${id}</button>`;
    }).join("");
    $("#summary").textContent=`${Model.capacity(layout)} of ${layout.columns*layout.rows} positions${required.size?" · "+required.size+" in use":""}`;
    check();
  }
  function fill(value) {
    layout=Model.copyLayout(value);
    columns.value=layout.columns;
    rows.value=layout.rows;
    total.max=layout.columns*layout.rows;
    total.value=Model.capacity(layout);
    paint();
  }
  function resize() {
    modified=true;
    if (!columns.validity.valid || !rows.validity.valid) return check();
    fill({columns:columns.valueAsNumber,rows:rows.valueAsNumber,disabled:[]});
  }
  columns.oninput=rows.oninput=resize;
  total.oninput=()=>{
    modified=true;
    if (!columns.validity.valid || !rows.validity.valid || !total.validity.valid) return check();
    const ids = new Set(Model.cells(layout));
    const keep=reserved().filter(id=>ids.has(id));
    if (total.valueAsNumber<keep.length) return check();
    layout=Model.distribute(layout.columns,layout.rows,total.valueAsNumber,keep);
    paint();
  };
  grid.onclick=e=>{
    const cell=e.target.closest("[data-cell]");
    if (!cell || cell.disabled || !columns.validity.valid || !rows.validity.valid) return;
    const id=cell.dataset.cell;
    const off=new Set(layout.disabled);
    if (!off.delete(id)) {
      if (Model.capacity(layout)===1) {
        $("#formError").textContent="Keep at least one hook.";
        return;
      }
      off.add(id);
    }
    layout.disabled=[...off];
    modified=true;
    total.value=Model.capacity(layout);
    paint();
    grid.querySelector('[data-cell="'+id+'"]').focus({preventScroll:true});
  };
  scope.onchange=()=>{
    // Keep any unsaved layout edits when switching scope to resolve a conflict.
    if (!modified) fill(scope.value==="future"?state.defaultLayout:b.layout);
    else if (total.validity.valid && Model.capacity(layout)!==total.valueAsNumber) total.oninput();
    else paint();
  };
  $("#resetLayout").onclick=()=>{modified=true;fill(Model.standard());};
  paint();
}
actions.options=layoutOptions;
