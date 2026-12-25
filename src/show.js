/* Showcase kit for round 2: bilingual helpers, Europe locator, region map, "who / where / how" building blocks.
   Loaded after core.js; the five showcase designs compose their home pages from these. */
(function () {
  const P = PKM, D = P.D, S = P.state, EN = window.PKM_EN, EU = window.PKM_EU, M = window.PKM_MAP, QR = window.PKM_QR, e = P.esc;
  S.lang = 'en';
  try { const l = localStorage.getItem('pkm-demo-lang'); if (l === 'el' || l === 'en') S.lang = l; } catch (er) { }
  S.show = { ch: 0, unit: null, sector: null, kind: null, sel: null, persona: 'investor', group: 'kind', auto: false, path: null };
  const en = () => S.lang === 'en';
  const t = (el, enS) => en() ? enS : el;
  const isSu = o => o._type === 'startups';
  const oname = o => isSu(o) ? o.n : en() && EN.orgs[o.id] ? EN.orgs[o.id][0] : o.n;
  const oabout = o => isSu(o) ? (en() ? EN.startups[o.id] : o.what) : en() && EN.orgs[o.id] ? EN.orgs[o.id][1] : o.about;
  const okind = o => isSu(o) ? 'startup' : o.kind;
  const uname = id => en() ? EN.units[id].n : EN.units[id].el;
  const ublurb = id => en() ? EN.units[id].blurb : D.units.find(u => u.id === id).blurb;
  const sname = id => en() ? EN.sectors[id].n : P.lab(D.sectors, id);
  const sneed = id => en() ? EN.sectors[id].need : D.sectors.find(s => s.id === id).need;
  const stech = id => en() ? EN.sectors[id].tech : D.sectors.find(s => s.id === id).tech;
  const kname = k => en() ? EN.kinds[k] : EN.kindsEl[k];
  const KINDS = ['university', 'research', 'innovation', 'support', 'company', 'infra', 'startup'];
  const members = k => k === 'startup' ? D.startups : D.orgs.filter(o => o.kind === k);
  const all = () => [...D.orgs, ...D.startups];
  const num = n => Number(n).toLocaleString(en() ? 'en-GB' : 'el-GR');

  /* where: Europe locator */
  const TH = [22.94, 40.64];
  const hav = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b[1] - a[1]) * r, dLo = (b[0] - a[0]) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  const HUBS = [['Athens', 'Αθήνα', 23.73, 37.98], ['Sofia', 'Σόφια', 23.32, 42.70], ['Istanbul', 'Κωνσταντινούπολη', 28.98, 41.01], ['Belgrade', 'Βελιγράδι', 20.45, 44.79], ['Bucharest', 'Βουκουρέστι', 26.10, 44.43], ['Vienna', 'Βιέννη', 16.37, 48.21], ['Munich', 'Μόναχο', 11.58, 48.14], ['Milan', 'Μιλάνο', 9.19, 45.46], ['Brussels', 'Βρυξέλλες', 4.35, 50.85]]
    .map(h => ({ en: h[0], el: h[1], lon: h[2], lat: h[3], km: Math.round(hav(TH, [h[2], h[3]]) / 10) * 10, side: { Brussels: 'r', Vienna: 'r', Sofia: 'r', Bucharest: 't', Athens: 'r', Istanbul: 't' }[h[0]] || 'l' }));
  const EUVB = [300, 205, 700, 600];
  const ep = (lon, lat) => [(lon - EU.lon0) * EU.k * EU.s, (EU.lat1 - lat) * EU.s];
  function locator(o) {
    o = o || {}; const [tx, ty] = ep(TH[0], TH[1]), vb = o.vb || EUVB, f = o.f || vb[2] / 1000;
    const hubs = o.hubs === false ? '' : HUBS.map(h => { const [x, y] = ep(h.lon, h.lat), sd = h.side; return `<g class="eu-hub"><line x1="${tx.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${6 * f}"/><text x="${(x + (sd === 'l' ? -12 : sd === 'r' ? 12 : 0) * f).toFixed(1)}" y="${(y + (sd === 't' ? -14 : 6) * f).toFixed(1)}" text-anchor="${sd === 'l' ? 'end' : sd === 'r' ? 'start' : 'middle'}" style="font-size:${21 * f}px">${en() ? h.en : h.el} <tspan>${num(h.km)} km</tspan></text></g>`; }).join('');
    return `<svg class="eu" viewBox="${vb.join(' ')}"${o.slice ? ' preserveAspectRatio="xMidYMid slice"' : ''} role="img" aria-label="${t('Η θέση της Κεντρικής Μακεδονίας στην Ευρώπη', 'Where Central Macedonia is in Europe')}"><path class="eu-land" d="${EU.land}"/><path class="eu-gr" d="${EU.greece}"/><path class="eu-reg" d="${EU.region}"/>${hubs}<circle class="eu-pulse" cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${16 * f}"/><circle class="eu-th" cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${7 * f}"/><text class="eu-thl" x="${(tx - 18 * f).toFixed(1)}" y="${(ty + 8 * f).toFixed(1)}" text-anchor="end" style="font-size:${27 * f}px">${t('Θεσσαλονίκη', 'Thessaloniki')}</text></svg>`;
  }

  /* where exactly: the seven Regional Units */
  const proj = (lon, lat) => [(lon - M.lon0) * M.k * M.s, (M.lat1 - lat) * M.s];
  const PTS = D.orgs.map((o, i) => { const [x, y] = proj(o.lon, o.lat); return { o, x, y, near: D.orgs.slice(0, i).filter(p => Math.abs(p.lon - o.lon) < 0.006 && Math.abs(p.lat - o.lat) < 0.005).length }; });
  const FULL = [-24, -24, M.w + 48, M.h + 48];
  const URBAN = (() => { const a = proj(22.76, 40.74), b = proj(23.14, 40.46); return [a[0], a[1], b[0] - a[0], b[1] - a[1]]; })();
  const vbFor = u => u === 'urban' ? URBAN.slice() : u && M.units[u] ? (b => [b[0] - 30, b[1] - 30, b[2] - b[0] + 60, b[3] - b[1] + 60])(M.units[u].bbox) : FULL.slice();
  function regionMap(o) {
    o = Object.assign({ key: 'main', unit: S.show.unit, sector: S.show.sector, kind: S.show.kind, sel: S.show.sel, points: true, bubbles: true, labels: true }, o || {});
    const vb = o.vb || vbFor(o.unit), bw = o.baseW || vb[2], wide = bw > 640, r = Math.max(bw / 105, 1.6);
    const vis = PTS.filter(p => (!o.kind || p.o.kind === o.kind) && (!o.sector || p.o.sectors.includes(o.sector)));
    const shapes = D.units.map(u => { const hot = o.sector && u.focus.includes(o.sector); return `<path d="${M.units[u.id].d}" class="rm-u${o.unit === u.id ? ' on' : ''}${hot ? ' hot' : ''}${o.unit && o.unit !== u.id ? ' dim' : ''}" data-act="s-unit" data-v="${u.id}" tabindex="0" role="button" aria-label="${uname(u.id)}"/>`; }).join('');
    const labels = o.labels && wide ? D.units.map(u => { const c = M.units[u.id].c, n = vis.filter(p => p.o.unit === u.id).length; return `<g class="rm-l" transform="translate(${c[0]},${c[1]})"><text y="${-r * 1.9}" style="font-size:${bw / 46}px">${uname(u.id)}</text>${o.bubbles && n ? `<g class="rm-b" data-act="s-unit" data-v="${u.id}"><circle r="${r * 1.7}"/><text y="${r * 0.55}" style="font-size:${r * 1.6}px">${n}</text></g>` : ''}</g>`; }).join('') : '';
    const pts = o.points && (!wide || o.allPoints) ? vis.filter(p => o.allPoints || !o.unit || p.o.unit === o.unit).map(p => { const a = p.near * 2.4, d = p.near && !wide ? r * 1.2 * Math.sqrt(p.near) : 0; return `<circle class="rm-p k-${p.o.kind}${o.sel === p.o.id ? ' on' : ''}" cx="${(p.x + Math.cos(a) * d).toFixed(1)}" cy="${(p.y + Math.sin(a) * d).toFixed(1)}" r="${(wide ? r * 0.55 : r).toFixed(1)}" data-act="s-org" data-v="${p.o.id}" tabindex="0" role="button" aria-label="${e(oname(p.o))}"/>`; }).join('') : '';
    return `<svg class="rm" data-key="${o.key}" data-vb="${vb.map(v => v.toFixed(1)).join(' ')}" viewBox="${vb.map(v => v.toFixed(1)).join(' ')}" role="group" aria-label="${t('Χάρτης Κεντρικής Μακεδονίας', 'Map of Central Macedonia')}">${shapes}${pts}${labels}</svg>`;
  }
  /* animate viewBox changes between renders */
  const lastVB = {};
  function tween() {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('svg.rm[data-key]').forEach(svg => {
      const key = svg.dataset.key, to = svg.dataset.vb.split(' ').map(Number), from = lastVB[key]; lastVB[key] = to;
      if (still || !from || from.every((v, i) => Math.abs(v - to[i]) < 0.5)) return;
      const t0 = performance.now(), dur = 650;
      const step = now => { if (!svg.isConnected) return; const k = Math.min(1, (now - t0) / dur), q = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; svg.setAttribute('viewBox', from.map((v, i) => (v + (to[i] - v) * q).toFixed(1)).join(' ')); if (k < 1) requestAnimationFrame(step); };
      svg.setAttribute('viewBox', from.join(' ')); requestAnimationFrame(step);
    });
  }

  /* who */
  const whoBars = o => { const max = Math.max(...KINDS.map(k => members(k).length)); return `<ul class="who${o && o.cls ? ' ' + o.cls : ''}">${KINDS.map(k => { const n = members(k).length; return `<li><button type="button" class="${S.show.kind === k ? 'on' : ''}" data-act="s-kind" data-v="${k}" aria-pressed="${S.show.kind === k}"><i class="dot k-${k}"></i><span>${kname(k)}</span><em style="--w:${n / max * 100}%"></em><b>${n}</b></button></li>`; }).join('')}</ul>`; };
  const memberList = (k, max) => { const list = (k ? members(k) : all()).filter(o => !S.show.unit || o.unit === S.show.unit).filter(o => !S.show.sector || o.sectors.includes(S.show.sector)); return `<ul class="mlist">${list.slice(0, max || 99).map(o => `<li><button type="button" class="${S.show.sel === o.id ? 'on' : ''}" data-act="s-org" data-v="${o.id}"><i class="dot k-${okind(o)}"></i><span>${e(oname(o))}</span></button></li>`).join('') || `<li class="none">${t('Καμία εγγραφή με αυτά τα φίλτρα.', 'Nothing matches these filters.')}</li>`}</ul>`; };
  function orgCard(id, cls) {
    const o = P.byId[id]; if (!o) return '';
    const web = o.web, k = okind(o);
    return `<div class="s-card ${cls || ''}" role="dialog" aria-label="${e(oname(o))}"><button type="button" class="x" data-act="s-close" aria-label="${t('Κλείσιμο', 'Close')}">${P.icon('close')}</button><p class="kicker"><i class="dot k-${k}"></i>${isSu(o) && en() ? EN.origin[o.origin] || 'Startup' : en() ? EN.kind1[k] : isSu(o) ? 'Startup / τεχνοβλαστός' : P.KIND[o.kind]}</p><h3>${e(oname(o))}</h3><p>${e(oabout(o))}</p><dl><div><dt>${t('Περιοχή', 'Location')}</dt><dd>${uname(o.unit)}${!isSu(o) && !en() && o.addr ? ' · ' + e(o.addr) : ''}</dd></div><div><dt>${t('Πεδία', 'Fields')}</dt><dd>${o.sectors.map(sname).join(', ')}</dd></div>${!isSu(o) && o.services.length ? `<div><dt>${t('Υπηρεσίες', 'Services')}</dt><dd>${o.services.map(s => en() ? EN.services[s] : P.lab(D.services, s)).join(', ')}</dd></div>` : ''}</dl><div class="s-card__a"><a class="btn btn--primary" href="#${o.id}">${t('Πλήρης καρτέλα', 'Full profile (Greek)')}${P.icon('arrow')}</a>${web ? `<a class="btn" href="${e(web)}" target="_blank" rel="noopener">${e(web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}${P.icon('ext')}</a>` : ''}</div></div>`;
  }

  /* how */
  const PATHS = [
    { id: 'invest', who: ['investor', 'company'], route: 'odigos-invest', n: ['Επένδυση ή εγκατάσταση', 'Invest or set up operations'], d: ['Τεχνολογικά πάρκα, οργανωμένοι υποδοχείς και ένα σημείο πρώτης επαφής στην Περιφέρεια.', 'Technology parks, organised industrial areas and one first point of contact at the Region.'], kinds: ['innovation', 'infra', 'company'] },
    { id: 'rnd', who: ['company', 'researcher', 'investor'], route: 'odigos-partner', n: ['Ερευνητική συνεργασία', 'Partner on research'], d: ['Βρείτε ινστιτούτο ή εργαστήριο ανά τεχνολογικό πεδίο και αναπτύξτε μαζί του.', 'Find an institute or lab by technology field and co-develop with it.'], kinds: ['research', 'university'] },
    { id: 'talent', who: ['company', 'investor', 'talent'], route: 'dexiotites', n: ['Στελέχωση ομάδας', 'Build a team'], d: ['Τρία πανεπιστήμια με σχολές μηχανικών και πληροφορικής, πρακτική άσκηση και κατάρτιση.', 'Three universities with engineering and computing schools, internships and training.'], kinds: ['university'] },
    { id: 'pilot', who: ['startup', 'company'], route: 'diktyosi', n: ['Πιλοτική εφαρμογή με τη βιομηχανία', 'Pilot with local industry'], d: ['Προκλήσεις ανοιχτής καινοτομίας και αιτήματα συνεργασίας από επιχειρήσεις της Περιφέρειας.', 'Open-innovation challenges and collaboration requests from the Region’s companies.'], kinds: ['company', 'support'] },
    { id: 'consortium', who: ['researcher', 'startup', 'company'], route: 'xrimatodotiseis', n: ['Κοινοπραξία για ευρωπαϊκό έργο', 'Join an EU consortium'], d: ['Εταίροι με εμπειρία σε ευρωπαϊκά προγράμματα και ενεργές προσκλήσεις χρηματοδότησης.', 'Partners experienced in European programmes, and funding calls that are open now.'], kinds: ['research', 'support'] },
    { id: 'startup', who: ['startup', 'talent'], route: 'odigos-startup', n: ['Ίδρυση ή ανάπτυξη startup', 'Start or scale a startup'], d: ['Θερμοκοιτίδες, επιταχυντές, καθοδήγηση και διαγωνισμοί.', 'Incubators, accelerators, mentoring and competitions.'], kinds: ['support', 'innovation', 'startup'] },
  ];
  const PERSONAS = [['investor', 'Επενδυτής', 'Investor'], ['company', 'Επιχείρηση', 'Company'], ['researcher', 'Ερευνητής', 'Researcher'], ['startup', 'Startup', 'Startup'], ['talent', 'Φοιτητής ή στέλεχος', 'Student or professional']];
  const pathCards = (list, cls) => `<ul class="paths ${cls || ''}">${(list || PATHS).map((p, i) => `<li><a href="#${p.route}"><i>${String(i + 1).padStart(2, '0')}</i><b>${t(p.n[0], p.n[1])}</b><span>${t(p.d[0], p.d[1])}</span>${P.icon('arrow')}</a></li>`).join('')}</ul>`;
  const qr = () => `<svg class="s-qr" viewBox="-2 -2 ${QR.n + 4} ${QR.n + 4}" role="img" aria-label="QR: ris3rcm.eu"><rect x="-2" y="-2" width="${QR.n + 4}" height="${QR.n + 4}" fill="#fff"/><path d="${QR.d}" fill="#000"/></svg>`;
  const contact = cls => { const o = P.byId.o5; return `<div class="s-contact ${cls || ''}">${qr()}<div><p class="kicker">${t('Σημείο πρώτης επαφής', 'First point of contact')}</p><b>${e(oname(o))}</b><span>${e(o.tel)} · ${e(o.mail)}</span><span>ris3rcm.eu</span></div></div>`; };
  const GATES = [['Αεροδρόμιο Θεσσαλονίκης «Μακεδονία» (SKG)', 'Thessaloniki Airport Makedonia (SKG)'], ['Λιμάνι Θεσσαλονίκης', 'Port of Thessaloniki'], ['Αυτοκινητόδρομοι Εγνατία και ΠΑΘΕ', 'Egnatia and PATHE motorways']];
  const facts = () => `<ul class="tiles">${(en() ? EN.facts.map(f => ({ v: f[0], l: f[1], s: f[2] })) : D.facts).map(f => `<li><b>${f.v}</b><span>${e(f.l)}</span>${f.s ? `<small>${e(f.s)}</small>` : ''}</li>`).join('')}</ul>`;

  /* controls */
  const langToggle = () => `<div class="s-lang" role="group" aria-label="Language"><button type="button" class="${en() ? 'on' : ''}" data-act="s-lang" data-v="en" lang="en">EN</button><button type="button" class="${!en() ? 'on' : ''}" data-act="s-lang" data-v="el" lang="el">ΕΛ</button></div>`;
  const fsButton = () => `<button type="button" class="btn btn--ghost s-fs" data-act="s-fs">${t('Πλήρης οθόνη', 'Full screen')}</button>`;
  const portalLink = cls => `<a class="btn ${cls || ''}" href="#odigos">${t('Είσοδος στην πύλη', 'Enter the portal')}${P.icon('arrow')}</a>`;

  let autoT, nCh = 5;
  const armAuto = () => { clearInterval(autoT); if (S.show.auto && !matchMedia('(prefers-reduced-motion: reduce)').matches) autoT = setInterval(() => { if ((!S.route || S.route === 'arxiki') && !S.dlg) { S.show.ch = (S.show.ch + 1) % nCh; S.show.sel = null; P.rerender(); } }, 9000); };
  document.addEventListener('pointerdown', () => { if (S.show.auto) armAuto(); }, true);
  P.showAct = function (a, d) {
    const s = S.show;
    if (a === 's-lang') { S.lang = d.v; try { localStorage.setItem('pkm-demo-lang', S.lang); } catch (er) { } }
    else if (a === 's-unit') { s.unit = s.unit === d.v ? null : d.v; s.sel = null; }
    else if (a === 's-org') { s.sel = s.sel === d.v ? null : d.v; const o = P.byId[d.v]; if (s.sel && o && o.unit && !isSu(o) && s.unit !== o.unit) s.unit = o.unit; }
    else if (a === 's-kind') { s.kind = s.kind === d.v ? null : d.v; s.sel = null; }
    else if (a === 's-sector') { s.sector = s.sector === d.v ? null : d.v; s.sel = null; }
    else if (a === 's-close') s.sel = null;
    else if (a === 's-reset') { s.unit = null; s.sector = null; s.kind = null; s.sel = null; }
    else if (a === 's-ch') { s.ch = +d.v; s.sel = null; }
    else if (a === 's-next') { s.ch = (s.ch + 1) % nCh; s.sel = null; }
    else if (a === 's-prev') { s.ch = (s.ch + nCh - 1) % nCh; s.sel = null; }
    else if (a === 's-auto') { s.auto = !s.auto; armAuto(); }
    else if (a === 's-persona') { s.persona = d.v; s.path = null; }
    else if (a === 's-path') s.path = s.path === d.v ? null : d.v;
    else if (a === 's-group') s.group = d.v;
    else if (a === 's-fs') { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { }); } catch (er) { } return false; }
    else return false;
    return true;
  };
  document.addEventListener('keydown', ev => { if (S.route && S.route !== 'arxiki') return; if (/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return; if (!P.skin.chapters) return; if (ev.key === 'ArrowRight') { P.showAct('s-next', {}); P.rerender(); } else if (ev.key === 'ArrowLeft') { P.showAct('s-prev', {}); P.rerender(); } });
  document.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('.rm-u,.rm-p,.cn')) { ev.preventDefault(); ev.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });

  /* shared shell for the inner (portal) pages of the showcase designs */
  const innerShell = (v, cur) => `<header class="s-top"><div class="wrap"><a class="s-brand" href="#arxiki">${t('Πύλη Καινοτομίας', 'Innovation Gateway')}<small>${t('Κεντρική Μακεδονία', 'Central Macedonia')}</small></a>${P.searchBox('q-head', 'Αναζήτηση στην πύλη', 'Εύρεση')}<a class="btn" href="#arxiki">${P.icon('back')}${t('Βιτρίνα οικοσυστήματος', 'Ecosystem showcase')}</a></div><nav class="s-nav" aria-label="Κύρια πλοήγηση"><div class="wrap"><a href="#odigos" class="${cur.startsWith('odigos') ? 'on' : ''}">Τι χρειάζεστε;</a>${P.navItems().map(n => `<a href="#${n.route}" class="${P.isActive(n.route, cur) ? 'on' : ''}">${e(n.n)}</a>`).join('')}<a href="#gia-foreis" class="${cur === 'gia-foreis' ? 'on' : ''}">Για φορείς</a></div></nav></header><main id="main"><div class="wrap">${v.html}</div></main>${P.footer()}`;

  Object.assign(P, { t, en, oname, oabout, okind, uname, ublurb, sname, sneed, stech, kname, KINDS, members, allMembers: all, num, HUBS, locator, regionMap, vbFor, tween, whoBars, memberList, orgCard, PATHS, PERSONAS, pathCards, qr, contact, GATES, showFacts: facts, langToggle, fsButton, portalLink, innerShell, setChapters: n => { nCh = n; } });
})();
