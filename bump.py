#!/usr/bin/env python3
"""bump.py NEWVER NEWAPPQUERY NEWSHELL NEWV — e.g. bump.py 2026-12-14-5100 1626 1467 683"""
import re, sys
ver, appq, shell, V = sys.argv[1:5]
def sub(fn, pat, rep):
    s = open(fn, encoding='utf-8').read()
    s2, n = re.subn(pat, rep, s, count=1)
    assert n == 1, (fn, pat)
    open(fn, 'w', encoding='utf-8').write(s2)
sub('version.js', r"GAHAR_VERSION='[^']*'", "GAHAR_VERSION='%s'" % ver)
sub('index.html', r"app\.js\?v=\d+", "app.js?v=%s" % appq)
sub('sw.js', r"gshell-v\d+", "gshell-v%s" % shell)
sub('app.js', r"const V='\d+'", "const V='%s'" % V)
print('bumped', ver, appq, shell, V)
