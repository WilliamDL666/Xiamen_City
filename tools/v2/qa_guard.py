# 测试时看着内存（地编 2026-12-24）：每 2 秒量一次空闲内存，低于 1.2 GB 就让测试页自己关掉（跳到空白页），记下时间和谁占得多，然后退出。
# 顺便收页面发来的截图（端口 8768，和原来的收图服务一样），所以测试只开这一个。
# 用法（后台开，它一退出就说明停了或出事了）：python -X utf8 tools/v2/qa_guard.py <存图的文件夹> [--low 1.2] [--start 6]
#   --test 8：自测，8 秒后假装内存低了，看页面会不会自己关
#   空闲不到 --start GB 就不开（退出码 2）；内存低了退出码 3。记录写在 <存图的文件夹>/内存记录.txt
# 页面那边：import('/tools/v2/qa_guard.js')，qa_mall.js、qa_zhonghua.js 已经自动带上；最好页面一打开就先引它，加载那一分钟也看着。
import http.server, base64, sys, os, urllib.parse, ctypes, threading, time, subprocess, json, argparse
ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('--low', type=float, default=1.2); ap.add_argument('--start', type=float, default=6); ap.add_argument('--port', type=int, default=8768); ap.add_argument('--test', type=float, default=0); A = ap.parse_args()
os.makedirs(A.dir, exist_ok=True)
class MS(ctypes.Structure): _fields_ = [('n', ctypes.c_ulong), ('load', ctypes.c_ulong)] + [(k, ctypes.c_ulonglong) for k in ('tot', 'free', 'tp', 'fp', 'tv', 'fv', 'ev')]
def free():
    m = MS(); m.n = ctypes.sizeof(m); ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)); return m.free / 2 ** 30
def note(t):
    t = time.strftime('%m-%d %H:%M:%S ') + t; print(t, flush=True); open(os.path.join(A.dir, '内存记录.txt'), 'a', encoding='utf8').write(t + '\n')
def top():
    try:
        o = subprocess.run(['tasklist', '/fo', 'csv', '/nh'], capture_output=True, timeout=8).stdout.decode('mbcs', 'replace'); D = {}
        for l in o.splitlines():
            q = l.strip('"').split('","')
            if len(q) >= 5: D[q[0]] = D.get(q[0], 0) + int(''.join(c for c in q[4] if c.isdigit()) or 0) / 2 ** 20
        return '、'.join(f'{k} {v:.1f}' for k, v in sorted(D.items(), key=lambda q: -q[1])[:4])
    except Exception: return '没量到'
stop, closed, seen, low = threading.Event(), threading.Event(), {'t': 0}, [99, '']
class H(http.server.BaseHTTPRequestHandler):
    def out(s, code=200, body=b''):
        s.send_response(code); s.send_header('Access-Control-Allow-Origin', '*'); s.send_header('Access-Control-Allow-Headers', '*'); s.send_header('Cache-Control', 'no-store'); s.send_header('Content-Length', str(len(body))); s.end_headers(); s.wfile.write(body)
    def do_OPTIONS(s): s.out(204)
    def do_GET(s):          # /wait：挂着等，内存低了马上回；平时 20 秒回一次。不用定时器问，因为页面藏在后面时定时器会被浏览器放慢
        seen['t'] = time.time()
        if s.path.startswith('/closed'): closed.set(); return s.out()
        if s.path.startswith('/wait'): stop.wait(20)
        s.out(200, json.dumps({'free': round(free(), 2), 'stop': stop.is_set(), 'low': A.low}).encode())
    def do_POST(s):
        n = os.path.basename(urllib.parse.unquote(s.path)); b = s.rfile.read(int(s.headers['Content-Length'])).split(b',', 1)[1]; open(os.path.join(A.dir, n), 'wb').write(base64.b64decode(b)); s.out()
    def log_message(s, *a): pass
f0 = free()
if f0 < A.start: note(f'空闲 {f0:.1f} GB，不到 {A.start} GB，先别开页面'); sys.exit(2)
import socket
with socket.socket() as k:          # Windows 允许两个程序占同一个端口，先问一声，免得图发到别人那里
    if k.connect_ex(('127.0.0.1', A.port)) == 0: note(f'端口 {A.port} 已经有人在用（别的会话在测试？）'); sys.exit(4)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', A.port), H); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
note(f'开始看着，空闲 {f0:.1f} GB，低于 {A.low} GB 就停')
T0 = time.time()
while True:
    f = .9 if A.test and time.time() - T0 > A.test else free()
    if f < low[0]: low[:] = [f, time.strftime('%H:%M:%S')]
    if f < A.low:
        stop.set(); note(f'空闲只剩 {f:.2f} GB，让页面关掉；占得多的（GB）：{top()}'); page = time.time() - seen['t'] < 60
        note('页面自己关了' if closed.wait(20 if page else 1) else '页面 20 秒没回应，要手动停' if page else '没有页面连着'); time.sleep(3); note(f'现在空闲 {free():.1f} GB'); sys.exit(3)
    time.sleep(2)
