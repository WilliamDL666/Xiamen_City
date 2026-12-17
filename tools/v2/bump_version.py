# 升 ?v= 版本号：python tools/v2/bump_version.py 976 977
# 工作区里所有文件都换号；暂存时只从「已提交的内容」换号，别的会话没提交的改动不带进来。跑完自己看 git diff --cached --stat，再 git commit（不带路径）
import re, subprocess, sys, os
a, b = sys.argv[1], sys.argv[2]; extra = sys.argv[3:]          # extra：漏升的更旧的号，一起换
pat = re.compile(rb'(\?v=)(?:' + '|'.join([a, *extra]).encode() + rb')(?![0-9])'); new = rb'\g<1>' + b.encode()
git = lambda *c, i=None: subprocess.run(['git', *c], input=i, capture_output=True, check=True).stdout
if git('diff', '--cached', '--name-only').strip(): sys.exit('暂存区里已经有别人的文件，先别升')
n = 0; lines = []
for f in git('ls-files', '-s', '-z', 'v2', 'tools/v2').split(b'\0'):
    if not f: continue
    meta, p = f.split(b'\t'); p = p.decode(); mode, sha, _ = meta.decode().split()
    if not p.endswith(('.js', '.html', '.css', '.mjs')) or p.endswith('bump_version.py'): continue
    src = git('cat-file', 'blob', sha); out = pat.sub(new, src)
    if out != src:
        h = git('hash-object', '-w', '--stdin', i=out).decode().strip(); lines.append(f'{mode} {h}\t{p}'); n += 1
git('update-index', '--index-info', i=('\n'.join(lines) + '\n').encode())
m = 0
for d in ('v2', 'tools/v2'):
    for f in os.listdir(d):
        p = d + '/' + f
        if not f.endswith(('.js', '.html', '.css', '.mjs')): continue
        src = open(p, 'rb').read(); out = pat.sub(new, src)
        if out != src: open(p, 'wb').write(out); m += 1
print('暂存', n, '个文件，工作区', m, '个文件')
