/* Weights on hooks are integer tenths of a gram. Recipe inputs are in g, % and mL/kg. */
const Model = (() => {
  const maxColumns = 26, maxRows = 50;
  const standard = () => ({columns:3,rows:5,disabled:[]});
  const copyLayout = layout => ({columns:layout.columns,rows:layout.rows,disabled:[...layout.disabled]});
  const capacity = layout => layout.columns*layout.rows-layout.disabled.length;
  const coordinate = (column,row) => String.fromCharCode(65+column) + row;
  function cells(layout) {
    return Array.from({length:layout.columns*layout.rows},(_,i)=>
      coordinate(Math.floor(i/layout.rows),1+i%layout.rows));
  }
  function enabled(layout) {
    const disabled = new Set(layout.disabled);
    return cells(layout).filter(id=>!disabled.has(id));
  }
  const positions = b => enabled(b.layout);
  const alternate = id => Number(id.slice(1))%2===1;
  const canSpace = layout => layout.rows>2 && !layout.disabled.length;
  function validLayout(layout) {
    if (!layout || !integer(layout.columns,1,maxColumns) || !integer(layout.rows,1,maxRows) ||
        !Array.isArray(layout.disabled) || capacity(layout)<1) return false;
    const grid = new Set(cells(layout));
    return layout.disabled.every(id=>grid.delete(id));
  }
  // Spread hooks across rails, then space them from back to front on each rail.
  function distribute(columns,rows,total,required=[]) {
    if (!integer(columns,1,maxColumns) || !integer(rows,1,maxRows) ||
        !integer(total,1,columns*rows)) throw Error("Invalid dryer dimensions.");
    const grid = {columns,rows,disabled:[]};
    const ids = cells(grid);
    const keep = new Set(required);
    if (keep.size>total || required.some(id=>!ids.includes(id))) throw Error("Occupied hooks must fit the layout.");
    const rails = Array.from({length:columns},(_,c)=>ids.slice(c*rows,(c+1)*rows));
    const counts = rails.map(rail=>rail.filter(id=>keep.has(id)).length);
    for(let left=total-keep.size; left>0; left--) counts[counts.indexOf(Math.min(...counts))]++;
    rails.forEach((rail,c)=>{
      const available = rail.filter(id=>!keep.has(id));
      const count = counts[c] - (rows-available.length);
      for (let i=0;i<count;i++) {
        const index = count===1 ? Math.floor((available.length-1)/2) : Math.round(i*(available.length-1)/(count-1));
        keep.add(available[index]);
      }
    });
    grid.disabled=ids.filter(id=>!keep.has(id));
    return grid;
  }
  function setLayout(b,layout) {
    if (b.end || !validLayout(layout)) throw Error("Choose a valid layout for an open batch.");
    const ids = new Set(enabled(layout));
    if (Object.keys(b.hooks).some(id=>!ids.has(id))) throw Error("Keep every loaded hook on the map.");
    b.layout=copyLayout(layout);
    if (!canSpace(layout)) b.spaced=false;
  }
  // Old backups used a fixed 11 g hook. Never infer an old tare from today's setting.
  const originalHookWeight = 110;
  const validHookWeight=n=>integer(n,1,9999);
  const parseHookWeight=text=>{
    const grams=read(text,0.1,999.9,1);
    return grams===null?null:Math.round(grams*10);
  };
  const tareOf=entry=>entry.withHook ? entry.tare??originalHookWeight : 0;
  const validScale=entry=>typeof entry.withHook==="boolean" &&
    (entry.tare===undefined || (entry.withHook && validHookWeight(entry.tare)));
  function scaleSettings(withHook,tare) {
    if (withHook && !validHookWeight(tare)) throw Error("Enter a hook weight from 0.1 to 999.9 g.");
    return withHook?{withHook,tare}:{withHook};
  }
  const scale = (net,withHook,tare=originalHookWeight) => net == null ? null : net + (withHook ? tare : 0);
  function netWeight(text,withHook,initial=null,tare=originalHookWeight) {
    if (withHook && !validHookWeight(tare)) return null;
    const raw = read(text,0.1,scale(initial ?? 999999,withHook,tare)/10,1);
    if (raw===null) return null;
    const net = Math.round(raw*10) - scale(0,withHook,tare);
    return net >= (initial === null ? 100 : 1) ? net : null;
  }
  const settings = { raw: null, unit: "g", salt: 2.2, vinegar: 250, spices: true, hours: 18, name:"", coriander:10, pepper:3 };
  const cabinetDefaults = () => ({temperatureC:25,humidityPct:null});
  const recordFields = () => ({operator:"",lot:"",notes:"",changes:[]});
  const inRange = (n,min,max) => Number.isFinite(n) && n >= min && n <= max;
  const integer = (n,min,max) => Number.isInteger(n) && inRange(n,min,max);
  const weight = n => integer(n,1,999999);
  const date = n => integer(n, 0, 8640000000000000 - 86400000);
  const optionalDate = n => n === null || date(n);
  const decimals = (n,digits) => Number(n.toFixed(digits)) === n;

  function read(text, min, max, precision = 0) {
    const s = String(text).trim().replace(",", ".");
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)) return null;
    const n = Number(s);
    return inRange(n,min,max) && decimals(n,precision) ? n : null;
  }
  function parseConditions(temp,humidity,meter) {
    const value=(input,min,max,label,precision=1)=>{
      const s=String(input??"").trim().replace(",",".");
      if (!s) return null;
      const n=Number(s);
      if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s) || !inRange(n,min,max) || !decimals(n,precision))
        throw Error(`${label} must be between ${min} and ${max}, with up to ${precision===1?"one decimal":"four decimals"}.`);
      return n;
    };
    const temperatureC=value(temp,-100,200,"Temperature (°C)");
    const humidityPct=value(humidity,0,100,"Humidity (% RH)");
    const waterActivity=value(meter,0,1,"Water activity",4);
    return temperatureC===null && humidityPct===null && waterActivity===null ? null : {temperatureC,humidityPct,waterActivity};
  }
  function parseCabinet(temp,humidity) {
    const c=parseConditions(temp,humidity);
    return {temperatureC:c?.temperatureC??null,humidityPct:c?.humidityPct??null};
  }
  const validCabinet=c=>c!=null && typeof c==="object" && !Array.isArray(c) &&
    (c.temperatureC===null || inRange(c.temperatureC,-100,200) && decimals(c.temperatureC,1)) &&
    (c.humidityPct===null || inRange(c.humidityPct,0,100) && decimals(c.humidityPct,1));
  const validConditions=c=>c==null || (validCabinet(c) &&
    (c.waterActivity===null || inRange(c.waterActivity,0,1) && decimals(c.waterActivity,4)));
  function batch(index, previous, now = Date.now(), layout=previous?.layout ?? standard(), cabinet=cabinetDefaults(),
                 hookWeight=previous?.hookWeight??originalHookWeight) {
    return {
      name: "Batch " + String(index).padStart(2,"0"), created: now,
      start: null, end: null, reviewHours:48, percent: previous?.percent ?? 60, loss: previous?.loss ?? false,
      ...recordFields(),layout:copyLayout(layout), cabinet:{...cabinet}, hookWeight, hooks: {}, spaced:false, withHook:previous?.withHook ?? false,
      recipe: {...settings,...formula(previous?.recipe??settings),cure:null,process:null,unit:previous?.recipe.unit??"g",since:null,stopped:null},
    };
  }
  function fresh() {
    return {version:2,recipes:[],defaultLayout:standard(),defaultCabinet:cabinetDefaults(),defaultHookWeight:originalHookWeight,
      defaultCure:null,defaultReviewHours:48,
      temperatureEnabled:true,humidityEnabled:false,meterEnabled:false,hookAlertsEnabled:true,current:0,batches:[batch(1)]};
  }
  function visibleCabinet(state,b) {
    return {temperatureC:state.temperatureEnabled ? b.cabinet.temperatureC : null,
      humidityPct:state.humidityEnabled ? b.cabinet.humidityPct : null};
  }
  const keep = b => b.loss ? 100 - b.percent : b.percent;
  const target = (b, initial) => Math.round(initial * keep(b) / 100);
  const removed = h => h?.logs.at(-1)?.final===true && h.logs.at(-1).reopenedAt==null;
  const removals = b => Object.values(b.hooks).filter(removed);
  const validHours=n=>inRange(n,0.1,9999) && decimals(n,1);
  function interruptions(b,at=Date.now()) {
    const pauses=[...(b.pauses??[])];
    if (b.pausedAt!=null) pauses.push([b.pausedAt,at]);
    return pauses;
  }
  function pauseDrying(b,from,to=null,now=Date.now()) {
    if (b.end || b.start==null || !date(from) || from<b.start || from>now ||
        (to!=null && (!date(to) || to<=from || to>now)) ||
        interruptions(b,now).some(([a,z])=>from<z && (to??now)>a) || (to==null && b.pausedAt!=null))
      throw Error("Choose a non-overlapping interruption during this batch, up to now.");
    if (to==null) b.pausedAt=from;
    else (b.pauses??=[]).push([from,to]);
  }
  function resumeDrying(b,now=Date.now()) {
    if (b.pausedAt==null || b.end || now<b.pausedAt) throw Error("Check the pause time.");
    (b.pauses??=[]).push([b.pausedAt,now]);
    delete b.pausedAt;
  }
  // Older versions recorded a batch start but no loading time. A reweighing
  // is not a loading event. Preserve the original timestamps in the record.
  const dryingStart=(b,h)=>h?.loadedAt??b.start;
  function checkHangTime(h,time,now=Date.now()) {
    if (!date(time) || time<=0 || time>now || h.logs.some(l=>time>l.time))
      throw Error("Hang time must be no later than now and the first weigh-in or removal.");
  }
  function setBatchStart(b,time,all=false,now=Date.now()) {
    if (b.start==null || (all && b.end!=null) || !date(time) || time<=0 || time>(b.end??now) ||
        interruptions(b,now).some(([from])=>time>from))
      throw Error("Choose a time before the end of drying and any interruptions.");
    // Validate every hook first so a rejected edit cannot partially retime a batch.
    for (const h of Object.values(b.hooks)) checkHangTime(h,time,now);
    b.start=time;
    if (all) for (const h of Object.values(b.hooks)) h.loadedAt=time;
  }
  const finishHours=b=>Math.max(48,b.reviewHours??0,b.recipe.process?.hours??0);
  function dryingClock(b,h=null,at=Date.now()) {
    const start=dryingStart(b,h);
    if (start==null || !Number.isFinite(start)) return null;
    const limit=Math.min(at,b.end??at,removed(h)?h.logs.at(-1).time:at);
    let cursor=Math.max(start,b.start), dried=0;
    const wall=Math.max(0,limit-cursor), pauses=interruptions(b,limit);
    for (const l of h?.logs??[]) if (l.final && l.reopenedAt!=null) pauses.push([l.time,l.reopenedAt]);
    // Count overlapping breaks only once, including time off a hook.
    for (const [out,back] of pauses.sort((a,b)=>a[0]-b[0])) {
      dried+=Math.max(0,Math.min(out,limit)-cursor);
      cursor=Math.max(cursor,back);
    }
    dried+=Math.max(0,limit-cursor);
    return {wall,dried,interrupted:wall-dried};
  }
  function dryingTime(b,h,at=Date.now()) {
    if (!b.reviewHours || !h) return null;
    const clock=dryingClock(b,h,at);
    const left=hours=>clock?Math.max(0,Math.round(hours*3600000)-clock.dried):null;
    const review=left(b.reviewHours), process=b.recipe.process;
    const remaining=left(finishHours(b));
    return {...clock,review,remaining,until72:left(72),pending:remaining!==0,changed:!!process && process.method!==method(b.recipe)};
  }
  function dryingHold(b,now=Date.now()) {
    const waiting=[],early=[],cautions=[];
    let shortest=null,lastRemoval=null;
    if (b.reviewHours) for (const [id,h] of Object.entries(b.hooks)) {
      const t=dryingTime(b,h,now);
      if (removed(h)) {
        if (t.pending) early.push(id);
        else if (!lastRemoval || h.logs.at(-1).time>lastRemoval.time)
          lastRemoval={time:h.logs.at(-1).time,dried:t.dried};
        continue;
      }
      if (t.pending) waiting.push(id);
      else if (t.until72>0 && h.logs.length && h.logs.at(-1).weight<=target(b,h.initial)) cautions.push(id);
      if (t.dried!=null && (shortest==null || t.dried<shortest)) shortest=t.dried;
    }
    const changed=!!b.recipe.process && b.recipe.process.method!==method(b.recipe);
    const blocked=changed || waiting.length>0 || (early.length>0 && early.length===Object.keys(b.hooks).length);
    // An earlier removal keeps its own clock, without keeping the remaining batch orange.
    const active=shortest??lastRemoval?.dried;
    const phase=blocked?"blocked":active==null?"idle":active<72*3600000?"warning":"clear";
    return {waiting,early,cautions,blocked,changed,phase};
  }
  function closeBatch(b,stopEarly=false,now=Date.now()) {
    if (b.start==null || b.end!=null || now<b.start) throw Error("Choose an active batch.");
    if (!stopEarly && dryingHold(b,now).blocked) throw Error("Check the review time and recipe process.");
    if (b.pausedAt!=null) resumeDrying(b,now);
    b.end=now;
    if (stopEarly) b.stoppedEarly=true;
  }
  function reopenBatch(b,now=Date.now()) {
    if (b.end==null || now<b.end) throw Error("Check the batch end time.");
    if (now>b.end) (b.pauses??=[]).push([b.end,now]);
    delete b.stoppedEarly;
    b.end=null;
    b.reviewHours??=48;
  }
  function piece(b, id, at=Date.now()) {
    const h = b.hooks[id];
    if (!h) return null;
    const goal = target(b,h.initial);
    const last = h.logs.at(-1)?.weight ?? h.initial;
    return {...h, id, goal, last, timing:dryingTime(b,h,at), removedAt:removed(h)?h.logs.at(-1).time:null, reached: last <= goal && h.logs.length > 0};
  }
  // The native timer can run while WebView is minimised. Only the model decides
  // when a hook turns green. Every edit replaces the previous set of deadlines.
  function hookSchedule(state,now=Date.now()) {
    const hooks=[];
    if (!state.hookAlertsEnabled) return hooks;
    state.batches.forEach((b,index)=>{
      if (b.start==null || b.end!=null) return;
      for (const id of Object.keys(b.hooks)) {
        const p=piece(b,id,now);
        if (!p.reached || p.removedAt!=null || p.timing?.remaining==null) continue;
        if (p.timing.pending && b.pausedAt!=null) continue;
        const due=p.timing.pending?Math.max(now,b.start,dryingStart(b,p))+p.timing.remaining:0;
        hooks.push({batch:index+"-"+b.created,name:b.name,hook:id,due});
      }
    });
    return hooks;
  }
  // Keep the original index for edits. Compare adjacent measurements in time
  // before applying any display order, without rearranging the stored log.
  function history(p,sort="time",descending=false) {
    const rows=p.logs.map((entry,index)=>({entry,index,time:entry.time,weight:entry.weight}));
    rows.sort((a,b)=>a.time-b.time || a.index-b.index);
    rows.unshift({entry:p,index:-1,time:p.loadedAt,weight:p.initial});
    for (let i=1;i<rows.length;i++) rows[i].previous=rows[i-1].weight;
    if (sort==="weight") rows.sort((a,b)=>a.weight-b.weight);
    return descending?rows.reverse():rows;
  }
  function weightChange(base,current) {
    const loss=base-current;
    return {loss,percent:Math.round(Math.abs(loss)*1000/base)/10};
  }
  // Use the net meat weights as stored. Stop each line and its rate at the
  // last reading, even when other pieces have been weighed more recently.
  function dryingSeries(b,id,clock="dried") {
    const h=b.hooks[id], points=[];
    for (const row of history(h)) {
      const time=row.time??dryingStart(b,h);
      const {wall,dried}=dryingClock(b,h,time);
      const ms=clock==="wall"?wall:dried, prev=points.at(-1);
      const interval=prev?ms-prev.ms:0;
      points.push({time,wall,dried,ms,weight:row.weight,final:!!row.entry.final,
        loss:100*(h.initial-row.weight)/h.initial,
        gramsPerHour:interval>0?(prev.weight-row.weight)*360000/interval:null});
    }
    const last=points.at(-1);
    return {id,points,last,goal:target(b,h.initial),removed:removed(h),
      percentPerDay:last.ms>0?last.loss*86400000/last.ms:null};
  }
  function dryingRanks(series) {
    const ranked=series.filter(s=>s.percentPerDay!=null).sort((a,b)=>b.percentPerDay-a.percentPerDay);
    // Group ties at the precision displayed, without dropping a hook.
    const tiedWith=other=>ranked.filter(s=>s.percentPerDay.toFixed(2)===other.percentPerDay.toFixed(2));
    return {ranked,fastest:tiedWith(ranked[0]),slowest:tiedWith(ranked.at(-1))};
  }
  // Compare measurements with one another. Corrections, reopening a piece and
  // the passage of time alone must never start a new round of weigh-ins.
  function weighingStatus(b) {
    const times={};
    let newest=null;
    for (const [id,h] of Object.entries(b.hooks)) {
      let time=h.loadedAt??null;
      for (const l of h.logs) if (time==null || l.time>time) time=l.time;
      times[id]=time;
      if (time!=null && (newest==null || time>newest)) newest=time;
    }
    const behind=b.end || newest==null ? [] : positions(b).filter(id=>
      b.hooks[id] && !removed(b.hooks[id]) && (times[id]==null || newest-times[id]>6*60*60*1000));
    return {newest,times,behind};
  }
  function totals(b) {
    const pieces = Object.keys(b.hooks).map(id => piece(b,id));
    const sum = key => pieces.reduce((s,p) => s + p[key], 0);
    return {count: pieces.length, start: sum("initial"), goal: sum("goal"),
      last:sum("last"), reached: pieces.filter(p => p.reached).length};
  }
  function next(b,id,emptyOnly) {
    const ids = positions(b), i = ids.indexOf(id);
    const order = [...ids.slice(i+1), ...ids.slice(0,i)];
    return order.find(k => emptyOnly ? !b.hooks[k] && (!b.spaced || alternate(k)) : b.hooks[k] && !removed(b.hooks[k])) ?? id;
  }
  function load(b,id,initial,now = Date.now(),conditions=null) {
    if (b.end || !positions(b).includes(id) || b.hooks[id] || !integer(initial,100,999999) || !validConditions(conditions)) throw Error("Invalid starting weight, conditions or hook.");
    b.start ??= now;
    if (b.recipe.since && !b.recipe.stopped) b.recipe.stopped = now;
    b.hooks[id] = {initial,...scaleSettings(b.withHook,b.hookWeight),loadedAt:now,conditions,logs:[]};
  }
  function log(b,id,value,now = Date.now(),conditions=null) {
    const h = b.hooks[id];
    if (b.end || !h || removed(h) || !weight(value) || value > h.initial || !validConditions(conditions)) throw Error("Check the weight, conditions and hook.");
    h.logs.push({weight:value,...scaleSettings(b.withHook,b.hookWeight),time:now,conditions});
  }
  function earliestRemoval(b,h,editing=false) {
    const entries=editing?h.logs.slice(0,-1):h.logs;
    return entries.reduce((time,l)=>Math.max(time,l.time,l.reopenedAt??0),Math.max(b.start,dryingStart(b,h)));
  }
  function checkRemoval(b,h,time,editing=false) {
    if (!date(time) || time<earliestRemoval(b,h,editing) || time>Date.now())
      throw Error("Choose a removal time after loading and the last weigh-in, up to now.");
  }
  function finishHook(b,id,text,withHook,time,conditions=null,early=false) {
    const h=b.hooks[id];
    if (b.end || !h || removed(h)) throw Error("Choose a piece still in the dryer.");
    const value=netWeight(text,withHook,h.initial,b.hookWeight);
    if (value===null || typeof withHook!=="boolean") throw Error("Enter a positive final meat weight up to the starting weight, with at most one decimal.");
    checkRemoval(b,h,time);
    if (dryingTime(b,h,time)?.pending && !early) throw Error("This removal is before the minimum drying time.");
    if (!validConditions(conditions)) throw Error("Check the meter reading.");
    h.logs.push({weight:value,...scaleSettings(withHook,b.hookWeight),time,conditions,final:true});
  }
  function reopenHook(b,id) {
    const h=b.hooks[id];
    if (b.end || !removed(h)) throw Error("Choose a removed piece in an open batch.");
    const last=h.logs.at(-1);
    last.reopenedAt=Math.max(last.time,Date.now());
  }
  function recordChange(b,id,index,action,replacement=null) {
    const h=b.hooks[id], start=index===-1;
    const entry=start ? h : h.logs[index];
    const before={weight:start?h.initial:entry.weight,...scaleSettings(entry.withHook,tareOf(entry)),conditions:entry.conditions??null};
    b.changes.push({id,action,start,time:Date.now(),originalTime:start?h.loadedAt:entry.time,before,after:replacement,
      ...(entry.final?{final:true}:{})});
  }
  function removeReading(b,id,clear) {
    const h=b.hooks[id];
    if (b.end || !h || removed(h) || (!clear && h.logs.at(-1)?.final)) throw Error("Choose an active weigh-in in an open batch.");
    if (clear) {
      for (let i=-1;i<h.logs.length;i++) recordChange(b,id,i,"Hook cleared");
      delete b.hooks[id];
      if (!Object.keys(b.hooks).length) {b.start=null;delete b.pausedAt;delete b.pauses;}
    } else if (h.logs.length) {
      recordChange(b,id,h.logs.length-1,"Undo");
      h.logs.pop();
    }
  }
  function correctReading(b,id,index,text,withHook,conditions,removalTime,hookWeight,early=false) {
    const h = b.hooks[id];
    if (b.end || !h || !integer(index,-1,h.logs.length-1) || typeof withHook!=="boolean")
      throw Error("Select a reading in an open batch.");
    const original=index===-1?h:h.logs[index];
    if (hookWeight===undefined) hookWeight=original.withHook?tareOf(original):b.hookWeight;
    const mode=scaleSettings(withHook,hookWeight);
    const value = netWeight(text,withHook,index===-1?null:h.initial,hookWeight);
    if (value===null) throw Error(index===-1 ? "Enter 10–99,999.9 g of meat, up to one decimal." :
      "Enter a positive meat weight up to the starting weight, with at most one decimal.");
    if (index===-1 && h.logs.some(l=>l.weight>value)) throw Error("A weigh-in exceeds that starting weight. Check the weigh-ins first.");
    const retime=removalTime!==undefined && removalTime!==original.time;
    if (retime) {
      if (!removed(h) || index!==h.logs.length-1) throw Error("Only the current removal time can be edited.");
      checkRemoval(b,h,removalTime,true);
      if (!early && dryingTime(b,{...h,logs:h.logs.slice(0,-1)},removalTime)?.pending)
        throw Error("Confirm the early removal before correcting the time.");
    }
    if (conditions===undefined) conditions=original.conditions??null;
    if (!validConditions(conditions)) throw Error("Check the dryer conditions.");
    const key=index===-1?"initial":"weight";
    if (!retime && original[key]===value && original.withHook===withHook && tareOf(original)===tareOf(mode) &&
        original.conditions?.temperatureC===conditions?.temperatureC &&
        original.conditions?.humidityPct===conditions?.humidityPct &&
        original.conditions?.waterActivity===conditions?.waterActivity) return;
    const changedTime=retime?{time:removalTime}:{};
    recordChange(b,id,index,"Edit",{weight:value,...mode,conditions,...changedTime});
    if (!withHook) delete original.tare;
    Object.assign(original,{[key]:value,...mode,conditions,...changedTime});
  }
  const validReading = r => r && weight(r.weight) && validScale(r) && validConditions(r.conditions);
  function validChange(c) {
    return c && typeof c.id==="string" && /^[A-Z]([1-9]|[1-4][0-9]|50)$/.test(c.id) &&
      ["Edit","Undo","Hook cleared"].includes(c.action) && typeof c.start==="boolean" &&
      date(c.time) && optionalDate(c.originalTime) && validReading(c.before) &&
      (c.final===undefined || typeof c.final==="boolean") &&
      (c.action==="Edit" ? validReading(c.after) && (c.after.time===undefined || date(c.after.time)) : c.after===null);
  }
  const rate=n=>inRange(n,0.01,1000) && decimals(n,2);
  const nameOk=s=>typeof s==="string" && s.length<=60 && !!s.trim();
  // All cure percentages are by weight. Rate uses raw beef as denominator.
  // Salt and nitrite refer to the commercial blend, which may also contain fillers.
  function validCure(c,allowMissingRate=false) {
    return c===null || (!!c && (c.name==="" || nameOk(c.name)) &&
      inRange(c.nitrite,0.001,99.999) && decimals(c.nitrite,3) &&
      inRange(c.salt,0.001,99.999) && decimals(c.salt,3) && c.salt>c.nitrite &&
      Math.round(c.salt*1000)+Math.round(c.nitrite*1000)<=100000 &&
      ((allowMissingRate && c.rate===null) || (inRange(c.rate,0.001,0.999) && decimals(c.rate,3))));
  }
  function cureFigures(c) {
    if (!c || !validCure(c)) throw Error("Check the Cure #1 blend and rate.");
    return {perKg:Number((c.rate*10).toFixed(3)),nitriteMgKg:Number((c.rate*c.nitrite*100).toFixed(4))};
  }
  function validFormula(r) {
    return !!r && (r.name==="" || nameOk(r.name)) && validCure(r.cure??null) && inRange(r.salt,2,5) && decimals(r.salt,2) &&
      (r.process==null || (validEvidence(r.process) && validHours(r.process.hours))) &&
      integer(r.vinegar,1,1000) && typeof r.spices === "boolean" && integer(r.hours,1,24) &&
      rate(r.coriander) && rate(r.pepper) && Array.isArray(r.extras) &&
      r.extras.every(e=>e && nameOk(e.name) && rate(e.amount) && ["g","mL"].includes(e.unit));
  }
  function validRecipe(r) {
    return validFormula(r) && (r.raw === null || (inRange(r.raw,10,100000) && decimals(r.raw,1))) &&
      ["g","kg"].includes(r.unit) &&
      optionalDate(r.since) && optionalDate(r.stopped) && (r.stopped === null || (r.since !== null && r.stopped >= r.since));
  }
  // Templates contain ratios only. Weights, times and ingredient objects belong to each batch.
  function formula(r=settings,name=r.name) {
    const {salt,vinegar,spices,hours,coriander,pepper}=r;
    const extras=(r.extras??[]).map(({name,amount,unit})=>({name,amount,unit}));
    return {name,salt,vinegar,spices,hours,coriander,pepper,extras,cure:r.cure?{...r.cure}:null,process:r.process?{...r.process}:null};
  }
  function method(r) {
    const mix=formula(r,"");
    delete mix.process;
    return JSON.stringify(mix);
  }
  const validEvidence=e=>typeof e.reference==="string" && !!e.reference.trim() && e.reference.length<=180 && typeof e.method==="string";
  const validCorrelation=c=>validEvidence(c) && date(c.tested) && weight(c.raw) && inRange(c.mm,0.1,999) &&
    inRange(c.loss,0.01,99.99) && decimals(c.loss,2);
  function shelfCheck(b,h,now=Date.now()) {
    const last=h.logs.at(-1);
    const aw=(last??h).conditions?.waterActivity;
    if (aw!=null) return {met:aw<0.85,label:`Measured aw ${aw} · ${aw<0.85?"below 0.85":"not below 0.85"}`};
    const c=h.correlation;
    if (!c) return {met:false,label:"Unverified"};
    if (c.method!==method(b.recipe)) return {met:false,label:"Recipe changed · revalidate"};
    const expiry=new Date(c.tested);
    expiry.setFullYear(expiry.getFullYear()+1);
    if (now<c.tested || now>=expiry.getTime()) return {met:false,label:"Lab reference needs renewal"};
    if (!last || last.time<c.tested) return {met:false,label:"Awaiting a comparable reading"};
    const met=(c.raw-last.weight)*10000>=c.raw*Math.round(c.loss*100);
    return {met,label:`Lab correlation · ${met?"loss met":"loss below threshold"} (${c.loss}%)`};
  }
  function saveRecipe(state,b,name,replace=false) {
    name=name.trim();
    if (!nameOk(name) || !validRecipe(b.recipe)) throw Error("Check the recipe name and settings.");
    const i=state.recipes.findIndex(r=>r.name.toLowerCase()===name.toLowerCase());
    if (i!==-1 && !replace) throw Error("A recipe with that name already exists.");
    state.recipes[i===-1?state.recipes.length:i]=formula(b.recipe,name);
    if (!b.end) b.recipe.name=name;
  }
  function applyRecipe(b,template) {
    if (b.end || !validFormula(template)) throw Error("Choose a recipe for an open batch.");
    const r=b.recipe, next=formula(template);
    if (r.since!==null) next.hours=r.hours;
    Object.assign(r,next);
  }
  const scaled=(raw,amount)=>raw===null?null:Math.round(Math.round(raw*10)*Math.round(amount*100)/10000)/100;
  function quantities(r) {
    if (!validRecipe(r) || r.raw === null) return null;
    const g = Math.round(r.raw * 10);
    const mix=r.cure, targetSalt=r.raw*r.salt/100;
    const blend=mix?r.raw*mix.rate/100:0;
    const supplied=mix?blend*mix.salt/100:0;
    const grams=n=>Number(n.toFixed(4));
    return {
      salt:mix?grams(targetSalt-supplied):Math.round(g * Math.round(r.salt * 100) / 10000) / 10,
      ...(mix?{cure:grams(blend),saltFromCure:grams(supplied),totalSalt:grams(targetSalt)}:{}),
      vinegar:Math.round(g * r.vinegar / 1000) / 10,
      // Retain the original 0.1 g rounding for the two base spices.
      coriander:r.spices ? Math.round(g*Math.round(r.coriander*100)/100000)/10 : 0,
      pepper:r.spices ? Math.round(g*Math.round(r.pepper*100)/100000)/10 : 0
    };
  }
  function validBatch(b) {
    if (!b || !validLayout(b.layout) || !validCabinet(b.cabinet) || (b.spaced && !canSpace(b.layout)) ||
        typeof b.name !== "string" || !b.name.trim() || b.name.length > 60 ||
        typeof b.operator!=="string" || b.operator.length>100 || typeof b.lot!=="string" || b.lot.length>120 ||
        typeof b.notes!=="string" || b.notes.length>1000 || !Array.isArray(b.changes) || !b.changes.every(validChange) ||
        !date(b.created) || !optionalDate(b.start) || !optionalDate(b.end) || !(validHours(b.reviewHours) || (b.end && b.reviewHours===null)) ||
        (b.pausedAt!=null && (!date(b.pausedAt) || b.start==null || b.end!=null || b.pausedAt<b.start)) ||
        (b.stoppedEarly!==undefined && (b.stoppedEarly!==true || b.end==null)) ||
        (b.pauses!==undefined && (!Array.isArray(b.pauses) || !b.pauses.every(p=>Array.isArray(p) &&
          p.length===2 && p.every(date) && p[0]<=p[1]))) ||
        (b.end !== null && (b.start === null || b.end < b.start)) ||
        typeof b.spaced !== "boolean" || typeof b.withHook !== "boolean" || !validHookWeight(b.hookWeight) ||
        !integer(b.percent,1,99) || typeof b.loss !== "boolean" || !validRecipe(b.recipe) ||
        !b.hooks || typeof b.hooks !== "object" || Array.isArray(b.hooks)) return false;
    const ids = new Set(positions(b));
    return Object.entries(b.hooks).every(([id,h]) => ids.has(id) && b.start !== null &&
      h && (h.slice==null || (weight(h.slice.raw) && (h.slice.mm==null || inRange(h.slice.mm,0.1,999)))) &&
      (h.correlation==null || (validCorrelation(h.correlation) && h.correlation.raw===h.slice?.raw && h.correlation.mm===h.slice.mm)) &&
      optionalDate(h.loadedAt) &&
      validConditions(h.conditions) && validScale(h) && integer(h.initial,100,999999) && Array.isArray(h.logs) &&
      h.logs.every((l,i) => validReading(l) && l.weight <= h.initial && date(l.time) &&
        (l.final===undefined ? l.reopenedAt===undefined :
          l.final===true && l.time>=Math.max(b.start,h.loadedAt??0) &&
          (l.reopenedAt===undefined ? i===h.logs.length-1 : date(l.reopenedAt) && l.reopenedAt>=l.time))));
  }
  function validate(data) {
    if (data?.version===1 && Array.isArray(data.batches)) {
      data={...data,version:2,defaultLayout:standard(),batches:data.batches.map(b=>{
        if (!b?.hooks || Array.isArray(b.hooks) || typeof b.hooks!=="object") throw Error("Invalid hooks.");
        const hooks=Object.fromEntries(Object.entries(b.hooks).map(([id,h])=>[id,{...h,loadedAt:null}]));
        return {...b,...recordFields(),layout:standard(),hooks};
      })};
    }
    if (data?.version===2 && Array.isArray(data.batches)) {
      if (data.recipes===undefined) data.recipes=[];
      if (data.meterEnabled===undefined) data.meterEnabled=false;
      if (data.hookAlertsEnabled===undefined) data.hookAlertsEnabled=true;
      if (data.temperatureEnabled===undefined) data.temperatureEnabled=true;
      if (data.humidityEnabled===undefined) data.humidityEnabled=false;
      if (data.defaultCabinet===undefined) data.defaultCabinet=cabinetDefaults();
      if (data.defaultHookWeight===undefined) data.defaultHookWeight=originalHookWeight;
      if (data.defaultReviewHours===undefined) data.defaultReviewHours=48;
      if (data.defaultCure===undefined) data.defaultCure=null;
      // Older logs contain measurements. Never derive a setpoint from them or backfill past batches.
      for (const [i,b] of data.batches.entries()) {
        if (b && b.reviewHours===undefined) b.reviewHours=b.end?null:48;
        if (b && b.hookWeight===undefined) b.hookWeight=originalHookWeight;
        if (b?.recipe) {
          for (const key of ["name","coriander","pepper"]) if (b.recipe[key]===undefined) b.recipe[key]=settings[key];
          if (b.recipe.extras===undefined) b.recipe.extras=[];
        }
        if (b && b.cabinet===undefined) b.cabinet=i===data.current && b.start===null ?
          {...data.defaultCabinet} : parseCabinet(null,null);
      }
    }
    if (!data || data.version !== 2 || typeof data.meterEnabled!=="boolean" || typeof data.hookAlertsEnabled!=="boolean" ||
        !Array.isArray(data.recipes) || !data.recipes.every(r=>validFormula(r) && nameOk(r.name)) ||
        new Set(data.recipes.map(r=>r.name.toLowerCase())).size!==data.recipes.length ||
        typeof data.temperatureEnabled!=="boolean" || typeof data.humidityEnabled!=="boolean" ||
        !validHours(data.defaultReviewHours) || !validCure(data.defaultCure,true) ||
        !validHookWeight(data.defaultHookWeight) || !validCabinet(data.defaultCabinet) || !validLayout(data.defaultLayout) || !Array.isArray(data.batches) ||
        !integer(data.current,0,data.batches.length-1) || !data.batches.every(validBatch))
      throw Error("Choose a valid Biltong Timer backup. Your batches have not been changed.");
    return data;
  }
  return {standard,maxColumns,maxRows,copyLayout,capacity,coordinate,cells,enabled,positions,alternate,canSpace,
    history,weightChange,dryingSeries,dryingRanks,weighingStatus,hookSchedule,dryingStart,checkHangTime,setBatchStart,finishHours,dryingTime,dryingClock,interruptions,pauseDrying,resumeDrying,dryingHold,closeBatch,reopenBatch,
    method,validCorrelation,shelfCheck,validCure,cureFigures,
    parseHookWeight,tareOf,removed,removals,earliestRemoval,finishHook,reopenHook,formula,saveRecipe,applyRecipe,scaled,
    distribute,setLayout,correctReading,removeReading,scale,netWeight,read,parseConditions,parseCabinet,visibleCabinet,batch,fresh,keep,target,piece,totals,next,load,log,quantities,validate};
})();
if (typeof module !== "undefined") module.exports = Model;
