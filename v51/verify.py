#!/usr/bin/env python3
"""V5.1 内页外壳回归：外链、控制台、横向溢出、页头高度、对比度。

用法：
    python3 v51/verify.py            # 在仓库根目录运行
    python3 v51/verify.py --port 8942 --width 1280 390
依赖：pip install playwright，且本机有 Chromium/Chrome。
只读检查：不改任何页面，不需要联网（所有请求都指向 127.0.0.1）。
"""
import argparse
import http.server
import json
import pathlib
import socketserver
import sys
import threading

PAGES = [
    '/index.html',
    '/sample/index.html', '/vol2/index.html', '/vol3/index.html', '/vol4/index.html',
    '/vol5/index.html', '/vol6/index.html', '/vol7/index.html', '/vol8/index.html',
    '/sample/L0-01.html', '/vol2/L1-01.html', '/vol3/L2-01.html', '/vol4/L3-01.html',
    '/vol5/L4-01.html', '/vol6/L5-01.html', '/vol7/L6-01.html', '/vol8/L7-01.html',
]

CONTRAST = """() => {
  const parse = c => { const m=c.match(/rgba?\\(([^)]+)\\)/); if(!m) return null;
    const p=m[1].split(',').map(parseFloat); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; };
  const lum = c => { const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}; return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b); };
  const ratio=(a,b)=>{const l1=lum(a),l2=lum(b);return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);};
  const bgOf=el=>{let n=el;while(n){const c=parse(getComputedStyle(n).backgroundColor);if(c&&c.a>0.55)return c;n=n.parentElement;}return {r:5,g:8,b:14,a:1};};
  const out=[];
  [['article.lesson','body'],['.lesson-head h1','h1'],['.lesson-head .standfirst','standfirst'],
   ['.lesson-head .kicker','kicker'],['.lesson-head .byline','byline'],['article.lesson .eq','formula'],
   ['.lab-head h3','figure-title'],['.lab-foot','figure-caption'],['.foot','footer'],
   ['.topbar .topnav a','nav'],['.topbar .theme-toggle','theme-toggle']].forEach(([sel,name])=>{
    const el=document.querySelector(sel); if(!el)return; const cs=getComputedStyle(el); const fg=parse(cs.color); const bg=bgOf(el);
    out.push({name, ratio:+ratio(fg,bg).toFixed(2), color:cs.color, bg:'rgb('+bg.r+','+bg.g+','+bg.b+')'});
  });
  return out;
}"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', default='.')
    ap.add_argument('--port', type=int, default=8942)
    ap.add_argument('--width', type=int, nargs='+', default=[1280, 390])
    ap.add_argument('--chrome', default='/opt/google/chrome/chrome')
    ap.add_argument('--light', action='store_true', help='同时测日读模式（前两页）')
    args = ap.parse_args()
    root = str(pathlib.Path(args.root).resolve())

    from playwright.sync_api import sync_playwright

    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=root, **k)

        def log_message(self, *a):
            pass

    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(('127.0.0.1', args.port), Handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{args.port}'
    rows, failed = [], 0

    def run(browser, path, width, light=False):
        ctx = browser.new_context(viewport={'width': width, 'height': 900})
        if light:
            ctx.add_init_script("try{localStorage.setItem('ld-mode','light')}catch(e){}")
        pg = ctx.new_page()
        ext, errs = [], []
        pg.on('request', lambda r: ext.append(r.url) if not r.url.startswith(base) and not r.url.startswith('data:') else None)
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(base + path, wait_until='load', timeout=60000)
        pg.wait_for_timeout(2000)
        m = pg.evaluate("""() => {
          const h=document.querySelector('.topbar')||document.querySelector('.v5Header');
          return {sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth,
                  mode:document.documentElement.getAttribute('data-mode'),
                  header:h?Math.round(h.getBoundingClientRect().height):0};
        }""")
        c = pg.evaluate(CONTRAST) if path != '/index.html' else []
        ctx.close()
        return {'path': path, 'width': width, 'external': len(ext), 'errors': len(errs),
                'overflow': m['sw'] > m['cw'] + 1, 'mode': m['mode'], 'header': m['header'],
                'minContrast': min([x['ratio'] for x in c], default=None), 'contrast': c}

    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=args.chrome, args=['--no-sandbox'])
        for path in PAGES:
            for w in args.width:
                r = run(b, path, w)
                rows.append(r)
                if r['external'] or r['errors'] or r['overflow']:
                    failed += 1
        light_rows = []
        if args.light:
            for path in ('/vol2/L1-01.html', '/sample/index.html'):
                light_rows.append(run(b, path, args.width[0], light=True))
        b.close()
    srv.shutdown()

    print(f"{'page':24}{'w':>6}{'overflow':>10}{'ext':>5}{'err':>5}{'mode':>7}{'header':>7}{'minC':>7}")
    for r in rows:
        print(f"{r['path']:24}{r['width']:>6}{str(r['overflow']):>10}{r['external']:>5}{r['errors']:>5}"
              f"{str(r['mode']):>7}{r['header']:>7}{str(r['minContrast']):>7}")
    for r in light_rows:
        print(f"[light] {r['path']} {r['width']} overflow={r['overflow']} ext={r['external']} "
              f"err={r['errors']} mode={r['mode']} minC={r['minContrast']}")
    print(json.dumps({'runs': len(rows), 'failed': failed}, ensure_ascii=False))
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
