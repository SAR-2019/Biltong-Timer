const test=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync,existsSync}=require("node:fs");
const {createHash}=require("node:crypto");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>readFileSync(path.join(root,file),"utf8");

test("the published downloads, SHA-256 manifest and PowerShell examples agree",()=>{
  const files=["Biltong Timer.exe","Biltong Timer.html"];
  const hashes=files.map(name=>{
    const hash=createHash("sha256").update(readFileSync(path.join(root,"dist",name))).digest("hex").toUpperCase();
    return {name,hash};
  });
  const manifest=read("dist/SHA256SUMS.txt").trim().split(/\r?\n/);
  assert.deepEqual(manifest,hashes.map(({name,hash})=>hash+"  "+name));
  const readme=read("README.md");
  for (const {name,hash} of hashes)
    assert.ok(readme.includes("(Get-FileHash '.\\"+name+"').Hash -eq '"+hash+"'"),name);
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
