// One flyout serves controls rendered at startup, the changing hook editor and dialogs.
const hints = {
  batchGraph:"Compare drying curves for all loaded hooks. Select hooks to see which pieces are drying fastest and slowest.",
  hookGraph:"See meat weight, percentage lost and drying rate between weigh-ins for this hook.",
  graphWeight:"Plot meat weight in grams. The dashed line shows the target when a single hook is visible.",
  graphLoss:"Compare the percentage of each piece’s starting meat weight lost since hanging.",
  graphRate:"Show grams lost per hour over each interval. A drop in the rate means drying slowed.",
  graphActive:"Exclude pauses and time off the hook from the horizontal axis and drying rates.",
  graphWall:"Include pauses and time off the hook in the time scale and rates.",
  graphAll:"Show all pieces, including those already removed.",
  graphHanging:"Show just the pieces still hanging in the dryer.",
  graphExtremes:"Keep the fastest and slowest hooks in your selection, including any ties. Choose All to bring back the others.",
  graphClear:"Hide all curves so you can pick the hooks to compare. Your records are unchanged.",
  graphToggle:"Show or hide this hook and recalculate the comparison. A red clock marks a reading more than six hours behind the newest one.",
  graphDetail:"Open this hook’s graph. Return to the batch graph to keep your filters.",
  dryer:"See where the strips are hanging, set a target and record weights.",
  recipe:"Scale the marinade to your raw beef, save recipes and set a fridge reminder.",
  guide:"Walk through a first batch, review the calculations and open the references.",
  options:"Set the empty hook weight, choose cabinet and meter fields, or change the hook layout.",
  cabinetInfo:"These are your cabinet settings. Select to change them in Options.",
  history:"Open a previous batch, start a new one or manage backups.",
  new:"Start with an empty dryer. The current batch stays in Batches.",
  edit:"Rename the batch, set its earliest review or correct the batch start time. Existing readings keep their timestamps.",
  minimum:"Change this batch’s earliest review time. Each piece counts active hours. A longer recipe minimum still applies.",
  reviewHours:"Earliest texture review in active hours for this batch. The default 48 hours cannot confirm safety.",
  confirmMinimum:"Confirm the earlier review checkpoint. It cannot reduce the separate recipe minimum.",
  pieceTime:"Active time starts when hung or at a later batch start. Interruptions and time off the hook are excluded. Missing hang times use the batch start.",
  allHooks:"Replace the batch start and all recorded hang times together. Weight measurements and later weigh-in times stay unchanged.",
  hangTime:"When this strip went into the cabinet. Change the batch start first if you hung it earlier.",
  interruptions:"Pause or resume active drying, record an earlier interruption or check wall time.",
  pauseDrying:"Pause or resume this batch’s active drying time for all hanging pieces.",
  breakStart:"When drying stopped for the whole cabinet.",
  breakEnd:"When drying resumed. Only enter time spent outside the required drying conditions.",
  process:"Record an evidence-backed active time for this recipe. Recheck it whenever the recipe changes.",
  processHours:"Enter the minimum active hours for the validated process. The later of this and the review time controls finishing.",
  reference:"Enter the document or laboratory reference supporting this setting. The app cannot verify it.",
  evidenceMatch:"Confirm the evidence applies to your current ingredients, piece dimensions and process.",
  removeProcess:"Remove this batch’s process minimum after confirmation. Saved recipes keep their settings.",
  shelf:"Check the latest measured water activity or record a matching laboratory weight-loss correlation. Neither establishes pathogen reduction.",
  sliceGrams:"Raw weight of this one slice before marinating. Exclude its hook and the tub.",
  sliceMm:"Thickness at slicing, in millimetres. Match the laboratory sample.",
  labLoss:"Loss from raw slice weight demonstrated to give water activity below 0.85 for a comparable slice.",
  labDate:"The correlation needs annual revalidation and review when the process changes.",
  hasLab:"Use a matching lab reference to compare with loss from the raw slice weight. Untick to remove the comparison.",
  waiting:"Orange tick · Texture weight met. More active drying time remains before review or the recipe minimum.",
  earlyRemoval:"Record the actual removal time. This piece will be listed as removed early and excluded from the time check.",
  stopEarly:"Stop a discontinued batch without marking it finished. Its history stays available.",
  finish:()=>finishHint(),
  report:"Export the recipe, readings, removals and corrections. PDF and CSV show meat loss since the start and the previous reading in grams and percent.",
  batchName:"This name identifies the current batch in Batches and on its exports. Use the pencil to change it.",
  batchDate:()=>b.start?"The date drying began. Use the pencil to correct the start time.":"The date this batch was created.",
  clock:()=>b.end?"Total elapsed time from the drying start until you finished this batch.":
    b.start?"Time since drying started. Finishing one piece leaves the batch timer running.":
    "The drying timer starts when you save the first hook. The fridge reminder runs separately.",
  count:"Pieces still hanging, out of the available hook positions. Removed pieces keep their history.",
  totalStart:"Total starting meat weight for all recorded pieces, including those since removed. Hook weights are excluded.",
  totalTarget:"Sum of the individual meat targets. The hook weight is never included in this total.",
  map:"A top-down view with the front at the bottom. Select any hook to add or review a piece.",
  list:"Compare starting, latest and target weights across all positions.",
  weighReminder:"Clocks mark pieces more than six hours behind the newest weight in this batch, or missing a reading time. Starting and final weights count. Only pieces still hanging are flagged.",
  nextBehind:"Select the next hook marked with a clock and enter its weight. You can also choose any hook directly.",
  loadedOnly:"Hide empty positions and removed pieces. Clear the filter to review the full layout.",
  basis:()=>`Displayed weights use ${basis()}. Switch between Meat only and With hook in the hook panel.`,
  empty:"An available position. Select it and save the starting weight after draining the strip.",
  drying:"This position has a starting weight. A new weigh-in tracks progress towards the target.",
  reached:()=>b.reviewHours?"Green tick · Weight reached and the time checkpoint has passed. An orange ! means under 72 active hours. Safety remains unverified.":"The weight target is met. No minimum drying time has been set.",
  caution:"Orange ! · Weight reached and the time checkpoint has passed. This piece has under 72 active hours. The warning clears at 72 hours. Safety remains unverified.",
  removedLegend:"These pieces have a final reading. Select a blue marker for its removal time and history.",
  percent:()=>b.loss?"Enter the percentage you want to lose. At 60% loss, 200 g of meat finishes at 80 g.":
    "Enter the percentage you want to keep. At 60% remaining, 200 g of meat finishes at 120 g.",
  mode:"Choose whether the percentage means weight kept or weight lost. Changing it updates every target in this batch.",
  minus:"Reduce the selected percentage by one point for every piece in this batch.",
  plus:"Increase the selected percentage by one point for every piece in this batch.",
  example:"A 200 g meat example using the current target. Hook weight is excluded.",
  prev:"Go back to the previous hook. When weighing several pieces, the arrows skip removed pieces.",
  next:"Move to the next hook. When weighing several pieces, the arrows skip removed pieces.",
  meat:"Use this when weighing just the meat, or if you zeroed the scale with the empty hook on it.",
  hook:()=>`Weigh the strip and hook together. The app subtracts ${grams(b.hookWeight)} before calculating your meat target. Change this in Options.`,
  grams:()=>`Enter the ${b.hooks[selected]?"current":"starting"} scale reading in grams, up to one decimal. ${b.withHook?"Include the "+grams(b.hookWeight)+" hook.":"Exclude the hook."}`,
  net:"Weight of the meat after subtracting the empty hook.",
  result:()=>b.hooks[selected]?"The change uses the selected comparison. Grams still to lose are always measured against the target. Save to record this weigh-in.":
    "Preview the target scale reading using the current percentage and weighing mode.",
  submit:()=>b.hooks[selected]?"Add a timestamped weigh-in. Earlier entries stay in the history.":
    "Save the starting weight and advance to the next available position in your entry order.",
  order:"Choose all positions or alternate rows for extra spacing. You can still select any empty position.",
  startWeight:"The initial drained strip in the current scale mode. Changing this weight also adjusts its target.",
  latestWeight:"The latest saved weight in the current scale mode. Weigh-ins shows the original scale readings and hook weights.",
  goalWeight:"What the scale should read at the selected target, using the current scale mode.",
  correct:"Correct the first scale reading or its hook weight. The target updates and later readings stay in place.",
  editStart:"Correct this piece’s hang time, starting reading or hook weight, or clear the hook.",
  latest:"Correct the last weigh-in or the final weight and removal time.",
  logs:"Review weigh-ins, removals and weight changes. Use the arrows to sort by time or meat weight.",
  historyChange:()=>lossBasis==="start"?"Meat lost or gained since loading, as grams and a percentage of the starting meat weight.":
    "Meat lost or gained since the previous measurement in time, regardless of how this list is sorted.",
  finishHook:"Enter the actual removal time and weight. Before the time target you must confirm an early removal. Its history stays on the hook.",
  reopenHook:"Resume weighing this piece. The previous removal stays in its history.",
  removed:"This piece is out of the dryer. Its recorded final weight excludes the hook.",
  undo:"Remove the last saved weigh-in after confirmation. Sorting the list does not change which reading is undone.",
  clear:"Remove this hook’s weights after confirmation. To keep the piece’s history on the map, use Finish hook instead.",
  useLatest:"Copy the most recent weight in the selected scale mode. Check the final weight and time before saving.",
  withHook:"Check this only if the scale reading includes the weight of the hook. Leave it off for a tared scale.",
  readingTare:"The empty hook used for this reading only. Changing it corrects the meat weight and leaves the default unchanged.",
  removedAt:"When you took the strip out. You can backdate it as far as the last weigh-in or loading time.",
  finalWeight:"Enter the scale reading when the piece came out. Check whether the hook was on the scale below.",
  initial:"Enter what the scale showed when you loaded this piece, including the hook if checked below.",
  weight:"Correct the scale reading in grams. The amount attributed to the hook is set below.",
  correctionPreview:"Check the meat weight and its target before saving. Both numbers exclude the hook.",
  waterActivity:"Optional reading from a water activity meter for this piece, from 0 to 1. Leave blank if unmeasured.",
  cabinetPanel:"Set the hook weight and choose which cabinet and meter fields to show.",
  layoutPanel:"Change the number of rails, positions and hooks, or switch individual positions on and off.",
  hookWeight:"Weigh one empty hook in grams, up to one decimal. This amount is deducted only when you choose With hook.",
  temperatureEnabled:"Show the cabinet temperature setting on the dryer and batch record. Turning it off keeps saved values.",
  humidityEnabled:"Show a cabinet humidity setting if you use one. Leave it off if unknown.",
  meterEnabled:"Show a manual water activity field for each piece. Turning this off keeps past readings.",
  hookAlertsEnabled:"Get a Windows notification when a hanging piece meets its weight and active time targets. Keep the app open or minimised.",
  testHookAlert:"Send a sample Windows notification without changing your batch or saving options.",
  temperatureC:"Enter the temperature set on the cabinet in °C. It applies to the whole batch.",
  humidityPct:"Enter the relative humidity setting from 0 to 100% RH. Leave blank if unknown.",
  scope:"Choose which batches get the new layout. Use New batches only if an existing piece would lose its position.",
  columns:"Number of vertical rails, labelled A to Z from left to right.",
  rows:"Number of positions on each rail. Row 1 is at the back of the dryer.",
  totalHooks:"Set the physical hook count. Fewer hooks are spread across the rails. For a partial load, leave unused hooks empty.",
  summary:"Enabled positions compared with the complete grid. Positions in use are protected.",
  resetLayout:"Preview the original three rails with five positions each. Save options to apply it.",
  raw:"Tare the tub, then enter the combined raw beef weight before adding marinade.",
  unit:"Switch between grams and kilograms. A valid entered weight is converted automatically.",
  salt:"Total salt per 100 g of raw beef. The premix’s salt is deducted from plain salt. Other sauces or seasonings are excluded.",
  defaultsPanel:"Set the earliest review time for new batches and optional Cure #1 packet details.",
  defaultReviewHours:"Hours until the first texture review in new batches. Existing batches retain their checkpoint.",
  useCure:"Enable only for a checked Cure #1 premix. Untick to return to plain salt.",
  blend:"Check the blend and rate for this batch. This leaves the Options default unchanged.",
  blendName:"Enter the exact commercial Cure #1 product name so you can identify the packet.",
  blendNitrite:"Sodium nitrite percentage of the premix. Do not enter the dosing rate here.",
  blendSalt:"Salt percentage from the packet or manufacturer. Allow for any other ingredients.",
  blendRate:"Cure #1 premix as a percent of raw beef, from a validated method for this product. Check the equivalent g/kg.",
  blendConfirm:"Verify that the product and method specifically cover your biltong and equipment.",
  clearBlend:"Clear the optional premix default. Saved recipes and current batches are unchanged.",
  vinegar:"Millilitres of vinegar per kilogram of raw beef. Adjusting the volume leaves the salt calculation unchanged.",
  v150:"Use 150 mL of vinegar per kilogram of raw beef.",
  v250:"Use 250 mL per kilogram for a more liquid marinade. The fridge reminder stays the same.",
  spices:"Include both base spices. Switch off to leave them out while keeping your extra ingredients.",
  coriander:"Grams of crushed coriander seed per kilogram of raw beef.",
  pepper:"Grams of cracked black pepper per kilogram of raw beef.",
  library:"Preview and apply a saved recipe or return to the built-in base. Your raw beef weight stays in place.",
  saveRecipe:"Name and save these ingredient ratios and reminder duration. Replacing a recipe requires confirmation.",
  addIngredient:"Add a seasoning or liquid in grams or millilitres per kilogram of raw beef.",
  ingredient:"Name this addition so you can identify it in the recipe and batch report.",
  amount:"Amount for one kilogram of beef. For example, 2.5 g/kg gives 5 g for 2 kg of beef.",
  extraUnit:"Choose grams per kilogram for weighed ingredients or millilitres per kilogram for measured liquids.",
  extra:"Quantity per kilogram of raw beef. Use the pencil to change or remove this ingredient.",
  removeIngredient:"Remove this addition from the current batch after confirmation. Saved recipes stay unchanged.",
  recipeChoice:"Select a recipe to preview its amounts per kilogram before using it.",
  recipeName:"Choose a unique name for a new recipe, or use an existing name to update it after confirmation.",
  recipeDetails:"The saved quantities are per kilogram. Applying a recipe scales them to the current raw weight.",
  recipeSource:"The named recipe for this batch. Edited means the current mix differs from the saved copy.",
  deleteRecipe:"Remove this recipe from the library after confirmation. Existing batch records keep their ingredients.",
  quantity:"Total for all the raw beef in this batch. The calculator scales the amount as the beef weight changes.",
  reminder:"Time on the marinade clock. Recording the first hook stops this timer.",
  timer:"Set the fridge start time and reminder duration. Enter the raw meat weight first.",
  stop:"Record the marinade end time now. Loading the first hook also stops the reminder.",
  since:"Use the time you put the batch in the fridge. You can enter an earlier time.",
  hours:"Hours from the fridge start until the reminder appears in the app.",
  name:"Choose a recognisable batch name for the history and report.",
  start:"When you first hung the meat. Choose a time before any recorded weigh-ins.",
  format:"Choose a printable report or a CSV file for a spreadsheet. Use Backups for a restorable copy.",
  operator:"Optional name of the person who prepared the batch. Saved with this record.",
  lot:"Optional supplier, pack reference or meat lot number for tracing this batch.",
  notes:"Optional observations for the report. These are saved with the batch when you export.",
  backups:"View local storage details, save a backup of all batches and recipes, or restore a backup.",
  openFolder:"Open the Windows folder containing your saved batches, recipes and window settings.",
  export:"Save a restorable JSON copy of all batches, recipes and dryer settings.",
  import:"Choose a JSON backup. Restoring it replaces the current batches and recipes after confirmation.",
  licenses:"View the licence notices for the software and icons included with this app.",
  close:"Close this window without applying unsaved changes."
};

