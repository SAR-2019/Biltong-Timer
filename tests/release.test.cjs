const test=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync,existsSync}=require("node:fs");
const {createHash}=require("node:crypto");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>readFileSync(path.join(root,file),"utf8");

test("the manifest covers both builds and the Windows release links and checksums agree",()=>{
  const files=["Biltong Timer.exe","Biltong Timer.html"];
  const hashes=files.map(name=>{
    const hash=createHash("sha256").update(readFileSync(path.join(root,"dist",name))).digest("hex").toUpperCase();
    return {name,hash};
  });
  const manifest=read("dist/SHA256SUMS.txt").trim().split(/\r?\n/);
  assert.deepEqual(manifest,hashes.map(({name,hash})=>hash+"  "+name));
  const readme=read("README.md");
  const asset="Biltong-Timer.exe";
  const version="v1.11";
  const link="https://github.com/SAR-2019/Biltong-Timer/releases/download/"+version+"/"+asset;
  assert.ok(readme.includes("releases/tag/"+version+")"));
  assert.ok(read("src/Desktop.cs").includes('AssemblyVersion("'+version.slice(1)+'.0.0")'));
  assert.ok(read("dist/Biltong Timer.html").includes("Biltong Timer "+version.slice(1)+" · Licences"));
  for (const doc of [readme,read("docs/User-guide.md")])
    assert.ok(doc.includes("]("+link+")"),"Direct Windows download");
  const download=readme.split("## First batch")[0];
  assert.doesNotMatch(download,/\.(html|zip)\b/i);
  const command="(Get-FileHash .\\"+asset+").Hash";
  assert.ok(download.includes("\n"+command+"\n"));
  assert.ok(download.includes(command+" -eq '"+hashes[0].hash+"'"));
  assert.ok(readme.includes("\n"+hashes[0].hash+"\n"));
});

test("local links in the README and guide resolve",()=>{
  for (const file of ["README.md","docs/User-guide.md"]) {
    const links=read(file).matchAll(/\]\(([^)]+)\)/g);
    for(const [,link] of links) {
      if (/^https?:/.test(link)) continue;
      const target=path.resolve(root,path.dirname(file),decodeURIComponent(link.split("#")[0]));
      assert.ok(existsSync(target),file+" links to missing "+link);
    }
  }
});
