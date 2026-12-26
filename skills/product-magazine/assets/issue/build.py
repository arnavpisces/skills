"""Build one edition from the surrounding Source directory. Keep proofs separate."""
from pathlib import Path
import os
import json
import shutil
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
WORK = ROOT / "Proofs"
RUNTIME = Path.home() / ".cache/codex-runtimes/codex-primary-runtime/dependencies"


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def finish(info):
    from pypdf import PdfReader, PdfWriter
    from pypdf.generic import IndirectObject, NameObject
    pages = info["chapters"]
    # Retain the browser's original tagged document and destination objects.
    doc = PdfWriter(WORK / "proof.pdf", incremental=True, strict=True)
    require(len(doc.pages) == len(pages), "Unexpected print pagination")
    doc.root_object[NameObject("/Version")] = NameObject("/1.7")
    doc.add_metadata({"/Title":info["title"], "/Creator":"Product Magazine"})
    doc.root_object[NameObject("/PageLayout")] = NameObject("/SinglePage")
    for i, page in enumerate(pages):
        doc.add_outline_item(f"{i+1:02}   {page['title']}", i)
    pdf = WORK / "Magazine.pdf"
    doc.write(pdf)
    result = PdfReader(pdf, strict=True)
    for obj_id in result.xref[0]:
        require(result.get_object(IndirectObject(obj_id,0,result)) is not None, f"Missing PDF object {obj_id}")
    require(len(result.pages)==len(result.outline)==len(pages), "Check page count and bookmarks")
    dest = {str(k).lstrip("/"):result.get_destination_page_number(v)
            for k,v in result.named_destinations.items()}
    expected = {p["id"]:i for i,p in enumerate(pages)}
    links = 0
    for i, page in enumerate(result.pages):
        require(result.get_destination_page_number(result.outline[i])==i, f"Bookmark on page {i+1}")
        require(abs(float(page.mediabox.height)-800)<1 and abs(float(page.mediabox.width)-600)<1, "Check trim")
        seen=set()
        for ref in page.get("/Annots", []):
            obj = ref.get_object()
            if "/Dest" in obj:
                key = str(obj["/Dest"]).lstrip("/")
                require(key in expected and dest.get(key)==expected[key], f"Misrouted PDF link to {key}")
                seen.add("#"+key)
            elif "/URI" in obj.get("/A", {}):
                seen.add(str(obj["/A"]["/URI"]))
        for url in pages[i]["links"]:
            if url.startswith("#"):
                require(url in seen, f"Missing PDF link {url} on page {i+1}")
        require(sum(not u.startswith("#") for u in seen) >=
                len(set(u for u in pages[i]["links"] if not u.startswith("#"))),
                f"Check external PDF links on page {i+1}")
        links += len(seen)
    print(f"Strict PDF read passed. {len(pages)} bookmarks and {links} page destinations.")
    return pdf


def proofs(info, file):
    import pypdfium2 as pdfium
    from PIL import Image
    pdf = pdfium.PdfDocument(file)
    count=len(pdf)
    cols = min(5,count)
    rows = (count+cols-1)//cols
    gallery = Image.new("RGB",(cols*308+8,rows*408+8),"#27272b")
    picks = [0]+[i for i,p in enumerate(info["chapters"]) if i and p["preview"]]
    if len(picks)==1:
        picks += list(range(1,min(count,4)))
    picks=picks[:5]
    preview=Image.new("RGB",(len(picks)*412+30,568),"#242428")
    for i,page in enumerate(pdf):
        proof=page.render(scale=1.8).to_pil().convert("RGB")
        proof.save(WORK / f"page-{i+1:03}.png")
        gallery.paste(proof.resize((300,400),Image.Resampling.LANCZOS),
                      (8+308*(i%cols),8+408*(i//cols)))
        if i in picks:
            preview.paste(proof.resize((390,520),Image.Resampling.LANCZOS),
                          (26+412*picks.index(i),24))
    gallery.save(WORK/"All pages.jpg",quality=93)
    preview.save(WORK/"Preview.jpg",quality=95)
    pdf.close()


def main():
    env=os.environ.copy()
    deps=RUNTIME/"node/node_modules"
    if deps.is_dir():
        env["NODE_PATH"]=os.pathsep.join(filter(None,[str(deps),env.get("NODE_PATH")]))
    node=shutil.which("node") or str(RUNTIME/"node/bin/node")
    WORK.mkdir(exist_ok=True)
    run=subprocess.run([node,str(HERE/"render.cjs"),str(WORK)],cwd=HERE,env=env)
    if run.returncode:
        raise SystemExit("Build stopped. Inspect the diagnostics and Proofs directory. Final files were left alone.")
    info=json.loads((WORK/"issue.json").read_text())
    pdf=finish(info)
    proofs(info,pdf)
    for name in [pdf.name,"Reader.html","Preview.jpg"]:
        (WORK/name).replace(ROOT/name)
    print("Ready for visual review:", WORK/"All pages.jpg")


if __name__=="__main__":
    try:
        import pypdf, pypdfium2, PIL
    except ImportError:
        python=RUNTIME/"python/bin/python3"
        if python.is_file() and Path(sys.executable).resolve()!=python.resolve():
            os.execv(str(python),[str(python),str(Path(__file__).resolve())])
        raise SystemExit("Use a Python environment containing pypdf, pypdfium2 and Pillow.")
    main()