const helpSelector="button,input,select,textarea,label,.field,.ingredient,summary,a,[data-help],#clock,#example,#result,#net,#basis,#removedLegend,#reminder,#correctionPreview,#summary,#recipeDetails,.recipeName,.extraRow,.loglist .row,#ingredients .row";
function helpTarget(source) {
  const el=source?.closest?.(helpSelector);
  if (!el) return null;
  if (el.matches("label")) return el.control;
  if (el.matches(".field,.ingredient")) return el.querySelector("input,select");
  return el;
}
function helpMessage(el) {
  const d=el.dataset;
  if (d.compare) return d.compare==="start"?"Compare each meat weight with the starting weight. Hook weight is excluded.":
    "Compare each weight with the measurement immediately before it in time. A new reading uses the latest saved weight.";
  if (d.sort) {
    const reverse=d.sort===historySort && !historyDescending;
    return d.sort==="time" ? (reverse?"Show newest readings first.":"Show oldest readings first.") :
      (reverse?"Show heaviest meat weights first.":"Show lightest meat weights first. Hook weights are excluded.");
  }
  if (d.cell) return el.disabled?d.cell+" is already in use. Keep it or apply the layout to new batches only.":
    `${el.getAttribute("aria-pressed")==="true"?"Remove":"Enable"} ${d.cell} in the layout preview. Save options to apply the change.`;
  if (d.batch!==undefined) return "Open this batch and its saved recipe, weights and history.";
  if (d.reading!==undefined) return "Correct the scale reading, hook weight or optional meter value for this entry.";
  if (d.extra!==undefined) return hints.extra;
  if (el.matches("summary")) return el.parentElement.open?"Collapse this explanation.":"Expand this topic for more detail.";
  if (el.matches("a")) return "Open this reference in your web browser.";
  if (el.matches(".loglist .row")) return "The scale reading includes any hook used at the time. The meat weight always excludes it.";
  if (el.matches("#ingredients .row")) return hints.quantity;
  if (el.matches(".extraRow")) return hints.extra;
  if (el.matches(".recipeName")) return hints.recipeSource;
  if (el.matches("dialog [type=submit]")) {
    const confirmation={
      "Create batch":"Keep the current batch in Batches and start a new, empty dryer with these settings.",
      "Save changes":"Update the batch details and leave recorded weigh-in times unchanged.",
      "Finish batch":"Stop this batch’s clock and lock all weights. You can reopen it later.",
      "Finish anyway":"Record completion before 72 active hours. The weights and drying times stay in the batch record.",
      "Stop early":"Store this as a stopped batch without marking it finished.",
      "Reopen batch":"Resume the original clock and enable editing for this batch.",
      "Reopen hook":"Return this piece to the dryer while retaining its removal in the history.",
      "Undo entry":"Remove only the latest weigh-in. The change will be recorded in the batch report.",
      "Clear hook":"Clear the selected position. This removes its entries from the active hook list.",
      "Start timer":"Start the fridge reminder at the selected time. Loading the first hook stops it.",
      "Update timer":"Use the new start and duration to recalculate the fridge reminder.",
      "Stop timer":"Record the current time as the end of marinating.",
      "Replace data":"Restore the selected backup in place of all current batches and recipes.",
      "Replace recipe":"Update the saved blend without changing other batches.",
      "Delete recipe":hints.deleteRecipe,
      "Remove":hints.removeIngredient
    };
    return ({
      layoutForm:"Save your options and apply the layout to the selected batches.",
      processForm:"Store the documented process time with this recipe.",
      shelfForm:"Save this comparison for the selected hook.",
      breakForm:"Deduct this interruption from active drying for the affected pieces.",
      blendForm:"Apply this blend and subtract its salt contribution from plain salt.",
      correction:"Save this correction and retain the previous reading in the exported change history.",
      removal:"Save the final weight and removal time for this piece. The batch stays open.",
      exportForm:"Save these details with the current batch and export the selected file type.",
      libraryForm:"Apply this mix to the current batch, keeping the raw weight and any existing timer.",
      ingredientForm:"Save this ingredient for the current batch. Use Save recipe to keep the blend for future batches.",
      saveRecipeForm:"Store a reusable copy of the recipe without the batch weight or timestamps."
    })[el.form.id] || confirmation[el.textContent.trim()] || "Confirm this action. Choose Cancel to leave things unchanged.";
  }
  const key=d.help || d.do || d.page || d.view || el.getAttribute("aria-controls") || el.id || el.name;
  const hint=hints[key];
  const message=typeof hint==="function"?hint():hint;
  if (!message) return "";
  return (b.end && el.matches(":disabled") && el.closest("#dryer,#recipe")?"Reopen the batch to edit. ":"")+message;
}

