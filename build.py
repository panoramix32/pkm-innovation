#!/usr/bin/env python3
"""Assembles site/index.html from the files in src/. No dependencies: python3 build.py"""
import pathlib
root = pathlib.Path(__file__).parent
src = root / 'src'
rd = lambda n: (src / n).read_text(encoding='utf-8')
TITLE = 'Κεντρική Μακεδονία, οικοσύστημα καινοτομίας'
DESCRIPTION = 'Πρωτότυπο βιτρίνας του οικοσυστήματος καινοτομίας της Κεντρικής Μακεδονίας για οθόνη έκθεσης.'
FONTS = 'https://fonts.googleapis.com/css2?family=Sofia+Sans+Condensed:wght@600;700;800&family=Sofia+Sans:wght@400;500;600;700&display=swap'
tokens, overrides = rd('skin-n.css').split('/*@after*/')
scripts = ''.join('<script>\n' + rd(f) + '</script>\n' for f in ('map.js', 'data.js', 'core.js', 'europe.js', 'qr.js', 'en.js', 'show.js', 'stagekit.js', 'skin-n.js'))
html = f"""<!DOCTYPE html>
<html lang="el">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>{TITLE}</title>
<meta name="description" content="{DESCRIPTION}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="{FONTS}" rel="stylesheet">
<style>
{tokens}
{rd('base.css')}
{rd('show.css')}
{rd('stage.css')}
{overrides}
</style>
</head>
<body>
<div id="app"><noscript>Το πρωτότυπο χρειάζεται JavaScript.</noscript></div>
{scripts}<script>PKM.boot({{}});</script>
</body>
</html>
"""
(root / 'site').mkdir(exist_ok=True)
(root / 'site' / 'index.html').write_text(html, encoding='utf-8')
print('site/index.html', len(html) // 1024, 'KB')
