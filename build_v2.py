import re,sys
h=open('index.html',encoding='utf-8').read()
h=h.replace('<link rel="stylesheet" href="style.css?v=670">','<link rel="stylesheet" href="style.css?v=670">\n<link rel="stylesheet" href="theme-v2.css?v=%s">'%sys.argv[1])
h=re.sub(r'\s*<svg class="mtr".*?</svg>','',h,flags=re.S)
h=h.replace('content="#0f5c6b"','content="#062f3a"')
h=h.replace('<script src="app.js','<script src="theme-v2.js?v=%s" defer></script>\n<script src="app.js'%sys.argv[1],1) if False else h
h=h.replace('</body>','<script src="theme-v2.js?v=%s"></script>\n</body>'%sys.argv[1])
if len(sys.argv)>2 and sys.argv[2]=='v2': 
    h=h.replace('<title>','<title>[v2] ')
    open('v2.html','w',encoding='utf-8').write(h)
else:
    open('index.html','w',encoding='utf-8').write(h)
