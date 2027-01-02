const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {pathToFileURL}=require("node:url");
const m=require("../src/model");

(async()=>{
  fs.mkdirSync(".test-output",{recursive:true});
  const browser=await chromium.launch({channel:"msedge",headless:true,chromiumSandbox:true});
  try {
    const p=await browser.newPage({viewport:{width:1400,height:920},timezoneId:"Australia/Brisbane"});
    const errors=[];
    p.on("pageerror",e=>{errors.push(e);console.error(e);});
    p.setDefaultTimeout(3500);
    const click=s=>p.click(s), action=n=>click('[data-do="'+n+'"]'), text=s=>p.innerText(s);
    const count=()=>p.locator(".graphCurve").count();
    const shot=async name=>{
      await p.mouse.move(0,0);
      await p.locator("dialog").screenshot({path:".test-output/"+name+".png"});
    };
    const state=m.fresh(),b=state.batches[0],t=Date.UTC(2025,0,1),h=3600000;
    b.name="Batch 01 – Silverside";
    b.withHook=true;
    const loads={
      A1:[2000,1600,1340,1220,1150],A2:[2200,1800,1570,1380,1300],A3:[1000,720,550,460,420],
      B1:[1400,1220,1090,1010,960],B2:[1600,1320,1140,1080],B3:[2300,1640,1300,1160,1090],
      C1:[1300,1160,1030,980,950],C2:[1750,1440,1150,1040,1000],C3:[1800]
    };
    for (const [id,[start,...logs]] of Object.entries(loads)) {
      m.load(b,id,start,t);
      logs.forEach((w,i)=>m.log(b,id,w,t+[10,22,36,48][i]*h));
    }
    m.pauseDrying(b,t+12*h,t+14*h);
    m.finishHook(b,"A3","52",true,t+50*h);
    await p.addInitScript(data=>localStorage.setItem("biltong-timer-v1",JSON.stringify(data)),state);
    const url=pathToFileURL(process.argv[2]||"dist/Biltong Timer.html").href;
    await p.goto(url);
    const stored=()=>p.evaluate(()=>localStorage.getItem("biltong-timer-v1"));
    const original=await stored();
    await action("batchGraph");
    assert.equal(await count(),9);
    assert.match(await text(".graphSummary"),/Fastest\s+A3[\s\S]*Slowest\s+C1/);
    assert.equal(await p.locator("#graphChips .graphBehind").count(),2);
    assert.equal(await p.locator(".graphGoal").count(),1);
    await shot("batch-graph");
    await p.hover("[data-curve=A2]");
    assert.match(await text("#graphReadout"),/A2[\s\S]*130 g/);
    await click("[data-filter=extremes]");
    assert.equal(await count(),2);
    assert.deepEqual(await p.locator(".graphCurve").evaluateAll(els=>els.map(el=>el.dataset.series)),["A3","C1"]);
    await click("[data-filter=hanging]");
    assert.equal(await count(),8);
    assert.match(await text(".graphSummary"),/Fastest\s+B3/);
    await click("[data-filter=none]");
    assert.equal(await count(),0);
    await click("[data-curve=A1]");
    await click("[data-curve=A2]");
    assert.equal(await count(),2);
    await click("[data-metric=weight]");
    assert.equal(await p.locator(".graphGoal").count(),0);
    await click("[data-detail=A1]");
    assert.match(await text(".graphSummary"),/0.58 g\/h[\s\S]*Slower/);
    assert.match(await text(".graphCaption"),/Target 120 g/);
    await shot("hook-graph");
    await p.focus(".graphCanvas");
    await p.keyboard.press("End");
    assert.match(await text("#graphReadout"),/46h 00m active[\s\S]*115 g/);
    await click("[data-clock=wall]");
    await p.locator(".graphCurve circle").last().hover();
    assert.match(await text("#graphReadout"),/48h 00m elapsed/);
    await click("[data-metric=rate]");
    assert.equal(await p.locator(".graphCurve circle").count(),4);
    await shot("rate-graph");
    await click("#graphBack");
    assert.equal(await count(),2);
    assert.equal(await p.getAttribute("[data-metric=weight]","aria-pressed"),"true");
    await click("[data-filter=all]");
    await p.setViewportSize({width:390,height:800});
    await shot("mobile-graph");
    assert.ok(await p.locator("dialog").evaluate(d=>d.scrollWidth<=d.clientWidth));
    await action("close");
    await p.setViewportSize({width:1280,height:720});
    await click("[data-hook=C3]");
    await action("hookGraph");
    assert.match(await text(".graphTip"),/Log a weigh-in/);
    await click("[data-metric=rate]");
    assert.match(await text(".graphEmpty"),/two readings/);
    await action("close");
    await click("[data-hook=A3]");
    await action("hookGraph");
    assert.match(await text(".graphSummary"),/Final weight\s+41 g/);
    await action("close");
    assert.equal(await stored(),original);
    m.closeBatch(b,false,t+80*h);
    const archive=await browser.newPage();
    archive.setDefaultTimeout(3500);
    archive.on("pageerror",e=>errors.push(e));
    await archive.addInitScript(data=>localStorage.setItem("biltong-timer-v1",JSON.stringify(data)),state);
    await archive.goto(url);
    await archive.click("[data-do=batchGraph]");
    assert.equal(await archive.locator(".graphCurve").count(),9);
    assert.equal(await archive.locator("[data-filter=hanging]").count(),0);
    await archive.click("[data-do=close]");
    await archive.click("[data-hook=A1]");
    await archive.click("[data-do=hookGraph]");
    assert.match(await archive.innerText(".graphSummary"),/115 g/);
    assert.equal(await archive.locator(".graphCurve circle").count(),5);
    assert.deepEqual(errors,[]);
    console.log("Batch and hook graphs passed, including rates, time scales, filters, readouts, removals and untouched data.");
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
