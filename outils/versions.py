#!/usr/bin/env python3
"""Donne à chaque CSS et JS une adresse qui change avec son contenu (styles.css?v=1a2b3c4d).

Sans cela, GitHub Pages laisse chaque fichier 10 minutes en cache : juste après une mise
en ligne, un visiteur peut recevoir la nouvelle page avec l'ancienne feuille de style.

À lancer avant chaque commit qui touche un CSS ou un JS :  python3 outils/versions.py
Avec --verifier, ne change rien et signale les pages qui ne sont pas à jour.
"""
import hashlib, json, pathlib, re, sys

ici = pathlib.Path(__file__).resolve().parent.parent
v = lambda f: hashlib.sha256((ici / f).read_bytes()).hexdigest()[:8]
# Les modules s'importent entre eux : une carte d'import leur donne leur version sans toucher au code
modules = sorted(f'3d/{p.name}' for p in (ici / '3d').glob('*.js') if p.name != 'boot.js')
carte = '<script type="importmap">' + json.dumps({'imports': {f'./{m}': f'./{m}?v={v(m)}' for m in modules}}, separators=(',', ':')) + '</script>'

retard = []
for page in sorted(ici.glob('*.html')):
    avant = page.read_text(encoding='utf8')
    s = re.sub(r'((?:href|src)=")((?!https?:|//)[^"?]+\.(?:css|js))(?:\?v=\w+)?"', lambda m: f'{m[1]}{m[2]}?v={v(m[2])}"', avant)
    if '3d/boot.js' in s:
        s = re.sub(r'\n[ \t]*<script type="importmap">.*?</script>', '', s)
        s = re.sub(r'(\n[ \t]*)(<script src="ptr-head-guard\.js)', lambda m: m[1] + carte + m[1] + m[2], s, count=1)
        assert carte in s, page.name
    if s != avant:
        retard.append(page.name)
        if '--verifier' not in sys.argv: page.write_text(s, encoding='utf8')
print(('À mettre à jour : ' if '--verifier' in sys.argv else 'Mises à jour : ') + ', '.join(retard) if retard else 'Toutes les pages sont à jour.')
sys.exit(bool(retard) and '--verifier' in sys.argv)
