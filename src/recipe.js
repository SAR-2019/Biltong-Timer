function recipe() {
  const r = b.recipe;
  const field = (name,label,unit,value,help) => `<div class="ingredient">
    <label for="${name}">${label}</label>
    <div class="field"><input id="${name}" inputmode="decimal" value="${value}" autocomplete="off" maxlength="12" placeholder="0">${unit}</div>
    <small>${help}</small><div class="error" id="${name}Error" role="alert"></div></div>`;
  $("#recipe").innerHTML = `<article class="card">
    <h2>${icon("Scale",22)}Marinade calculator</h2>
    <div class="recipeTools">
      <button class="outline" data-do="library">${icon("BookMarked",17)}Saved recipes (${state.recipes.length})</button>
      <button class="link" data-do="saveRecipe">${icon("Save",16)}Save recipe</button>
    </div>
    <p>Slice the silverside evenly, about 1.5–2 cm thick. Tare the tub and weigh all the raw strips before seasoning.</p>
    <fieldset ${b.end?"disabled":""}>
      ${field("raw","Raw beef weight",`<select id="unit" aria-label="Weight unit"><option>g</option><option>kg</option></select>`,
       r.raw===null?"":(r.unit==="kg"?Number((r.raw/1000).toFixed(4)):r.raw),"Exclude the tub and marinade.")}
      ${field("salt","Total salt by raw beef weight","<span>%</span>",r.salt,
        "Includes salt supplied by Cure #1. The 2% recipe floor cannot guarantee safety.")}
      <div class="cureRow">
        <label class="check"><input type="checkbox" id="useCure" ${r.cure?"checked":""}>Include Cure #1</label>
        ${r.cure?`<button class="link" data-do="blend">${r.cure.rate}% · Edit blend ${icon("Pencil",13)}</button>`:""}
      </div>
      ${r.cure?`<small>${html(r.cure.name||"Cure #1")} · ${r.cure.nitrite}% sodium nitrite · ${r.cure.salt}% salt</small>`:""}
      ${field("vinegar","Vinegar per kilogram","<span>mL/kg</span>",r.vinegar,
        "Use food vinegar labelled 5% acidity. More liquid changes the salt concentration.")}
      <div class="presets">
        <button class="outline" data-do="v150">150 mL/kg</button>
        <button class="outline" data-do="v250">250 mL/kg</button>
      </div>
      <label class="check"><input id="spices" type="checkbox" ${r.spices?"checked":""}>Include coriander and black pepper</label>
      <div class="baseSpices" ${r.spices?"":"hidden"}>
        ${field("coriander","Coriander seed","<span>g/kg</span>",r.coriander,"")}
        ${field("pepper","Black pepper","<span>g/kg</span>",r.pepper,"")}
      </div>
    </fieldset>
  </article>
  <div class="side">
    <article class="card" id="ingredients"></article>
    <article class="card processCard">
      <div class="row"><h3>Process minimum</h3><button class="link" data-do="process" ${b.end?"disabled":""}>${r.process?r.process.hours+" h · Edit":"Set with evidence"}</button></div>
      <small id="processNote"></small>
    </article>
    <article class="card extras"><fieldset ${b.end?"disabled":""}>
      <div class="extraHead"><h3>Extra ingredients</h3>
        <button type="button" class="link" data-do="addIngredient">${icon("Plus",16)}Add ingredient</button>
      </div>
      ${r.extras.map((e,i)=>`<div class="extraRow"><span>${html(e.name)}</span><b>${num(e.amount)} ${e.unit}/kg</b>
        <button class="square" data-extra="${i}" aria-label="Edit ${html(e.name)}">${icon("Pencil",15)}</button></div>`).join("") ||
        "<small>Optional seasonings or liquids per kg of raw beef.</small>"}
    </fieldset></article>
    <article class="card" id="marinade">
      <div class="row"><h2>${icon("Timer",22)}Marinade timer</h2><span class="badge reached">${icon("Snowflake",15)}≤ 4 °C</span></div>
      <p>The ${r.hours}-hour fridge reminder is for flavour. Extra vinegar doesn’t justify a shorter time. Follow your tested method for safety.</p>
      ${r.since ? `<div id="reminder"></div>` : ""}
      ${!b.start && !r.stopped ? `<button data-do="timer" class="primary full">${icon(r.since?"Pencil":"Play",17)}${r.since?"Edit timer":"Set timer · "+r.hours+" h"}</button>` : ""}
      ${r.since && !r.stopped ? '<button class="link full" data-do="stop">Stop timer</button>' : ""}
      ${!b.start && r.stopped ? '<button class="link full" data-do="timer">Set another timer</button>' : ""}
      ${b.start && !r.since ? '<small>This batch has already started drying.</small>' : ""}
    </article>
  </div>
  <div class="note caution">
    ${icon("CircleAlert",20)}<div><strong>Safety unverified.</strong> Use a validated process for the exact formulation, equipment and strip thickness. Refrigeration cannot replace pathogen reduction. <button class="link" data-page="guide">See the guide</button></div>
  </div>`;
  $("#unit").value = r.unit;
  $("#unit").onchange = e=>{
    const kg = e.target.value === "kg";
    if ($("#raw").value.trim() && $("#rawError").textContent) {e.target.value=r.unit;$("#raw").focus();return;}
    r.unit = e.target.value;
    $("#raw").value = r.raw===null ? "" : kg?Number((r.raw/1000).toFixed(4)):r.raw;
    ingredients();
  };
  for (const el of $$("#recipe input")) el.oninput = ()=>ingredients();
  $("#useCure").oninput=e=>{
    if (e.target.checked) { e.target.checked=false;editBlend(); }
    else {r.cure=null;persist();recipe();}
  };
  ingredients(false);
}
function ingredients(save=true) {
  const r = b.recipe, kg = r.unit==="kg";
  const raw = Model.read($("#raw").value,kg ? 0.01 : 10,kg ? 100 : 100000,kg ? 4 : 1);
  const salt = Model.read($("#salt").value,2,5,2);
  const vinegar = Model.read($("#vinegar").value,1,1000);
  const spices=$("#spices").checked;
  $(".baseSpices").hidden=!spices;
  const coriander=spices?Model.read($("#coriander").value,0.01,1000,2):r.coriander;
  const pepper=spices?Model.read($("#pepper").value,0.01,1000,2):r.pepper;
  const blank = !$("#raw").value.trim();
  function error(name,message) {
    $("#"+name+"Error").textContent = message;
    $("#"+name).setAttribute("aria-invalid",!!message);
  }
  error("raw",raw===null && !blank ? (kg?"Enter 0.01–100 kg, up to four decimals.":"Enter 10–100,000 g, up to one decimal."):"");
  error("salt",salt===null?"Enter 2–5% salt, up to two decimals.":"");
  error("vinegar",vinegar===null?"Enter 1–1,000 mL/kg in whole numbers.":"");
  error("coriander",coriander===null?"Use 0.01–1,000 g/kg.":"");
  error("pepper",pepper===null?"Use 0.01–1,000 g/kg.":"");
  const valid = (blank || raw!==null) && vinegar!==null && salt!==null && coriander!==null && pepper!==null;
  for (const el of $$('#recipe [data-do="saveRecipe"],#recipe [data-do="addIngredient"],#recipe [data-extra],#useCure,#recipe [data-do=blend],#recipe [data-do=process]')) el.disabled=!valid || (!!b.end && !el.matches("[data-do=saveRecipe]"));
  if (valid) {
    Object.assign(r,{raw:blank ? null : kg ? Math.round(raw*10000)/10 : raw,salt,vinegar,spices,coriander,pepper});
    if (save) persist();
  }
  const q = valid ? Model.quantities(r) : null;
  $("#processNote").textContent=r.process ? (r.process.method===Model.method(r)?r.process.reference:"Recipe changed · Review the process evidence before finishing.") :
    "Optional. Enter a validated recipe minimum separately from the review checkpoint.";
  for (const v of [150,250]) $('[data-do="v'+v+'"]').setAttribute("aria-pressed",v===vinegar);
  if ($('[data-do="timer"]')) $('[data-do="timer"]').disabled = !q;
  const line = (label,value,unit="g",minimum="0.1") => `<div class="row"><span>${html(label)}</span><strong>${value==null?"—":value===0?"&lt;"+minimum:precise(value)} ${unit}</strong></div>`;
  const source=state.recipes.find(item=>item.name===r.name);
  const modified=!b.end && source && JSON.stringify(Model.formula(source))!==JSON.stringify(Model.formula(r));
  $("#ingredients").innerHTML = `<h2>${icon("CookingPot",22)}Your marinade</h2>
    ${r.name?`<div class="recipeName">${html(r.name)}${modified?" · Edited":""}</div>`:""}
    <p>${!valid ? "Check the highlighted inputs. Only valid settings are saved." : q ? "For "+num(r.raw)+" g of raw silverside" : "Enter the raw weight to calculate your quantities."}</p>
    ${line("Plain salt",q?.salt)}
    ${r.cure?line("Cure #1 premix",q?.cure,"g","0.0001")+`<div class="cureBreakdown">
      ${q?`<b>${precise(q.totalSalt)} g total salt</b> · includes ${precise(q.saltFromCure)} g from Cure #1.<br>`:""}
      ${Model.cureFigures(r.cure).perKg} g premix/kg · ${Model.cureFigures(r.cure).nitriteMgKg} mg sodium nitrite added/kg raw beef. Follow your exact packet and validated method. Do not add the salt contribution again.</div>`:""}
    ${line("Vinegar · 5% acidity",q?.vinegar,"mL")}
    ${$("#spices").checked ? line("Crushed coriander seed",q?.coriander)+line("Cracked black pepper",q?.pepper):""}
    ${r.extras.map(e=>line(e.name,q?Model.scaled(r.raw,e.amount):null,e.unit,"0.01")).join("")}
    ${r.extras.length?"<small>Salt in other seasonings and sauces is excluded. Check for duplicate ingredients, especially curing salts.</small>":""}
    <small>Cover and refrigerate. Discard the used marinade.</small>`;
}
function editIngredient(index) {
  if (b.end) return;
  const r=b.recipe, entry=r.extras[index];
  modal(entry?"Edit ingredient":"Add ingredient",`<form id="ingredientForm">
    <label>Ingredient name<input name="ingredient" maxlength="60" required autocomplete="off" placeholder="e.g. Smoked paprika" value="${html(entry?.name??"")}"></label>
    <label for="amount">Amount per kilogram of raw beef</label>
    <div class="field"><input id="amount" aria-label="Amount per kilogram" name="amount" required inputmode="decimal" autocomplete="off" placeholder="0" value="${entry?.amount??""}">
      <select aria-label="Ingredient unit" name="extraUnit"><option value="g">g/kg</option><option value="mL" ${entry?.unit==="mL"?"selected":""}>mL/kg</option></select></div>
    <small id="extraPreview"></small>
    ${controls(entry?"Save changes":"Add ingredient")}</form>
    ${entry?`<button class="link red full" id="removeIngredient">${icon("Trash2",16)}Remove ingredient</button>`:""}`,form=>{
    const name=form.get("ingredient").trim(), amount=Model.read(form.get("amount"),0.01,1000,2);
    if (!name) return "Enter an ingredient name.";
    if (amount===null) return "Use 0.01–1,000 per kg with up to two decimals.";
    if (r.extras.some((e,i)=>i!==index && e.name.toLowerCase()===name.toLowerCase())) return "This ingredient is already listed. Edit its amount instead.";
    r.extras[index]={name,amount,unit:form.get("extraUnit")};
    persist();dialog.close();recipe();
  });
  const form=$("#ingredientForm");
  form.oninput=()=>{
    const amount=Model.read(form.elements.amount.value,0.01,1000,2);
    $("#extraPreview").textContent=r.raw && amount ?
      `${Model.scaled(r.raw,amount)===0?"<0.01":num(Model.scaled(r.raw,amount))} ${form.elements.extraUnit.value} for ${num(r.raw)} g of beef` :
      "The calculator scales this amount to the raw weight in each batch.";
  };
  form.oninput();
  if (entry) $("#removeIngredient").onclick=()=>confirmChange("Remove "+entry.name+"?",
    "Only this batch will change. Your saved recipes stay as they are.","Remove",()=>{r.extras.splice(index,1);persist();recipe();});
}
function saveRecipe() {
  const r=b.recipe;
  modal("Save recipe",`<form id="saveRecipeForm">
    <label>Recipe name<input required name="recipeName" autocomplete="off" maxlength="60" value="${html(r.name)}" placeholder="e.g. Sunday silverside"></label>
    <p>Save the salt target, Cure #1 settings, vinegar, seasonings, extra ingredients, reminder duration and process reference. Each batch keeps its own beef weight and times.</p>
    ${controls("Save recipe")}</form>`,form=>{
    const name=form.get("recipeName").trim();
    if (!name) return "Give your recipe a name.";
    const exists=state.recipes.some(item=>item.name.toLowerCase()===name.toLowerCase());
    const save=()=>{
      Model.saveRecipe(state,b,name,exists);
      persist();dialog.close();recipe();flash("Recipe saved · "+name);
    };
    if (exists) confirmChange("Replace "+name+"?","This updates your saved recipe. Other batches keep their ingredients.","Replace recipe",save,false);
    else save();
  });
}
function library() {
  const list=[Model.formula(),...state.recipes];
  modal("Saved recipes",`<form id="libraryForm">
    <label>Choose a recipe<select id="recipeChoice">${list.map((r,i)=>`<option value="${i}">${html(r.name||"Original base · built in")}</option>`).join("")}</select></label>
    <div id="recipeDetails"></div>
    <p>${b.end?"Open a new batch to use a recipe.":"Use this recipe to replace the ingredients in "+html(b.name)+". The raw beef weight and any existing timer stay the same."}</p>
    ${b.end?"":controls("Use recipe")}</form>
    <button class="link red full" id="deleteRecipe">${icon("Trash2",16)}Delete saved recipe</button>`,()=>{
    if (b.end) return;
    Model.applyRecipe(b,list[choice.value]);
    persist();dialog.close();recipe();flash("Recipe applied");
  });
  const choice=$("#recipeChoice");
  const current=list.findIndex(item=>item.name && item.name===b.recipe.name);
  choice.value=String(current<0?list.length-1:current);
  choice.onchange=()=>{
    const r=list[choice.value];
    $("#recipeDetails").innerHTML=`<strong>${r.salt}% salt · ${r.vinegar} mL/kg vinegar · ${r.hours} h</strong>
      ${r.cure?`<div>Cure #1 · ${html(r.cure.name)} ${r.cure.rate}% of beef · ${r.cure.nitrite}% nitrite · ${r.cure.salt}% salt. Recheck the packet before use.</div>`:""}
      ${r.process?`<div>Process minimum · ${r.process.hours} h · ${html(r.process.reference)}</div>`:""}
      ${r.spices?`<div>Coriander ${r.coriander} g/kg · Black pepper ${r.pepper} g/kg</div>`:""}
      ${r.extras.map(e=>`<div>${html(e.name)} · ${num(e.amount)} ${e.unit}/kg</div>`).join("")}`;
    $("#deleteRecipe").hidden=choice.value==="0";
  };
  choice.onchange();
  $("#deleteRecipe").onclick=()=>{
    const i=Number(choice.value)-1;
    confirmChange("Delete "+state.recipes[i].name+"?","This removes the saved recipe. Existing batches keep their ingredients.","Delete recipe",()=>{
      state.recipes.splice(i,1);persist();recipe();flash("Recipe deleted");
    });
  };
}
$("#recipe").addEventListener("click",e=>{
  const el=e.target.closest("[data-extra]");
  if (el && !el.matches(":disabled")) editIngredient(Number(el.dataset.extra));
});
function timer() {
  const r = b.recipe, running = r.since && !r.stopped;
  modal("Marinade timer",`<form>
    <label>Started in the fridge<input required name="since" type="datetime-local" max="${local(Date.now())}" value="${local(running?r.since:Date.now())}"></label>
    <label>Check after (hours)<input name="hours" type="number" required min="1" max="24" step="1" value="${r.hours}"></label>
    <p>Keep at 4 °C or colder. This reminder appears in the app. The clock keeps counting while closed. Saving the first hook stops the marinade timer.</p>
    ${controls(running?"Update timer":"Start timer")}</form>`,form=>{
    const since = new Date(form.get("since")).getTime();
    if (!(since>0 && since<=Date.now())) return "Choose a past or current start time.";
    Object.assign(r,{since,hours:Number(form.get("hours")),stopped:null});
    persist();dialog.close();render();
  });
}
function preset(n) {$("#vinegar").value = n;ingredients();}
Object.assign(actions,{
  addIngredient:()=>editIngredient(b.recipe.extras.length),saveRecipe,library,
  v150:()=>preset(150), v250:()=>preset(250), timer,
  stop:()=>confirmChange("Stop marinade timer?","This records the time spent in the marinade. The drying timer starts with the first hook.","Stop timer",()=>{
    b.recipe.stopped=Date.now();persist();render();
  },false),
});
render();
