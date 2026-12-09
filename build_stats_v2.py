import re,sys
h=open('stats.html',encoding='utf-8').read()
src=h
if 'theme-v2-stats' in h: sys.exit('already')
css='''/* theme-v2-stats */
@font-face{font-family:'Cairo';font-weight:200 900;font-display:swap;src:url('fonts/cairo-arabic.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC,U+200C-200E}
@font-face{font-family:'Cairo';font-weight:200 900;font-display:swap;src:url('fonts/cairo-latin.woff2') format('woff2');unicode-range:U+0000-00FF,U+2000-206F}
:root{--brand:#0e5566;--brand2:#062f3a;--gold:#e3a72f;--ink:#0d2830;--muted:#5a7480;--bg:#f2f6f7;--card:#fff;--line:#e1eaed}
body{font-family:"Cairo",system-ui,sans-serif;background:var(--bg);background-image:radial-gradient(800px 320px at 100% -60px,rgba(23,144,159,.10),transparent 70%)}
.top{background:linear-gradient(150deg,#05242d,#0a4455 55%,#12707f);border:0;border-radius:0 0 30px 30px;padding:calc(20px + env(safe-area-inset-top)) 18px 30px;box-shadow:0 10px 30px rgba(6,47,58,.25);position:relative;overflow:hidden}
.top::after{content:"";position:absolute;width:220px;height:220px;border-radius:50%;inset-inline-end:-70px;bottom:-120px;background:radial-gradient(circle,rgba(244,196,86,.30),transparent 68%)}
.top h1{font-size:21px;font-weight:800;position:relative;z-index:1}
.top p{color:#cfe8ec;position:relative;z-index:1}
.wrap{padding:16px 16px 40px}
.card{border-radius:24px;box-shadow:0 1px 2px rgba(6,47,58,.05),0 4px 14px rgba(6,47,58,.06);border:1px solid rgba(225,234,237,.9)}
h2{color:#062f3a;font-weight:800;font-size:16px;display:flex;align-items:center;gap:8px}
h2::before{content:"";width:5px;height:17px;border-radius:4px;background:linear-gradient(#f4c456,#e3a72f)}
.kpi{background:linear-gradient(150deg,#0a4455,#12707f);border-radius:20px;box-shadow:0 10px 22px rgba(10,68,85,.22)}
.kpi span{color:#cfe8ec}
.kpi b.miss{color:#f4c456}
.bar .n{color:#2b4651}
.bar .t{background:#e3edef;height:11px}
.bar .f{display:block;background:linear-gradient(90deg,#17909f,#f4c456)}
.bar .v{color:#062f3a}
.bar .v.fail{color:#7a5a05}
.lock input{border:1.6px solid #d3e3e7;border-radius:16px;background:#fff}
.lock input:focus{outline:3px solid rgba(23,144,159,.4)}
.lock button{background:linear-gradient(150deg,#12707f,#0a4455);color:#fff;border-radius:16px;box-shadow:0 8px 20px rgba(10,68,85,.28);min-height:48px}
.err{color:#9c2f15}
.more{border:1.6px solid #cfe3e7;background:#f1f8f9;color:#0a4455;border-radius:16px}
.lockbar button{border:1.4px solid var(--line);border-radius:99px;color:#0a4455}
.empty{background:#fff;border:1.5px dashed #c7dde2;border-radius:20px}
'''
h=h.replace('</style>',css+'</style>',1)
h=h.replace('content="#123a6b"','content="#062f3a"')
out=sys.argv[1] if len(sys.argv)>1 else 'stats-v2.html'
open(out,'w',encoding='utf-8').write(h)