const flyout=$("#tooltip");
let helpTimer, helpOwner, touchStart, touchShown=false, keyboardHelp=false;
function hideTip() {
  clearTimeout(helpTimer);
  if (helpOwner) {
    const ids=(helpOwner.getAttribute("aria-describedby")||"").split(" ").filter(id=>id && id!==flyout.id);
    if (ids.length) helpOwner.setAttribute("aria-describedby",ids.join(" "));
    else helpOwner.removeAttribute("aria-describedby");
  }
  helpOwner=null;
  flyout.hidden=true;
}
function showHelp(el) {
  if (!el.isConnected || !el.getClientRects().length || (dialog.open && !dialog.contains(el))) return;
  const hook=el.hasAttribute("data-hook");
  const message=hook?"":helpMessage(el);
  if (!hook && !message) return;
  helpOwner=el;
  // A modal is in the browser's top layer, above every ordinary z-index.
  const host=el.closest("dialog") || document.body;
  if (flyout.parentElement!==host) host.append(flyout);
  flyout.classList.toggle("helpText",!hook);
  if (hook) hookTip(el,flyout);
  else flyout.textContent=message;
  const anchor=el.closest(".hook")?.querySelector(".disc") || el;
  const rect=anchor.getBoundingClientRect();
  flyout.style.left=flyout.style.top="0px";
  flyout.hidden=false;
  const {offsetWidth:w,offsetHeight:h}=flyout;
  const clamp=(value,size,limit)=>Math.max(6,Math.min(value,limit-size-6));
  flyout.style.left=clamp(rect.left+(rect.width-w)/2,w,innerWidth)+"px";
  flyout.style.top=clamp(rect.top>h+14?rect.top-h-9:rect.bottom+9,h,innerHeight)+"px";
  el.setAttribute("aria-describedby",[(el.getAttribute("aria-describedby")||""),flyout.id].filter(Boolean).join(" "));
}
function requestHelp(el,delay) {
  hideTip();
  if (!el) return;
  if (delay) helpTimer=setTimeout(()=>showHelp(el),delay);
  else showHelp(el);
}
document.addEventListener("pointerover",e=>{
  if (e.pointerType==="touch" || e.buttons) return;
  const el=helpTarget(e.target);
  if (el && el!==helpTarget(e.relatedTarget)) requestHelp(el,el.hasAttribute("data-hook")?0:450);
});
document.addEventListener("pointerout",e=>{
  if (e.pointerType!=="touch" && helpTarget(e.target)!==helpTarget(e.relatedTarget)) hideTip();
});
document.addEventListener("focusin",e=>{if (keyboardHelp) requestHelp(helpTarget(e.target),0);});
document.addEventListener("focusout",hideTip);
document.addEventListener("keydown",e=>{
  keyboardHelp=e.key==="Tab";
  if (e.key==="Escape" && !flyout.hidden) e.preventDefault();
  hideTip();
},true);
document.addEventListener("pointerdown",e=>{
  keyboardHelp=false;
  hideTip();
  touchShown=false;
  touchStart=null;
  if (e.pointerType!=="touch") return;
  const el=helpTarget(e.target);
  if (!el) return;
  touchStart={x:e.clientX,y:e.clientY};
  helpTimer=setTimeout(()=>{showHelp(el);touchShown=!flyout.hidden;},550);
},true);
document.addEventListener("pointermove",e=>{
  if (touchStart && Math.hypot(e.clientX-touchStart.x,e.clientY-touchStart.y)>10) {
    touchStart=null;
    hideTip();
  }
});
document.addEventListener("contextmenu",e=>{if (touchStart) e.preventDefault();},true);
document.addEventListener("pointerup",()=>{touchStart=null;clearTimeout(helpTimer);},true);
document.addEventListener("pointercancel",()=>{touchStart=null;hideTip();},true);
document.addEventListener("click",e=>{
  if (touchShown && e.detail) {
    e.preventDefault();
    e.stopImmediatePropagation();
    touchShown=false;
  } else hideTip();
},true);
document.addEventListener("input",hideTip,true);
dialog.addEventListener("close",hideTip);
window.addEventListener("scroll",hideTip,true);
window.addEventListener("resize",hideTip);
window.addEventListener("blur",hideTip);
