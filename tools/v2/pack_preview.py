"""从一个 Git 提交生成独立的静态试玩 ZIP，不发布、不接入服务器或联机功能。"""
from pathlib import Path
import json, os, posixpath, re, subprocess, sys, tarfile, zipfile

root = Path(__file__).resolve().parents[2]
rev = subprocess.check_output(['git','rev-parse','--verify','HEAD'],cwd=root,text=True).strip()
out = Path(sys.argv[1]).resolve()
three = Path(sys.argv[2]).resolve() if len(sys.argv)>2 else root/'raw/qa1212/node_modules/three'
assert json.loads((three/'package.json').read_text(encoding='utf8'))['version']=='0.160.0'
cdn = 'https://cdn.jsdelivr.net/npm/three@0.160.0/'
files, deps = set(), set()
def js(module, src):
    for link in re.findall(r'''(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]''',src):
        if link=='three':
            deps.add('build/three.module.js')
        elif link.startswith('three/addons/'):
            deps.add('examples/jsm/'+link[len('three/addons/'): ])
        elif module.startswith('three/') and link.startswith('.'):
            deps.add(posixpath.normpath(posixpath.join(posixpath.dirname(module[6:]),link)))
tmp = out.with_suffix('.tmp')
def add(p,b):
    if p in files: return
    files.add(p)
    if p.endswith('.js'): js(p,b.decode('utf8'))
    if b.startswith(b'version https://git-lfs.github.com/'): raise ValueError(p)
    info=zipfile.ZipInfo(p)
    info.external_attr=0o100644<<16
    if p.endswith(('.js','.css','.txt','.md','.html','.json','.bin','.glb','.gltf')): info.compress_type=zipfile.ZIP_DEFLATED
    z.writestr(info,b,compresslevel=4)
with zipfile.ZipFile(tmp,'w') as z:
    proc=subprocess.Popen(['git','archive','--format=tar',rev,'v2','assets'],stdout=subprocess.PIPE,cwd=root)
    with tarfile.open(fileobj=proc.stdout,mode='r|') as stream:
        for member in stream:
            p=member.name
            if not member.isfile() or p.endswith('.blend') or (p.endswith('.html') and p!='v2/index.html'): continue
            if p.startswith('assets/tripo/') and p.endswith('.txt'): continue
            b=stream.extractfile(member).read()
            if p=='v2/index.html':
                assert cdn.encode() in b
                b=b.replace(cdn.encode(),b'../three/')
            add(p,b)
    assert proc.wait()==0
    while deps:
        p=deps.pop()
        assert not p.startswith(('/','..')) and (three/p).resolve().is_relative_to(three)
        add('three/'+p,(three/p).read_bytes())
    add('three/LICENSE',(three/'LICENSE').read_bytes())
    add('index.html','<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./v2/"><title>厦门玩具城</title><a href="./v2/">进入厦门玩具城</a>'.encode())
    add('build.txt',(rev+'\n').encode())
assert {'v2/index.html','v2/main.js','v2/data/grid.bin','v2/data/ridge.bin','three/build/three.module.js','three/examples/jsm/loaders/GLTFLoader.js'}<=files
with zipfile.ZipFile(tmp) as z:
    assert z.testzip() is None
os.replace(tmp,out)
print(rev,len(files),out.stat().st_size)
