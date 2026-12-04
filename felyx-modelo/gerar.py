#!/usr/bin/env python3
"""Gera /app-barbara/app.html a partir da página do Felyx (jarvis-leandro/app/full.html).
04/12/2026 (Leandro): "Layout IGUALZINHO ao Felyx", "Mantém cores e elementos", "posições e recursos idênticos".
A disposição e os recursos vêm do Felyx; planeta, cores, fonte, ícones, Receitas, login e dados são da Barbara.
Uso: python3 felyx-modelo/gerar.py ../jarvis-leandro/app/full.html app.html
"""
import sys,re
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new,count=1):
    global s
    n=s.count(old)
    if n<count: raise SystemExit(f'não achei ({n}): {old[:80]!r}')
    s=s.replace(old,new) if count==0 else s.replace(old,new,count)
# 1) tudo que é relativo resolve na pasta do Felyx; a Barbara entra antes de qualquer script do Felyx
head_extra=('<base href="/jarvis-leandro/app/">'
 '<script src="/app-barbara/assets/github-transport.js?v=personal20261201"></script>'
 '<script src="/app-barbara/felyx-modelo/barbara-adapter.js?v=20261204"></script>')
tail_head=('<link rel="stylesheet" href="/app-barbara/felyx-modelo/barbara.css?v=20261204">'
 '<script src="/app-barbara/felyx-modelo/barbara-ui.js?v=20261204" defer></script></head>')
s=re.sub(r'<head>',lambda m:'<head>'+head_extra,s,count=1)
s=s.replace('</head>',tail_head,1)
# 2) paleta: cores fixas do Felyx viram as da Barbara
for a,b in [('#d6ff1a','#70EAFF'),('#D6FF1A','#70EAFF'),('214,255,26','112,234,255'),('#06070a','#0A1334'),('#0a0b0e','#0A1334'),('#e1fe06','#70EAFF'),('225,254,6','112,234,255'),('#hud[data-tab="home"]{background:#000}','#hud[data-tab="home"]{background:#0A1334}'),('z-index:1;background:#000}','z-index:1;background:transparent}'),('rgba(6,7,10,','rgba(10,19,52,'),('rgba(8,9,11,.96)','rgba(10,19,52,.96)')]:
    s=s.replace(a,b)
# textos que o cliente vê
for a,b in [('Fale com o Felyx','Fale com a Barbara')]:
    s=s.replace(a,b)
# 3) sair volta para o login da Barbara
rep("location.replace('./' + location.search); };","window.barbaraLogin(); };")
s=re.sub(r'<title>[^<]*</title>','<title>Barbara iA</title>',s,count=1)
open(dst,'w',encoding='utf-8').write(s)
print('ok',len(s))
