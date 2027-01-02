const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {pathToFileURL}=require("node:url");
const m=require("../src/model");
(async()=>{
  fs.mkdirSync(".test-output",{recursive:true});
  const browser=await chromium.launch({channel:"msedge",headless:true,chromiumSandbox:true});
  const p=await browser.newPage({viewport:{width:1920,height:985},timezoneId:"Australia/Brisbane"});
  const errors=[];
  p.on("pageerror",e=>{errors.push(e);console.error(e);});
  p.setDefaultTimeout(4500);
  const action=n=>p.click('[data-do="'+n+'"]'),save=()=>p.click("dialog [type=submit]");
  const base=Date.parse("2026-12-31T10:00+10:00"),hour=3600000;
  const clock=async ms=>{await p.clock.setFixedTime(new Date(base+ms));await p.reload();};
  const phase=()=>p.getAttribute("#heading .finishBatch","data-phase");
  const state=m.fresh(),b=state.batches[0];
  const ids=["A1","A2","A3","B1","B2","B3","C1","C2"];
  state.meterEnabled=true;
  b.name="Batch 01 - Sample load";
  b.withHook=true;
  b.recipe.process={hours:48,reference:"UI test",method:m.method(b.recipe)};
  for(const [i,id] of ids.entries()){
    m.load(b,id,2100+i*60,base-60000);
    b.hooks[id].loadedAt=null;
    m.log(b,id,1200+i*70,base+(i===0?10:23)*hour);
  }
  delete b.reviewHours;
  try {
    await p.clock.setFixedTime(new Date(base+24*hour));
    await p.goto(pathToFileURL("dist/Biltong Timer.html").href);
    await action("backups");
    await p.setInputFiles("#restore",{name:"batch.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(state))});
    await save();await p.reload();await p.click("[data-hook=A1]");
    assert.match(await p.innerText("#pieceTime"),/24h 01m active/);
    await action("edit");
    assert.equal(await p.isChecked("[name=allHooks]"),false);
    await p.fill("[name=start]","2026-12-31T10:00");
    await p.check("[name=allHooks]");await save();await p.reload();
    for (const id of ids){
      await p.click("[data-hook="+id+"]");
      assert.match(await p.innerText("#pieceTime"),/24h 00m active/);
      await action("correct");
      assert.equal(await p.inputValue("[name=hangTime]"),"2026-12-31T10:00");
      await action("close");
    }
    await p.click("[data-hook=A1]");
    assert.equal(await p.locator(".waiting .weighClock").count(),1);
    await p.mouse.move(1,1);
    const issues=[];
    for(const [width,height] of [[1920,1080],[1920,985],[1536,780],[1280,645],[1240,900]]){
      await p.setViewportSize({width,height});
      const dims=await p.evaluate(()=>{
        const doc=document.documentElement, rack=document.querySelector(".rackScroll");
        const bottom=s=>Math.round(document.querySelector(s).getBoundingClientRect().bottom);
        return {width:doc.scrollWidth,height:doc.scrollHeight,actions:bottom(".hookActions"),
          rackScroll:rack.scrollHeight-rack.clientHeight,footer:bottom("footer")};
      });
      console.log(width,height,dims);
      await p.screenshot({path:".test-output/finish-"+width+".png",fullPage:true});
      if (dims.height>height||dims.width>width||dims.actions>height||dims.rackScroll>1) issues.push([width,height,dims]);
    }
    await action("correct");await p.fill("[name=hangTime]","2026-12-31T11:00");await save();
    assert.match(await p.innerText("#pieceTime"),/23h 00m active/);
    await p.click("[data-hook=C2]");
    assert.match(await p.innerText("#pieceTime"),/24h 00m active/);
    await action("edit");await p.check("[name=allHooks]");await save();
    await clock(48*hour-1);
    assert.equal(await p.locator(".disc .timeCaution").count(),0);
    assert.equal(await phase(),"blocked");await action("finish");
    assert.equal(await p.locator("dialog [type=submit]").count(),0);
    assert.match(await p.innerText("#modal"),/Finish locked/);
    await p.clock.setFixedTime(new Date(base+48*hour));
    await p.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
    assert.equal(await phase(),"warning");
    assert.equal(await p.innerText("dialog [type=submit]"),"Finish anyway");
    await action("close");
    const both="[data-hook=A1]:has(.weighClock):has(.timeCaution)";
    assert.equal(await p.locator(both).count(),1);
    assert.equal(await p.innerText("#editor .badge"),"Under 72 h");
    assert.match(await p.innerText("#pieceTime"),/Weight met · 24h 00m to 72 h · Safety unverified/);
    await p.screenshot({path:".test-output/hook-caution.png",fullPage:true});
    await p.click("[data-view=list]");
    assert.equal(await p.locator(both).count(),1);
    await p.click("[data-view=map]");
    await clock(72*hour-1);assert.equal(await phase(),"warning");
    assert.equal(await p.locator(both).count(),1);
    await p.fill("#grams","125");
    await p.clock.setFixedTime(new Date(base+72*hour));
    await p.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
    assert.equal(await phase(),"clear");
    assert.equal(await p.locator(".disc .timeCaution").count(),0);
    assert.equal(await p.locator(".reached .weighClock").count(),1);
    assert.equal(await p.innerText("#editor .badge"),"72 h+");
    assert.equal(await p.inputValue("#grams"),"125");
    await action("finish");assert.equal(await p.locator("dialog .finishNote").count(),0);
    await save();assert.match(await p.innerText("#clock"),/Finished/);
    assert.deepEqual(errors,[]);
    assert.deepEqual(issues,[]);
    console.log("Bulk hang time, desktop layouts and Finish checks passed.");
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
