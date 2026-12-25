/* Πύλη Καινοτομίας ΠΚΜ — shared demo logic: data model, routing, views, wizard, search, map.
   Each design ("skin") supplies its own shell, home page and stylesheet on top of this. */
(function () {
  const PKM = (window.PKM = {});
  const D = window.PKM_DATA, M = window.PKM_MAP;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ');

  /* ---------- dates ---------- */
  const TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
  const rd = x => x == null ? null : typeof x === 'string' ? new Date(x + 'T00:00:00') : new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + x.off);
  const days = d => Math.round((d - TODAY) / 864e5);
  const MON = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];
  const MONN = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
  const MONS = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαΐ', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'];
  const fmt = {
    date: d => d ? `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}` : '—',
    short: d => d ? `${d.getDate()} ${MONS[d.getMonth()]} ${d.getFullYear()}` : '—',
    dm: d => d ? `${d.getDate()} ${MONS[d.getMonth()]}` : '—',
    range: (a, b) => !b || +a === +b ? fmt.date(a) : a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${MON[a.getMonth()]} ${a.getFullYear()}` : `${fmt.dm(a)} – ${fmt.short(b)}`,
    num: n => Number(n).toLocaleString('el-GR'),
    left: d => { const n = days(d); return n < 0 ? 'έληξε' : n === 0 ? 'λήγει σήμερα' : n === 1 ? 'λήγει αύριο' : `σε ${n} ημέρες`; },
  };

  /* ---------- prepare data ---------- */
  const byId = {};
  const prep = (list, type) => list.forEach(it => {
    it._type = type;
    ['start', 'end', 'opens', 'closes', 'date', 'posted', 'when'].forEach(k => { if (it[k] != null) it['_' + k] = rd(it[k]); });
    byId[it.id] = it;
  });
  ['funding', 'events', 'competitions', 'news', 'startups', 'orgs', 'skills', 'collab'].forEach(t => prep(D[t], t));
  D.queue.forEach(q => { q._when = rd(q.when); });
  const lab = (list, id) => (list.find(x => x.id === id) || {}).n || id;
  const unitName = id => id ? 'Π.Ε. ' + lab(D.units, id) : 'Εκτός ΠΚΜ';
  const KIND = { innovation: 'Φορέας καινοτομίας', research: 'Ερευνητικό κέντρο / ινστιτούτο', university: 'Πανεπιστήμιο / τμήμα', support: 'Κέντρο ικανοτήτων / επιχειρηματικότητα', company: 'Επιχείρηση / πολυεθνική', infra: 'Υποδομή / υποδοχέας' };
  const status = it => {
    if (it._type === 'events') return (it._end || it._start) < TODAY ? 'closed' : 'open';
    if (it._closes && it._closes < TODAY) return 'closed';
    if (it._opens && it._opens > TODAY) return 'upcoming';
    return it.status || 'open';
  };
  const STL = { open: 'Ενεργή', upcoming: 'Προσεχής', closed: 'Έληξε' };

  const T = {
    funding: { n: 'Χρηματοδότηση', pl: 'Χρηματοδοτήσεις και επιχορηγήσεις', route: 'xrimatodotiseis' },
    events: { n: 'Εκδήλωση', pl: 'Εκδηλώσεις', route: 'ekdiloseis' },
    competitions: { n: 'Διαγωνισμός', pl: 'Διαγωνισμοί και προκλήσεις', route: 'diagonismoi' },
    news: { n: 'Είδηση', pl: 'Ειδήσεις', route: 'eidiseis' },
    startups: { n: 'Startup', pl: 'Startups και spin-offs', route: 'startups' },
    orgs: { n: 'Φορέας', pl: 'Μητρώο φορέων', route: 'foreis' },
    skills: { n: 'Ευκαιρία', pl: 'Δεξιότητες και ευκαιρίες', route: 'dexiotites' },
    collab: { n: 'Αίτημα συνεργασίας', pl: 'Δικτύωση και συνεργασίες', route: 'diktyosi' },
  };
  /* The ten content pillars of the brief, in its order. */
  const PILLARS = [
    { id: 'news', route: 'eidiseis', n: 'Ειδήσεις', d: 'Νέα του οικοσυστήματος, ανακοινώσεις και ερευνητικά αποτελέσματα', src: () => D.news, f: ['q', 'cat'] },
    { id: 'events', route: 'ekdiloseis', n: 'Εκδηλώσεις', d: 'Ενιαίο ημερολόγιο συνεδρίων, ημερίδων, εκθέσεων και hackathons', src: () => D.events, f: ['q', 'when', 'unit', 'sector', 'kind'] },
    { id: 'competitions', route: 'diagonismoi', n: 'Διαγωνισμοί και προκλήσεις', s: 'Διαγωνισμοί', d: 'Διαγωνισμοί ιδεών, προκλήσεις καινοτομίας και βραβεία', src: () => D.competitions, f: ['q', 'status', 'who', 'sector'] },
    { id: 'funding', route: 'xrimatodotiseis', n: 'Χρηματοδοτήσεις και επιχορηγήσεις', s: 'Χρηματοδοτήσεις', d: 'Ενεργές, προσεχείς και ληγμένες προσκλήσεις από ΠΚΜ, εθνικούς και ευρωπαϊκούς φορείς', src: () => D.funding, f: ['q', 'status', 'who', 'sector'] },
    { id: 'startups', route: 'startups', n: 'Startups και spin-offs', s: 'Startups', d: 'Νεοφυείς επιχειρήσεις και τεχνοβλαστοί της Περιφέρειας', src: () => D.startups, f: ['q', 'sector', 'origin'] },
    { id: 'support', route: 'ypostirixi', n: 'Υποστήριξη και επιχειρηματικότητα', s: 'Υποστήριξη', d: 'Θερμοκοιτίδες, mentoring, μεταφορά τεχνολογίας και συμβουλευτική', src: () => D.orgs.filter(o => o.kind === 'innovation' || o.kind === 'support'), f: ['q', 'service', 'sector'] },
    { id: 'research', route: 'erevna', n: 'Έρευνα και τεχνολογία', s: 'Έρευνα', d: 'Πανεπιστήμια, ινστιτούτα, εργαστήρια και κέντρα ικανοτήτων', src: () => D.orgs.filter(o => o.kind === 'research' || o.kind === 'university'), f: ['q', 'kind', 'sector', 'unit'] },
    { id: 'collab', route: 'diktyosi', n: 'Δικτύωση και συνεργασίες', s: 'Δικτύωση', d: 'Αναζήτηση εταίρων, αιτήματα συνεργασίας και συγκρότηση κοινοπραξιών', src: () => D.collab, f: ['q', 'sector', 'unit'] },
    { id: 'skills', route: 'dexiotites', n: 'Δεξιότητες και ευκαιρίες', s: 'Δεξιότητες', d: 'Εκπαιδεύσεις, πρακτική άσκηση και ερευνητικές θέσεις', src: () => D.skills, f: ['q', 'who', 'sector'] },
    { id: 'eco', route: 'oikosystima', n: 'Το οικοσύστημα της ΠΚΜ', s: 'Οικοσύστημα', d: 'Χάρτης, προφίλ φορέων, παραγωγικοί τομείς και Περιφερειακές Ενότητες' },
  ];
  const EXTRA = { foreis: { id: 'foreis', route: 'foreis', n: 'Μητρώο φορέων', d: 'Όλοι οι φορείς και οι μονάδες του μητρώου', src: () => D.orgs, f: ['q', 'kind', 'unit', 'sector', 'service'] } };
  const pillarByRoute = r => PILLARS.find(p => p.route === r) || (EXTRA[r] || null);

  /* The seven guided paths of the «Τι χρειάζεστε;» section. */
  const NEEDS = [
    { id: 'funding', n: 'Θέλω χρηματοδότηση', s: 'Χρηματοδότηση', d: 'Ενεργές και προσεχείς προσκλήσεις που σας αφορούν',
      steps: [{ k: 'who', q: 'Με ποια ιδιότητα αναζητάτε;', o: () => D.audiences.filter(a => a.id !== 'investor') }, { k: 'sector', q: 'Σε ποιον κλάδο δραστηριοποιείστε;', o: () => D.sectors }, { k: 'unit', q: 'Πού είναι η έδρα σας;', o: () => D.units.map(u => ({ id: u.id, n: 'Π.Ε. ' + u.n })) }, { k: 'stage', q: 'Σε ποιο στάδιο βρίσκεστε;', o: () => [{ id: 'idea', n: 'Ιδέα ή υπό σύσταση' }, { id: 'new', n: 'Έως 5 έτη λειτουργίας' }, { id: 'grow', n: 'Σε ανάπτυξη' }, { id: 'mature', n: 'Ώριμη επιχείρηση ή οργανισμός' }] }],
      res: a => [{ h: 'Προσκλήσεις που ταιριάζουν', items: sortBy(D.funding.filter(f => status(f) !== 'closed' && (!a.who || f.who.includes(a.who)) && (!a.sector || f.sectors.includes(a.sector))), 'deadline'), empty: 'Δεν βρέθηκε ενεργή πρόσκληση με αυτά τα κριτήρια. Δοκιμάστε χωρίς κλάδο ή γραφτείτε για ειδοποίηση.' }, { h: 'Φορείς που ενημερώνουν για χρηματοδοτήσεις', items: D.orgs.filter(o => o.services.includes('funding-info')) }] },
    { id: 'support', n: 'Θέλω υποστήριξη', s: 'Υποστήριξη', d: 'Mentoring, εγκατάσταση, ωρίμανση, εξαγωγές, επενδυτές',
      steps: [{ k: 'service', q: 'Τι χρειάζεστε;', o: () => D.services.filter(s => ['business-plan', 'mentoring', 'incubation', 'tech-maturation', 'exports', 'investors'].includes(s.id)) }, { k: 'sector', q: 'Σε ποιον κλάδο;', o: () => D.sectors }],
      res: a => [{ h: 'Προτεινόμενοι φορείς', items: D.orgs.filter(o => (!a.service || o.services.includes(a.service)) && (!a.sector || o.sectors.includes(a.sector)) && o.services.length), empty: 'Κανένας φορέας του μητρώου δεν δηλώνει αυτή την υπηρεσία για τον κλάδο. Το One Stop Liaison Office μπορεί να σας κατευθύνει.' }] },
    { id: 'events', n: 'Θέλω να μάθω ποιες εκδηλώσεις πραγματοποιούνται', s: 'Εκδηλώσεις', d: 'Τι γίνεται κοντά σας και πότε',
      steps: [{ k: 'when', q: 'Σε ποιο διάστημα;', o: () => [{ id: '30', n: 'Τις επόμενες 30 ημέρες' }, { id: '90', n: 'Το επόμενο τρίμηνο' }, { id: '400', n: 'Όλο το έτος' }] }, { k: 'unit', q: 'Σε ποια περιοχή;', o: () => D.units.map(u => ({ id: u.id, n: 'Π.Ε. ' + u.n })) }, { k: 'sector', q: 'Ποια θεματική;', o: () => D.sectors }],
      res: a => [{ h: 'Επόμενες εκδηλώσεις', items: sortBy(applyFilters(D.events, { when: a.when || '400', unit: a.unit, sector: a.sector }), 'start'), empty: 'Καμία εκδήλωση με αυτά τα κριτήρια. Δείτε ολόκληρο το ημερολόγιο.' }] },
    { id: 'competition', n: 'Θέλω να συμμετάσχω σε διαγωνισμό', s: 'Διαγωνισμοί', d: 'Ανοιχτές προκλήσεις και προθεσμίες',
      steps: [{ k: 'who', q: 'Ποιος συμμετέχει;', o: () => D.audiences.filter(a => ['business', 'startup', 'researcher', 'student'].includes(a.id)) }, { k: 'sector', q: 'Ποια θεματική;', o: () => D.sectors }],
      res: a => [{ h: 'Ενεργοί και προσεχείς διαγωνισμοί', items: sortBy(D.competitions.filter(c => status(c) !== 'closed' && (!a.who || c.who.includes(a.who)) && (!a.sector || c.sectors.includes(a.sector))), 'deadline'), empty: 'Κανένας ανοιχτός διαγωνισμός με αυτά τα κριτήρια.' }] },
    { id: 'partner', n: 'Ψάχνω ερευνητικό ή τεχνολογικό συνεργάτη', s: 'Συνεργάτης', d: 'Φορείς ανά τεχνολογία, πεδίο ή κλάδο',
      steps: [{ k: 'sector', q: 'Σε ποιο πεδίο ή κλάδο;', o: () => D.sectors }, { k: 'kind', q: 'Τι είδους συνεργάτη;', o: () => [{ id: 'research', n: 'Ερευνητικό ινστιτούτο' }, { id: 'university', n: 'Πανεπιστημιακό τμήμα' }, { id: 'support', n: 'Κέντρο ικανοτήτων ή μεταφοράς τεχνολογίας' }, { id: 'startup', n: 'Startup ή τεχνοβλαστό' }] }],
      res: a => [{ h: 'Φορείς', items: a.kind === 'startup' ? [] : D.orgs.filter(o => !o.extra && (!a.sector || o.sectors.includes(a.sector)) && (!a.kind || o.kind === a.kind)), hide: a.kind === 'startup' }, { h: 'Startups και τεχνοβλαστοί', items: a.kind && a.kind !== 'startup' ? [] : D.startups.filter(s => !a.sector || s.sectors.includes(a.sector)), hide: a.kind && a.kind !== 'startup' }, { h: 'Ανοιχτά αιτήματα συνεργασίας', items: D.collab.filter(c => !a.sector || c.sectors.includes(a.sector)) }] },
    { id: 'startup', n: 'Θέλω να ιδρύσω ή να αναπτύξω startup', s: 'Startup', d: 'Οδηγός βημάτων, θερμοκοιτίδες και προγράμματα', steps: [],
      guide: [['Δοκιμάστε την ιδέα', 'Μιλήστε με πιθανούς πελάτες και με ένα κέντρο επιχειρηματικότητας πριν επενδύσετε χρόνο σε προϊόν.'], ['Βρείτε καθοδήγηση', 'Οι θερμοκοιτίδες και οι επιταχυντές της Περιφέρειας προσφέρουν mentoring και χώρο.'], ['Συστήστε την εταιρεία', 'Επιλέξτε νομική μορφή και εγγραφείτε στο Elevate Greece για πρόσβαση σε κίνητρα.'], ['Αναζητήστε χρηματοδότηση', 'Συνδυάστε επιχορηγήσεις, διαγωνισμούς και ιδιωτικά κεφάλαια.'], ['Δικτυωθείτε', 'Εκδηλώσεις, clusters και αιτήματα συνεργασίας σας φέρνουν σε επαφή με πελάτες και εταίρους.']],
      res: () => [{ h: 'Θερμοκοιτίδες, επιταχυντές και καθοδήγηση', items: D.orgs.filter(o => o.services.includes('incubation') || o.services.includes('mentoring')) }, { h: 'Χρηματοδότηση για startups', items: sortBy(D.funding.filter(f => status(f) !== 'closed' && f.who.includes('startup')), 'deadline') }, { h: 'Διαγωνισμοί', items: sortBy(D.competitions.filter(c => status(c) !== 'closed' && c.who.includes('startup')), 'deadline') }] },
    { id: 'invest', n: 'Θέλω να επενδύσω στην ΠΚΜ', s: 'Επένδυση', d: 'Περιφερειακό προφίλ, τομείς, υποδομές και σημεία επαφής', steps: [], invest: true,
      res: () => [{ h: 'Διεθνείς όμιλοι με παρουσία στην Περιφέρεια', items: D.orgs.filter(o => o.kind === 'company') }, { h: 'Πάρκα και υποδομές', items: D.orgs.filter(o => ['o2', 'o3', 'o1'].includes(o.id) || o.kind === 'infra') }, { h: 'Σημείο επαφής', items: D.orgs.filter(o => o.id === 'o5') }] },
  ];

  /* ---------- state ---------- */
  const S = (PKM.state = { route: '', filters: {}, q: '', qtab: 'all', qsort: 'rel', wiz: {}, evView: 'list', cal: { y: TODAY.getFullYear(), m: TODAY.getMonth() }, saved: [], role: 'editor', queue: D.queue.slice(), dlg: null, toast: '', eco: { sector: 'agro' },
    map: { unit: null, vb: null, sector: '', sel: null, layers: { innovation: true, research: true, university: true, support: true, company: true, infra: true } } });
  try { const s = JSON.parse(localStorage.getItem('pkm-demo-saved') || '[]'); if (Array.isArray(s)) S.saved = s.filter(id => byId[id]); } catch (e) { }
  const F = p => (S.filters[p] = S.filters[p] || {});

  /* ---------- helpers ---------- */
  const ICON = { search: 'M10.5 3a7.5 7.5 0 1 0 4.6 13.4l4.2 4.2 1.4-1.4-4.2-4.2A7.5 7.5 0 0 0 10.5 3Zm0 2a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z', arrow: 'M13 5l7 7-7 7-1.4-1.4 4.6-4.6H4v-2h12.2l-4.6-4.6L13 5Z', ext: 'M14 4h6v6h-2V7.4l-7.3 7.3-1.4-1.4L16.6 6H14V4ZM5 6h6v2H7v9h9v-4h2v6H5V6Z', cal: 'M7 3v2H4v16h16V5h-3V3h-2v2H9V3H7Zm-1 8h12v8H6v-8Z', pin: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z', star: 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8L12 3Z', close: 'M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5Z', menu: 'M4 6h16v2H4V6Zm0 5h16v2H4v-2Zm0 5h16v2H4v-2Z', flag: 'M5 3h2v1h11l-2 4 2 4H7v9H5V3Z', check: 'M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6 11-11-1.4-1.4-9.6 9.6Z', back: 'M11 5l-7 7 7 7 1.4-1.4L7.8 13H20v-2H7.8l4.6-4.6L11 5Z', list: 'M4 5h2v2H4V5Zm4 0h12v2H8V5ZM4 11h2v2H4v-2Zm4 0h12v2H8v-2Zm-4 6h2v2H4v-2Zm4 0h12v2H8v-2Z' };
  const icon = (n, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
  const pill = it => { const s = status(it); return `<span class="pill pill--${s}">${it._type === 'events' ? (s === 'closed' ? 'Ολοκληρώθηκε' : 'Προσεχώς') : STL[s]}</span>`; };
  const due = it => { if (!it._closes || status(it) === 'closed') return ''; const s = status(it); if (s === 'upcoming') return `<span class="due due--soon">ανοίγει ${fmt.dm(it._opens)}</span>`; const n = days(it._closes); return `<span class="due due--${n <= 14 ? 'crit' : n <= 45 ? 'warn' : 'ok'}" title="Προθεσμία ${fmt.date(it._closes)}">${fmt.left(it._closes)}</span>`; };
  const tags = (ids, max) => (ids || []).slice(0, max || 3).map(s => `<span class="tag">${esc(lab(D.sectors, s))}</span>`).join('');
  const flag = it => it.sample ? '<span class="sample" title="Εγγραφή που δημιουργήθηκε για την επίδειξη">δείγμα</span>' : it.sample_fields ? `<span class="sample" title="Ενδεικτικό πεδίο: ${esc(it.sample_fields)}">ενδεικτικό: ${esc(it.sample_fields)}</span>` : it.extra ? '<span class="sample" title="Εκτός αρχικού μητρώου">προς επαλήθευση</span>' : '';
  const sortBy = (items, how) => items.slice().sort((a, b) => {
    if (how === 'deadline') { const ra = { open: 0, upcoming: 1, closed: 2 }[status(a)], rb = { open: 0, upcoming: 1, closed: 2 }[status(b)]; return ra - rb || ((a._closes || 9e15) - (b._closes || 9e15)) * (ra === 2 ? -1 : 1); }
    if (how === 'start') { const pa = status(a) === 'closed', pb = status(b) === 'closed'; return pa - pb || a._start - b._start; }
    if (how === 'date') return b._date - a._date;
    if (how === 'posted') return b._posted - a._posted;
    return String(a.n || a.t).localeCompare(String(b.n || b.t), 'el');
  });
  const applyFilters = (items, f) => items.filter(it => {
    if (f.q) { const h = norm([it.t, it.n, it.sum, it.about, it.what, it.host, it.issuer, it.origin, it.by, it.place].join(' ')); if (!norm(f.q).split(/\s+/).filter(Boolean).every(w => h.includes(w))) return false; }
    if (f.status && status(it) !== f.status) return false;
    if (f.who && !(it.who || []).includes(f.who)) return false;
    if (f.sector && !(it.sectors || []).includes(f.sector)) return false;
    if (f.unit && it.unit !== f.unit) return false;
    if (f.kind && it.kind !== f.kind) return false;
    if (f.service && !(it.services || []).includes(f.service)) return false;
    if (f.cat && it.cat !== f.cat) return false;
    if (f.origin && it.origin !== f.origin) return false;
    if (f.when) { const n = days(it._end || it._start); if (n < 0 || days(it._start) > +f.when) return false; }
    return true;
  });
  const defaultSort = { funding: 'deadline', competitions: 'deadline', skills: 'deadline', events: 'start', news: 'date', collab: 'posted' };

  /* ---------- cards ---------- */
  function card(it) {
    const t = it._type; let kind = '', title = it.t || it.n, sum = it.sum || it.about || it.what || '', meta = [], lead = '', right = '';
    if (t === 'funding') { kind = it.source; meta = [it.kind, it.amount !== 'Κατά την πρόσκληση' && it.amount !== 'Κατά το πρόγραμμα εργασίας' ? it.amount : '', it.who.map(w => lab(D.audiences, w)).join(', ')]; right = pill(it) + due(it); }
    else if (t === 'events') { kind = it.kind; lead = `<div class="datebox"><b>${it._start.getDate()}</b><span>${MONS[it._start.getMonth()]}</span><i>${it._start.getFullYear()}</i></div>`; meta = [fmt.range(it._start, it._end), it.place, it.host]; right = status(it) === 'closed' ? pill(it) : ''; }
    else if (t === 'competitions') { kind = 'Διαγωνισμός'; meta = [it.host, it.prize]; right = pill(it) + due(it); }
    else if (t === 'news') { kind = it.cat; meta = [fmt.date(it._date), it.src]; }
    else if (t === 'startups') { kind = it.kind === 'spin-off' ? 'Τεχνοβλαστός ' + it.origin : 'Startup'; meta = [unitName(it.unit)]; }
    else if (t === 'orgs') { kind = KIND[it.kind]; title = it.n; meta = [unitName(it.unit), it.services.slice(0, 3).map(s => lab(D.services, s)).join(' · ')]; }
    else if (t === 'skills') { kind = it.kind; meta = [it.host, it.who.map(w => lab(D.audiences, w)).join(', ')]; right = due(it); }
    else if (t === 'collab') { kind = it.kind; meta = [it.by, 'Αναρτήθηκε ' + fmt.dm(it._posted)]; }
    return `<article class="card card--${t} is-${status(it)}"><a class="card__link" href="#${it.id}">${lead}<div class="card__body"><div class="card__top"><span class="card__kind">${esc(kind)}</span><span class="card__state">${right}</span></div><h3 class="card__title">${esc(title)}</h3>${sum ? `<p class="card__sum">${esc(sum)}</p>` : ''}<ul class="card__meta">${meta.filter(Boolean).map(m => `<li>${esc(m)}</li>`).join('')}</ul><div class="card__foot">${tags(it.sectors)}${flag(it)}</div></div></a></article>`;
  }
  const cards = (items, cls) => `<div class="cards ${cls || ''}">${items.map(card).join('')}</div>`;

  /* ---------- filters ---------- */
  function filterBar(p) {
    const f = F(p.id), items = p.src();
    const sel = (k, label, opts) => `<label class="fld"><span>${label}</span><select id="flt-${p.id}-${k}" data-f="${p.id}:${k}"><option value="">Όλα</option>${opts.map(o => `<option value="${esc(o.id)}"${f[k] === o.id ? ' selected' : ''}>${esc(o.n)}</option>`).join('')}</select></label>`;
    const uniq = k => [...new Set(items.map(i => i[k]).filter(Boolean))].map(v => ({ id: v, n: KIND[v] || v }));
    const ctl = {
      q: () => `<label class="fld fld--q"><span>Αναζήτηση</span><input type="search" id="flt-${p.id}-q" data-f="${p.id}:q" value="${esc(f.q || '')}" placeholder="Λέξη-κλειδί" autocomplete="off"></label>`,
      status: () => sel('status', 'Κατάσταση', [{ id: 'open', n: 'Ενεργές' }, { id: 'upcoming', n: 'Προσεχείς' }, { id: 'closed', n: 'Ληγμένες' }]),
      who: () => sel('who', 'Ιδιότητα', D.audiences), sector: () => sel('sector', 'Τομέας', D.sectors),
      unit: () => sel('unit', 'Περιφερειακή Ενότητα', D.units.map(u => ({ id: u.id, n: u.n }))),
      kind: () => sel('kind', 'Είδος', uniq('kind')), service: () => sel('service', 'Υπηρεσία', D.services),
      cat: () => sel('cat', 'Κατηγορία', uniq('cat')), origin: () => sel('origin', 'Προέλευση', uniq('origin').filter(o => o.id !== '—')),
      when: () => sel('when', 'Διάστημα', [{ id: '30', n: 'Επόμενες 30 ημέρες' }, { id: '90', n: 'Επόμενο τρίμηνο' }, { id: '400', n: 'Επόμενο έτος' }]),
    };
    const active = Object.values(f).filter(Boolean).length;
    return `<form class="filters" data-form="noop" role="search" aria-label="Φίλτρα">${p.f.map(k => ctl[k]()).join('')}${active ? `<button type="button" class="btn btn--ghost" data-act="clear" data-p="${p.id}">Καθαρισμός</button>` : ''}</form>`;
  }

  /* ---------- views ---------- */
  const crumbs = list => `<nav class="crumbs" aria-label="Διαδρομή"><a href="#arxiki">Αρχική</a>${list.map(c => c.h ? `<span>/</span><a href="${c.h}">${esc(c.l)}</a>` : `<span>/</span><b>${esc(c.l)}</b>`).join('')}</nav>`;
  const head = (title, lede, c, extra) => `${crumbs(c)}<header class="vhead"><h1>${esc(title)}</h1>${lede ? `<p class="lede">${esc(lede)}</p>` : ''}${extra || ''}</header>`;

  function listView(p) {
    const f = F(p.id), all = p.src(), items = sortBy(applyFilters(all, f), defaultSort[p.id]);
    let body;
    if (p.id === 'events') {
      const toggle = `<div class="seg" role="group" aria-label="Προβολή"><button type="button" class="${S.evView === 'list' ? 'on' : ''}" data-act="evview" data-v="list">${icon('list')}Λίστα</button><button type="button" class="${S.evView === 'cal' ? 'on' : ''}" data-act="evview" data-v="cal">${icon('cal')}Ημερολόγιο</button></div>`;
      body = `<div class="lbar"><p class="count">${items.length} από ${all.length} εκδηλώσεις</p>${toggle}</div>${S.evView === 'cal' ? calendar(items) : groupByMonth(items)}`;
    } else {
      body = `<div class="lbar"><p class="count">${items.length} από ${all.length} εγγραφές</p>${p.id === 'collab' ? `<a class="btn" href="#gia-foreis">Καταχώριση αιτήματος</a>` : ''}</div>${items.length ? cards(items, 'cards--' + p.id) : empty('Δεν βρέθηκαν εγγραφές με αυτά τα φίλτρα.', p.id)}`;
    }
    return { title: p.n, html: head(p.n, p.d, [{ l: p.n }]) + filterBar(p) + body };
  }
  const empty = (msg, p) => `<div class="empty"><p>${esc(msg)}</p>${p ? `<button type="button" class="btn btn--ghost" data-act="clear" data-p="${p}">Καθαρισμός φίλτρων</button>` : ''}</div>`;
  function groupByMonth(items) {
    if (!items.length) return empty('Καμία εκδήλωση με αυτά τα φίλτρα.', 'events');
    const g = {}; items.forEach(e => { const k = status(e) === 'closed' ? 'Ολοκληρωμένες' : `${MONN[e._start.getMonth()]} ${e._start.getFullYear()}`; (g[k] = g[k] || []).push(e); });
    return Object.keys(g).map(k => `<section class="mgroup"><h2 class="mgroup__h">${k}</h2>${cards(g[k], 'cards--events')}</section>`).join('');
  }
  function calendar(items) {
    const { y, m } = S.cal, first = new Date(y, m, 1), start = (first.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
    let cells = ''; for (let i = 0; i < start; i++) cells += '<div class="cal__c cal__c--off"></div>';
    for (let d = 1; d <= dim; d++) {
      const day = new Date(y, m, d), ev = items.filter(e => e._start <= day && (e._end || e._start) >= day);
      cells += `<div class="cal__c${+day === +TODAY ? ' cal__c--today' : ''}${ev.length ? ' cal__c--has' : ''}"><span class="cal__d">${d}</span>${ev.map(e => `<a href="#${e.id}" title="${esc(e.t)}">${esc(e.t)}</a>`).join('')}</div>`;
    }
    return `<div class="cal"><div class="cal__bar"><button type="button" class="btn btn--ghost" data-act="cal" data-d="-1" aria-label="Προηγούμενος μήνας">${icon('back')}</button><h2>${MONN[m]} ${y}</h2><button type="button" class="btn btn--ghost" data-act="cal" data-d="1" aria-label="Επόμενος μήνας">${icon('arrow')}</button></div><div class="cal__grid"><div class="cal__w">Δευ</div><div class="cal__w">Τρι</div><div class="cal__w">Τετ</div><div class="cal__w">Πεμ</div><div class="cal__w">Παρ</div><div class="cal__w">Σαβ</div><div class="cal__w">Κυρ</div>${cells}</div></div>`;
  }

  const facts = rows => `<dl class="facts">${rows.filter(r => r && r[1]).map(r => `<div><dt>${esc(r[0])}</dt><dd>${r[2] ? r[1] : esc(r[1])}</dd></div>`).join('')}</dl>`;
  const actions = it => { const on = S.saved.includes(it.id), url = it.url || it.web; return `<div class="actions">${url ? `<a class="btn btn--primary" href="${esc(url)}" target="_blank" rel="noopener">${it._type === 'funding' ? 'Επίσημη πρόσκληση και αίτηση' : it._type === 'events' ? 'Σελίδα εκδήλωσης και εγγραφή' : it._type === 'competitions' ? 'Προκήρυξη και συμμετοχή' : 'Επίσημη ιστοσελίδα'}${icon('ext')}</a>` : ''}<button type="button" class="btn${on ? ' on' : ''}" data-act="save" data-id="${it.id}" aria-pressed="${on}">${icon('star')}${on ? 'Αποθηκευμένο' : 'Αποθήκευση'}</button><button type="button" class="btn btn--ghost" data-act="report" data-id="${it.id}">${icon('flag')}Αναφορά λάθους</button></div>`; };
  const prov = it => `<aside class="prov"><h2>Τεκμηρίωση εγγραφής</h2><dl><div><dt>Πηγή</dt><dd>${esc(it.src || '—')}</dd></div><div><dt>Τελευταία επαλήθευση</dt><dd>${it.sample ? 'Δεν εφαρμόζεται, εγγραφή επίδειξης' : 'Εκκρεμεί (Φάση Α: απογραφή)'}</dd></div>${it.sample_fields ? `<div><dt>Ενδεικτικά πεδία</dt><dd>${esc(it.sample_fields)}</dd></div>` : ''}${it.note ? `<div><dt>Παρατήρηση</dt><dd>${esc(it.note)}</dd></div>` : ''}</dl></aside>`;
  const orgLink = id => { const o = byId[id]; return o ? `<a href="#${o.id}">${esc(o.n)}</a>` : ''; };
  const related = (it, n) => { const pool = [...D.funding, ...D.events, ...D.competitions, ...D.skills].filter(x => x.id !== it.id && status(x) !== 'closed' && (x.sectors || []).some(s => (it.sectors || []).includes(s))); return sortBy(pool, 'deadline').slice(0, n || 3); };
  const section = (h, html) => html ? `<section class="sec"><h2>${esc(h)}</h2>${html}</section>` : '';

  function detailView(it) {
    const t = it._type, p = PILLARS.find(x => x.id === t) || (t === 'orgs' ? EXTRA.foreis : null);
    const c = [{ l: p.s || p.n, h: '#' + p.route }, { l: it.t || it.short || it.n }];
    let main = '', kicker = T[t].n, title = it.t || it.n;
    if (t === 'funding') main = `<p class="lede">${esc(it.sum)}</p>${facts([['Φορέας έκδοσης', it.issuer], ['Φορέας διαχείρισης', it.manager], ['Πηγή χρηματοδότησης', it.source], ['Είδος ενίσχυσης', it.kind], ['Δικαιούχοι', it.who.map(w => lab(D.audiences, w)).join(', ')], ['Γεωγραφική κάλυψη', it.geo], ['Επιλέξιμοι τομείς', it.sectors.map(s => lab(D.sectors, s)).join(', ')], ['Ποσό / ποσοστό', it.amount], ['Έναρξη υποβολών', fmt.date(it._opens)], ['Λήξη υποβολών', fmt.date(it._closes)], ['Σημείο ενημέρωσης', orgLink(it.org), 1]])}<p class="note">Η πύλη παραπέμπει στην επίσημη διαδικασία του αρμόδιου φορέα. Δεν αξιολογεί επιλεξιμότητα και δεν δέχεται αιτήσεις.</p>`;
    else if (t === 'events') main = `<p class="lede">${esc(it.sum)}</p>${facts([['Ημερομηνία', fmt.range(it._start, it._end)], ['Τόπος', it.place], ['Περιοχή', unitName(it.unit)], ['Είδος', it.kind], ['Διοργανωτής', it.host], ['Θεματική', it.sectors.map(s => lab(D.sectors, s)).join(', ')]])}`;
    else if (t === 'competitions') main = `<p class="lede">${esc(it.sum)}</p>${facts([['Διοργανωτής', it.host], ['Δικαίωμα συμμετοχής', it.who.map(w => lab(D.audiences, w)).join(', ')], ['Θεματικές', it.sectors.map(s => lab(D.sectors, s)).join(', ')], ['Βραβεία', it.prize], ['Έναρξη υποβολών', it._opens ? fmt.date(it._opens) : ''], ['Προθεσμία συμμετοχής', fmt.date(it._closes)]])}`;
    else if (t === 'news') { kicker = it.cat; main = `<p class="dateline">${fmt.date(it._date)} · Πηγή: ${esc(it.src)}</p><p class="lede">${esc(it.sum)}</p>${it.rel && byId[it.rel] ? section('Σχετική εγγραφή', cards([byId[it.rel]])) : ''}<p class="note">Η πύλη δημοσιεύει σύνοψη και παραπέμπει στην αρχική πηγή για το πλήρες κείμενο.</p>`; }
    else if (t === 'startups') { kicker = it.kind === 'spin-off' ? 'Τεχνοβλαστός' : 'Startup'; main = `<p class="lede">${esc(it.what)}</p>${facts([['Προέλευση', it.origin !== '—' ? it.origin : ''], ['Έδρα', unitName(it.unit)], ['Τεχνολογίες / κλάδος', it.sectors.map(s => lab(D.sectors, s)).join(', ')], ['Στάδιο ανάπτυξης', 'Προς τεκμηρίωση από την εταιρεία']])}`; it.src = it.src || (it.origin === 'ΑΠΘ' ? 'Κατάλογος τεχνοβλαστών ΑΠΘ (rc.auth.gr)' : 'Δημόσιες πηγές, προς επαλήθευση'); }
    else if (t === 'skills') { kicker = it.kind; main = `<p class="lede">${esc(it.sum)}</p>${facts([['Φορέας', it.org ? orgLink(it.org) : esc(it.host), 1], ['Απευθύνεται σε', it.who.map(w => lab(D.audiences, w)).join(', ')], ['Θεματική', it.sectors.map(s => lab(D.sectors, s)).join(', ')], ['Προθεσμία', fmt.date(it._closes)]])}`; }
    else if (t === 'collab') { kicker = it.kind; main = `<p class="lede">${esc(it.sum)}</p>${facts([['Από', it.by], ['Περιοχή', unitName(it.unit)], ['Τομείς', it.sectors.map(s => lab(D.sectors, s)).join(', ')], ['Αναρτήθηκε', fmt.date(it._posted)]])}<div class="actions"><button type="button" class="btn btn--primary" data-act="interest" data-id="${it.id}">Εκδήλωση ενδιαφέροντος</button></div>${section('Φορείς που μπορούν να ανταποκριθούν', cards(D.orgs.filter(o => !o.extra && o.sectors.some(s => it.sectors.includes(s)) && (o.kind === 'research' || o.services.includes('tech-transfer'))).slice(0, 4)))}`; }
    else if (t === 'orgs') {
      kicker = KIND[it.kind]; const kids = D.orgs.filter(o => o.parent === it.id), opp = [...D.funding, ...D.skills, ...D.competitions].filter(x => x.org === it.id || (x.host || '').includes(it.short));
      main = `<p class="lede">${esc(it.about)}</p>${facts([['Τύπος φορέα', KIND[it.kind]], ['Μητρικός οργανισμός', it.parent ? orgLink(it.parent) : '', 1], ['Τομείς / τεχνολογίες', it.sectors.map(s => lab(D.sectors, s)).join(', ')], ['Υπηρεσίες', it.services.map(s => lab(D.services, s)).join(', ')], ['Περιφερειακή Ενότητα', lab(D.units, it.unit)], ['Εγκαταστάσεις', it.addr], ['Τηλέφωνο', it.tel], ['Email', it.mail], ['Ιστοσελίδα', it.web ? `<a href="${esc(it.web)}" target="_blank" rel="noopener">${esc(it.web.replace(/^https?:\/\/(www\.)?/, ''))}</a>` : '', 1]])}${section('Μονάδες του φορέα', kids.length ? cards(kids, 'cards--orgs') : '')}${section('Συνδεδεμένες ευκαιρίες', opp.length ? cards(opp) : '')}`;
    }
    const rel = t === 'collab' || t === 'news' ? [] : related(it);
    return { title, html: `${crumbs(c)}<article class="detail detail--${t}"><header class="dhead"><p class="kicker">${esc(kicker)} ${['funding', 'competitions', 'events'].includes(t) ? pill(it) + due(it) : ''} ${flag(it)}</p><h1>${esc(title)}</h1></header><div class="dgrid"><div class="dmain">${main}${t !== 'collab' ? actions(it) : ''}</div><div class="dside">${prov(it)}${t === 'orgs' || (it.unit && t !== 'startups') ? `<div class="minimap">${mapHTML({ mode: 'mini', focus: it.id, unit: it.unit })}</div>` : ''}</div></div>${section('Σχετικές ευκαιρίες στον ίδιο τομέα', rel.length ? cards(rel) : '')}</article>` };
  }

  /* guided paths */
  function wizardView(id) {
    const n = NEEDS.find(x => x.id === id); if (!n) return needsView();
    const w = (S.wiz[id] = S.wiz[id] || { i: 0, a: {} }), c = [{ l: 'Τι χρειάζεστε;', h: '#odigos' }, { l: n.s }];
    const chips = n.steps.map((s, i) => { const v = w.a[s.k]; return `<button type="button" class="wchip${i === w.i && w.i < n.steps.length ? ' on' : ''}${v ? ' done' : ''}" data-act="wgo" data-n="${id}" data-i="${i}"><i>${i + 1}</i>${esc(v ? lab(s.o(), v) : s.q.replace(/[;?]/g, ''))}</button>`; }).join('');
    let body;
    if (w.i < n.steps.length) {
      const s = n.steps[w.i];
      body = `<div class="wstep"><p class="wstep__n">Βήμα ${w.i + 1} από ${n.steps.length}</p><h2 id="wq">${esc(s.q)}</h2><div class="wopts" role="group" aria-labelledby="wq">${s.o().map(o => `<button type="button" class="wopt${w.a[s.k] === o.id ? ' on' : ''}" data-act="wpick" data-n="${id}" data-k="${s.k}" data-v="${esc(o.id)}">${esc(o.n)}</button>`).join('')}</div><div class="wnav">${w.i ? `<button type="button" class="btn btn--ghost" data-act="wgo" data-n="${id}" data-i="${w.i - 1}">${icon('back')}Πίσω</button>` : ''}<button type="button" class="btn btn--ghost" data-act="wpick" data-n="${id}" data-k="${s.k}" data-v="">Παράλειψη</button><button type="button" class="btn" data-act="wgo" data-n="${id}" data-i="${n.steps.length}">Δείτε αποτελέσματα τώρα</button></div></div>`;
    } else {
      const groups = n.res(w.a).filter(g => !g.hide);
      const guide = n.guide ? `<ol class="guide">${n.guide.map((g, i) => `<li><b>${esc(g[0])}</b><span>${esc(g[1])}</span></li>`).join('')}</ol>` : '';
      const inv = n.invest ? `<div class="invest">${factTiles()}<p class="lede">Η Κεντρική Μακεδονία συγκεντρώνει τρία πανεπιστήμια, το ΕΚΕΤΑ, τεχνολογικά πάρκα και διεθνή κέντρα τεχνολογίας γύρω από τη Θεσσαλονίκη, με παραγωγική βάση σε αγροδιατροφή, μεταποίηση, logistics και τουρισμό στις επτά Περιφερειακές Ενότητες.</p><div class="actions"><a class="btn btn--primary" href="#oikosystima">Άνοιγμα προφίλ οικοσυστήματος${icon('arrow')}</a><a class="btn" href="#xartis">Διαδραστικός χάρτης</a></div></div>` : '';
      body = `${guide}${inv}${groups.map(g => `<section class="sec"><h2>${esc(g.h)} <small>${g.items.length}</small></h2>${g.items.length ? cards(g.items) : `<div class="empty"><p>${esc(g.empty || 'Καμία εγγραφή.')}</p></div>`}</section>`).join('')}<div class="wnav">${n.steps.length ? `<button type="button" class="btn" data-act="wgo" data-n="${id}" data-i="0">${icon('back')}Αλλαγή απαντήσεων</button><button type="button" class="btn btn--ghost" data-act="wreset" data-n="${id}">Νέα αναζήτηση</button>` : ''}<a class="btn btn--ghost" href="#enimerosi">Ειδοποίηση για νέες ευκαιρίες</a></div>`;
    }
    return { title: n.n, html: `${crumbs(c)}<div class="wizard"><header class="vhead"><p class="kicker">Καθοδηγούμενη αναζήτηση</p><h1>${esc(n.n)}</h1></header>${n.steps.length ? `<div class="wchips">${chips}<button type="button" class="wchip wchip--res${w.i >= n.steps.length ? ' on' : ''}" data-act="wgo" data-n="${id}" data-i="${n.steps.length}">Αποτελέσματα</button></div>` : ''}${body}</div>` };
  }
  const needsHTML = cls => `<ul class="needs ${cls || ''}">${NEEDS.map((n, i) => `<li><a href="#odigos-${n.id}"><span class="needs__i">${String(i + 1).padStart(2, '0')}</span><b>${esc(n.n)}</b><span class="needs__d">${esc(n.d)}</span>${icon('arrow')}</a></li>`).join('')}</ul>`;
  const needsView = () => ({ title: 'Τι χρειάζεστε;', html: head('Τι χρειάζεστε;', 'Επιλέξτε την ανάγκη σας. Δεν χρειάζεται να γνωρίζετε ποιος φορέας είναι αρμόδιος.', [{ l: 'Τι χρειάζεστε;' }]) + needsHTML('needs--page') });

  /* unified search */
  function searchAll(q) {
    const words = norm(q).split(/\s+/).filter(Boolean); if (!words.length) return [];
    const out = [];
    ['funding', 'events', 'competitions', 'skills', 'orgs', 'startups', 'collab', 'news'].forEach(t => D[t].forEach(it => {
      const title = norm(it.t || it.n), text = norm([it.sum, it.about, it.what, it.host, it.issuer, it.place, it.origin, (it.sectors || []).map(s => lab(D.sectors, s)).join(' '), (it.services || []).map(s => lab(D.services, s)).join(' ')].join(' '));
      let sc = 0; for (const w of words) { if (title.includes(w)) sc += 3; else if (text.includes(w)) sc += 1; else { sc = 0; break; } }
      if (sc) out.push({ it, sc: sc + (status(it) === 'closed' ? -1 : 0) });
    }));
    return out;
  }
  function searchView() {
    const res = searchAll(S.q), groups = {}; res.forEach(r => (groups[r.it._type] = groups[r.it._type] || []).push(r));
    const types = Object.keys(groups), tab = S.qtab !== 'all' && groups[S.qtab] ? S.qtab : 'all';
    let shown = (tab === 'all' ? res : groups[tab]).slice();
    shown.sort(S.qsort === 'deadline' ? (a, b) => ((a.it._closes || a.it._start || 9e15) - (b.it._closes || b.it._start || 9e15)) : (a, b) => b.sc - a.sc);
    const tabs = `<div class="tabs" role="tablist"><button type="button" role="tab" class="${tab === 'all' ? 'on' : ''}" data-act="qtab" data-v="all">Όλα <small>${res.length}</small></button>${types.map(t => `<button type="button" role="tab" class="${tab === t ? 'on' : ''}" data-act="qtab" data-v="${t}">${T[t].pl.split(' και ')[0]} <small>${groups[t].length}</small></button>`).join('')}</div>`;
    const sugg = ['τεχνητή νοημοσύνη', 'αγροδιατροφή', 'mentoring', 'ΕΚΕΤΑ', 'logistics', 'υλικά'];
    const box = `<form class="sbox sbox--page" data-form="search"><label for="q-page" class="sr">Αναζήτηση σε όλη την πύλη</label>${icon('search')}<input id="q-page" type="search" value="${esc(S.q)}" placeholder="Πρόγραμμα, φορέας, τεχνολογία, εκδήλωση" autocomplete="off" data-live="q"><button class="btn btn--primary" type="submit">Αναζήτηση</button></form>`;
    const body = !S.q.trim() ? `<div class="empty"><p>Γράψτε τι αναζητάτε ή δοκιμάστε:</p><p class="sugg">${sugg.map(s => `<button type="button" class="tag tag--btn" data-act="q" data-v="${s}">${s}</button>`).join('')}</p></div>`
      : !res.length ? `<div class="empty"><p>Κανένα αποτέλεσμα για «${esc(S.q)}». Ελέγξτε την ορθογραφία ή δοκιμάστε γενικότερο όρο.</p><p class="sugg">${sugg.map(s => `<button type="button" class="tag tag--btn" data-act="q" data-v="${s}">${s}</button>`).join('')}</p><p><a class="btn" href="#odigos">Καθοδηγούμενη αναζήτηση</a></p></div>`
        : `${tabs}<div class="lbar"><p class="count">${shown.length} αποτελέσματα</p><label class="fld fld--inline"><span>Ταξινόμηση</span><select id="q-sort" data-s="qsort"><option value="rel"${S.qsort === 'rel' ? ' selected' : ''}>Συνάφεια</option><option value="deadline"${S.qsort === 'deadline' ? ' selected' : ''}>Προθεσμία ή ημερομηνία</option></select></label></div>${cards(shown.map(r => r.it), 'cards--mixed')}`;
    return { title: 'Αναζήτηση', html: head('Αναζήτηση', '', [{ l: 'Αναζήτηση' }]) + box + body };
  }

  /* ecosystem microsite */
  const factTiles = () => `<ul class="tiles">${D.facts.map(f => `<li><b>${f.v}</b><span>${esc(f.l)}</span>${f.s ? `<small>${esc(f.s)}</small>` : ''}</li>`).join('')}</ul>`;
  const unitCards = () => `<ul class="units">${D.units.map(u => { const n = D.orgs.filter(o => o.unit === u.id).length; return `<li><a href="#pe-${u.id}"><b>Π.Ε. ${u.n}</b><span>${fmt.num(u.pop)} κάτοικοι · ${fmt.num(u.area)} km²</span><span class="units__f">${u.focus.map(s => lab(D.sectors, s)).join(' · ')}</span><small>${n} ${n === 1 ? 'εγγραφή' : 'εγγραφές'} στο μητρώο</small></a></li>`; }).join('')}</ul>`;
  function matchHTML() {
    const s = D.sectors.find(x => x.id === S.eco.sector) || D.sectors[0], orgs = D.orgs.filter(o => !o.extra && o.sectors.includes(s.id) && (o.kind === 'research' || o.kind === 'university' || o.services.includes('tech-transfer'))), su = D.startups.filter(x => x.sectors.includes(s.id)), un = D.units.filter(u => u.focus.includes(s.id));
    return `<div class="match"><div class="match__tabs" role="tablist" aria-label="Παραγωγικός τομέας">${D.sectors.map(x => `<button type="button" role="tab" aria-selected="${x.id === s.id}" class="${x.id === s.id ? 'on' : ''}" data-act="eco" data-v="${x.id}">${esc(x.n)}</button>`).join('')}</div><div class="match__body"><div class="match__need"><h3>Παραγωγική ανάγκη</h3><p>${esc(s.need)}</p><h3>Σχετικές τεχνολογικές δυνατότητες</h3><p>${esc(s.tech)}</p><h3>Περιφερειακές Ενότητες με έμφαση</h3><p>${un.map(u => `<a href="#pe-${u.id}">${u.n}</a>`).join(', ') || '—'}</p></div><div class="match__sup"><h3>Ποιοι μπορούν να ανταποκριθούν <small>${orgs.length} φορείς · ${su.length} startups</small></h3><ul class="plain">${orgs.slice(0, 7).map(o => `<li><a href="#${o.id}">${esc(o.n)}</a><span>${esc(o.about)}</span></li>`).join('')}${su.slice(0, 4).map(o => `<li><a href="#${o.id}">${esc(o.n)}</a><span>${esc(o.what)}</span></li>`).join('')}</ul><a class="btn btn--ghost" href="#odigos-partner">Αναζήτηση συνεργάτη${icon('arrow')}</a></div></div><p class="note">Ενδεικτική αντιστοίχιση. Οι επίσημες κατηγορίες RIS3 και οι συγκεντρώσεις ανά Π.Ε. επικυρώνονται στο στάδιο απογραφής.</p></div>`;
  }
  function ecoView() {
    const uni = D.orgs.filter(o => o.kind === 'university' && !o.parent && !o.extra), mult = D.orgs.filter(o => o.kind === 'company');
    return { title: 'Το οικοσύστημα της ΠΚΜ', html: `${crumbs([{ l: 'Οικοσύστημα' }])}<div class="eco"><header class="vhead vhead--eco"><p class="kicker">Microsite · Κεντρική Μακεδονία</p><h1>Το οικοσύστημα καινοτομίας της Κεντρικής Μακεδονίας</h1><p class="lede">Πανεπιστήμια, ερευνητικά κέντρα, επιχειρήσεις τεχνολογίας και παραγωγικοί τομείς σε επτά Περιφερειακές Ενότητες, σε έναν χάρτη.</p><div class="actions"><a class="btn btn--primary" href="#xartis">Άνοιγμα χάρτη${icon('arrow')}</a><button type="button" class="btn" data-act="lang">English version</button></div></header>${factTiles()}
      ${section('Διαδραστικός χάρτης', mapHTML({ mode: 'full' }))}
      ${section('Οι επτά Περιφερειακές Ενότητες', unitCards())}
      ${section('Παραγωγικοί τομείς και ερευνητική προσφορά', matchHTML())}
      ${section('Πανεπιστήμια και ανθρώπινο δυναμικό', cards(uni, 'cards--orgs') + '<p class="note">Οι δείκτες φοιτητών, αποφοίτων και ερευνητικού προσωπικού ανά ίδρυμα αντλούνται και επικυρώνονται στη Φάση Γ.</p>')}
      ${section('Ερευνητική δυναμικότητα', cards(D.orgs.filter(o => o.kind === 'research' && !o.parent), 'cards--orgs'))}
      ${section('Πολυεθνικές και επενδύσεις', cards(mult, 'cards--orgs'))}
      ${section('Startups και τεχνοβλαστοί', cards(D.startups.slice(0, 6), 'cards--startups') + `<p><a class="btn btn--ghost" href="#startups">Όλες οι ${D.startups.length} εγγραφές${icon('arrow')}</a></p>`)}
      <p><a class="btn" href="#foreis">Πλήρες μητρώο φορέων (${D.orgs.length})</a></p></div>` };
  }
  function unitView(uid) {
    const u = D.units.find(x => x.id === uid); if (!u) return ecoView();
    const orgs = D.orgs.filter(o => o.unit === uid), ev = sortBy(D.events.filter(e => e.unit === uid && status(e) !== 'closed'), 'start'), col = D.collab.filter(c => c.unit === uid), su = D.startups.filter(s => s.unit === uid);
    S.map.unit = uid; S.map.vb = null;
    return { title: 'Π.Ε. ' + u.n, html: `${crumbs([{ l: 'Οικοσύστημα', h: '#oikosystima' }, { l: 'Π.Ε. ' + u.n }])}<article class="detail"><header class="dhead"><p class="kicker">Περιφερειακή Ενότητα</p><h1>${u.n}</h1></header><div class="dgrid"><div class="dmain"><p class="lede">${esc(u.blurb)}</p>${facts([['Έδρα', u.seat], ['Μόνιμος πληθυσμός (2021)', fmt.num(u.pop)], ['Έκταση', fmt.num(u.area) + ' km²'], ['Τομείς με έμφαση', u.focus.map(s => lab(D.sectors, s)).join(', ')], ['Επιχειρήσεις ανά κλάδο', 'Προς άντληση από ΕΛΣΤΑΤ (Φάση Γ)'], ['Απασχόληση και προστιθέμενη αξία', 'Προς άντληση από ΕΛΣΤΑΤ (Φάση Γ)']])}</div><div class="dside"><div class="minimap">${mapHTML({ mode: 'mini', unit: uid })}</div><aside class="prov"><h2>Τεκμηρίωση</h2><dl><div><dt>Πληθυσμός και έκταση</dt><dd>ΕΛΣΤΑΤ, Απογραφή 2021</dd></div><div><dt>Τομείς με έμφαση</dt><dd>Ενδεικτική αποτύπωση, προς επικύρωση</dd></div></dl></aside></div></div>${section(`Φορείς στην Π.Ε. (${orgs.length})`, orgs.length ? cards(orgs, 'cards--orgs') : '<div class="empty"><p>Το αρχικό μητρώο δεν περιλαμβάνει ακόμη φορείς σε αυτή την Π.Ε. Η απογραφή της Φάσης Α θα καλύψει το κενό.</p></div>')}${section('Startups και τεχνοβλαστοί', su.length ? cards(su.slice(0, 6)) : '')}${section('Επόμενες εκδηλώσεις', ev.length ? cards(ev, 'cards--events') : '')}${section('Αιτήματα συνεργασίας', col.length ? cards(col) : '')}</article>` };
  }
  const mapView = () => ({ title: 'Διαδραστικός χάρτης', html: head('Διαδραστικός χάρτης', 'Ενεργοποιήστε επίπεδα, επιλέξτε Περιφερειακή Ενότητα ή τομέα και δείτε τους φορείς σε χάρτη και σε λίστα.', [{ l: 'Οικοσύστημα', h: '#oikosystima' }, { l: 'Χάρτης' }]) + mapHTML({ mode: 'full' }) });

  /* newsletter + partner area */
  const newsletterHTML = () => `<form class="nl" data-form="nl"><div class="nl__topics" role="group" aria-label="Θεματικές ενημέρωσης">${['Χρηματοδοτήσεις', 'Εκδηλώσεις', 'Διαγωνισμοί', 'Έρευνα και συνεργασίες', 'Δεξιότητες'].map((t, i) => `<label><input type="checkbox" id="nl-t${i}" ${i < 2 ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div><div class="nl__row"><label class="sr" for="nl-email">Email</label><input id="nl-email" type="email" required placeholder="email@paradeigma.gr" autocomplete="email"><button class="btn btn--primary" type="submit">Εγγραφή</button></div><p class="nl__msg" id="nl-msg" role="status"></p></form>`;
  const nlView = () => ({ title: 'Στοχευμένες ενημερώσεις', html: head('Στοχευμένες ενημερώσεις', 'Λάβετε email μόνο για τις θεματικές και τις προθεσμίες που σας ενδιαφέρουν. Διαγραφή με ένα κλικ.', [{ l: 'Ενημερώσεις' }]) + `<div class="panel">${newsletterHTML()}</div>` });
  const FLOW = ['Υποβολή ή εισαγωγή', 'Έλεγχος από επιμελητή', 'Έγκριση', 'Δημοσίευση', 'Επικαιροποίηση', 'Λήξη και αρχειοθέτηση'];
  function adminView() {
    const ed = S.role === 'editor';
    const form = `<form class="panel aform" data-form="submit"><h2>Υποβολή περιεχομένου</h2><div class="aform__g"><label class="fld"><span>Είδος</span><select id="sub-type"><option>Εκδήλωση</option><option>Είδηση</option><option>Πρόσκληση χρηματοδότησης</option><option>Διαγωνισμός</option><option>Αίτημα συνεργασίας</option><option>Διόρθωση καρτέλας φορέα</option></select></label><label class="fld"><span>Φορέας</span><select id="sub-org">${D.orgs.filter(o => !o.extra && !o.parent).map(o => `<option>${esc(o.short)}</option>`).join('')}</select></label><label class="fld fld--wide"><span>Τίτλος (υποχρεωτικό)</span><input id="sub-title" required minlength="8" placeholder="π.χ. Ημερίδα για τη γεωργία ακριβείας"></label><label class="fld"><span>Ημερομηνία ή προθεσμία</span><input id="sub-date" type="date"></label><label class="fld"><span>Επίσημος σύνδεσμος (υποχρεωτικό)</span><input id="sub-url" type="url" required placeholder="https://"></label></div><div class="actions"><button class="btn btn--primary" type="submit">Υποβολή για έλεγχο</button><span class="note">Τα υποχρεωτικά πεδία ελέγχονται πριν από την υποβολή.</span></div></form>`;
    const rows = S.queue.map(q => `<tr><td><b>${esc(q.t)}</b><small>${esc(q.type)} · ${esc(q.by)}</small></td><td><span class="st st--${['Υποβλήθηκε', 'Σε έλεγχο'].includes(q.state) ? 'wait' : q.state.startsWith('Επιστρ') ? 'back' : 'ok'}">${esc(q.state)}</span></td><td>${fmt.dm(q._when)}</td><td>${!ed && ['Υποβλήθηκε', 'Σε έλεγχο'].includes(q.state) ? `<button type="button" class="btn btn--sm" data-act="qapprove" data-id="${q.id}">Έγκριση</button> <button type="button" class="btn btn--sm btn--ghost" data-act="qreturn" data-id="${q.id}">Επιστροφή</button>` : ''}</td></tr>`).join('');
    return { title: 'Για φορείς', html: head('Για συνεργαζόμενους φορείς', 'Οι φορείς του οικοσυστήματος υποβάλλουν και ενημερώνουν το υλικό τους. Η Περιφέρεια ελέγχει και δημοσιεύει.', [{ l: 'Για φορείς' }]) + `<p class="note note--box">Επίδειξη ροής εργασίας χωρίς σύνδεση. Στην πραγματική πύλη η πρόσβαση γίνεται με εξουσιοδοτημένο λογαριασμό και κάθε αλλαγή καταγράφεται με ιστορικό εκδόσεων.</p><ol class="flow">${FLOW.map((f, i) => `<li><i>${i + 1}</i>${f}</li>`).join('')}</ol><div class="seg seg--role" role="group" aria-label="Ρόλος"><button type="button" class="${ed ? 'on' : ''}" data-act="role" data-v="editor">Συντάκτης φορέα</button><button type="button" class="${!ed ? 'on' : ''}" data-act="role" data-v="curator">Επιμελητής ΠΚΜ</button></div>${ed ? form : ''}<div class="panel"><h2>${ed ? 'Οι υποβολές σας και η κατάστασή τους' : 'Ουρά ελέγχου'}</h2><div class="tablewrap"><table class="qtable"><thead><tr><th>Εγγραφή</th><th>Κατάσταση</th><th>Ημ/νία</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>` };
  }
  const savedView = () => { const it = S.saved.map(id => byId[id]).filter(Boolean); return { title: 'Αποθηκευμένα', html: head('Αποθηκευμένες εγγραφές', 'Οι ευκαιρίες που σημειώσατε. Στο demo αποθηκεύονται μόνο σε αυτόν τον browser.', [{ l: 'Αποθηκευμένα' }]) + (it.length ? cards(it, 'cards--mixed') : '<div class="empty"><p>Δεν έχετε αποθηκεύσει κάτι ακόμη. Πατήστε «Αποθήκευση» σε οποιαδήποτε καρτέλα.</p></div>') }; };

  /* ---------- map widget ---------- */
  const mapHTML = o => `<div class="map map--${o.mode}" data-map='${esc(JSON.stringify(o))}'></div>`;
  const proj = (lon, lat) => [(lon - M.lon0) * M.k * M.s, (M.lat1 - lat) * M.s];
  const LAYERS = [['innovation', 'Φορείς καινοτομίας'], ['research', 'Ερευνητικά κέντρα'], ['university', 'Πανεπιστήμια'], ['support', 'Κέντρα υποστήριξης'], ['company', 'Επιχειρήσεις'], ['infra', 'Υποδομές']];
  const PTS = D.orgs.map((o, i) => { const [x, y] = proj(o.lon, o.lat); const near = D.orgs.slice(0, i).filter(p => Math.abs(p.lon - o.lon) < 0.006 && Math.abs(p.lat - o.lat) < 0.005).length; return { o, x, y, near }; });
  const FULL = [-24, -24, M.w + 48, M.h + 48], URBAN = (() => { const a = proj(22.76, 40.74), b = proj(23.14, 40.46); return [a[0], a[1], b[0] - a[0], b[1] - a[1]]; })();
  function mountMap(el) {
    const o = JSON.parse(el.dataset.map), mini = o.mode === 'mini', st = S.map;
    const draw = () => {
      const unit = mini ? o.unit : st.unit;
      let vb = mini ? null : st.vb;
      if (!vb) { if (unit) { const b = M.units[unit].bbox, pad = 28; vb = [b[0] - pad, b[1] - pad, b[2] - b[0] + 2 * pad, b[3] - b[1] + 2 * pad]; } else vb = FULL.slice(); }
      if (mini && o.focus && byId[o.focus]) { vb = FULL.slice(); }
      const wide = vb[2] > 640, r = Math.max(vb[2] / 115, 1.6);
      const vis = PTS.filter(p => (mini || st.layers[p.o.kind]) && (mini || !st.sector || p.o.sectors.includes(st.sector)) && (mini ? (o.focus ? p.o.id === o.focus : p.o.unit === unit) : (!unit || p.o.unit === unit)));
      const shapes = D.units.map(u => { const g = M.units[u.id], on = unit === u.id, hot = !mini && st.sector && u.focus.includes(st.sector); return `<path d="${g.d}" class="mu${on ? ' on' : ''}${hot ? ' hot' : ''}" data-u="${u.id}" tabindex="${mini ? -1 : 0}" role="button" aria-label="Π.Ε. ${u.n}"><title>Π.Ε. ${u.n}</title></path>`; }).join('');
      const labels = wide ? D.units.map(u => { const g = M.units[u.id], n = vis.filter(p => p.o.unit === u.id).length; return `<g class="ml" transform="translate(${g.c[0]},${g.c[1]})"><text class="ml__t" y="${mini ? 0 : -r * 1.7}">${u.n}</text>${!mini && n ? `<g class="mb" data-u="${u.id}"><circle r="${r * 1.5}"/><text y="${r * 0.5}" style="font-size:${r * 1.4}px">${n}</text></g>` : ''}</g>`; }).join('') : '';
      const pts = (!wide || mini) ? vis.map(p => { const a = p.near * 2.4, d = p.near ? r * 1.15 * Math.sqrt(p.near) : 0, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; return `<circle class="mp mp--${p.o.kind}${st.sel === p.o.id || o.focus === p.o.id ? ' on' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(mini ? r * 1.6 : r).toFixed(1)}" data-o="${p.o.id}" tabindex="${mini ? -1 : 0}" role="button" aria-label="${esc(p.o.n)}"><title>${esc(p.o.n)}</title></circle>`; }).join('') : '';
      const svg = `<svg class="map__svg" viewBox="${vb.map(v => v.toFixed(1)).join(' ')}" role="group" aria-label="Χάρτης Περιφέρειας Κεντρικής Μακεδονίας" style="--lab:${(vb[2] / 52).toFixed(1)}px">${shapes}${labels}${pts}</svg>`;
      if (mini) { el.innerHTML = svg + `<p class="map__cap">${o.focus ? esc(byId[o.focus].addr || '') : 'Π.Ε. ' + lab(D.units, unit)} · <a href="#xartis">Άνοιγμα χάρτη</a></p>`; return; }
      const sel = st.sel && byId[st.sel];
      const tools = `<div class="map__tools"><div class="map__layers" role="group" aria-label="Επίπεδα">${LAYERS.map(([k, n]) => `<label class="lay lay--${k}"><input type="checkbox" data-lay="${k}" ${st.layers[k] ? 'checked' : ''}><i></i><span>${n}</span></label>`).join('')}</div><label class="fld fld--inline"><span>Τομέας</span><select data-msec id="map-sector"><option value="">Όλοι</option>${D.sectors.map(s => `<option value="${s.id}"${st.sector === s.id ? ' selected' : ''}>${esc(s.n)}</option>`).join('')}</select></label></div>`;
      const zoom = `<div class="map__zoom"><button type="button" data-z="in" aria-label="Μεγέθυνση">+</button><button type="button" data-z="out" aria-label="Σμίκρυνση">−</button><button type="button" data-z="urban">Θεσσαλονίκη–Θέρμη</button><button type="button" data-z="all">Όλη η Περιφέρεια</button></div>`;
      const cardSel = sel ? `<div class="map__card"><button type="button" class="x" data-x aria-label="Κλείσιμο">${icon('close')}</button><p class="kicker">${KIND[sel.kind]}</p><h3>${esc(sel.n)}</h3><p>${esc(sel.about)}</p><dl><div><dt>Τοποθεσία</dt><dd>${esc(sel.addr)}</dd></div>${sel.services.length ? `<div><dt>Υπηρεσίες</dt><dd>${sel.services.map(s => lab(D.services, s)).join(', ')}</dd></div>` : ''}${sel.web ? `<div><dt>Ιστοσελίδα</dt><dd><a href="${esc(sel.web)}" target="_blank" rel="noopener">${esc(sel.web.replace(/^https?:\/\/(www\.)?/, ''))}</a></dd></div>` : ''}</dl><a class="btn btn--primary" href="#${sel.id}">Καρτέλα φορέα${icon('arrow')}</a></div>` : '';
      const u = unit && D.units.find(x => x.id === unit);
      const list = `<div class="map__list"><h3>${u ? 'Π.Ε. ' + u.n : 'Όλη η Περιφέρεια'} <small>${vis.length} σημεία</small></h3>${u ? `<p class="map__u">${fmt.num(u.pop)} κάτοικοι · ${u.focus.map(s => lab(D.sectors, s)).join(', ')} · <a href="#pe-${u.id}">Προφίλ Π.Ε.</a></p>` : ''}<ul>${vis.map(p => `<li><button type="button" data-o="${p.o.id}" class="${st.sel === p.o.id ? 'on' : ''}"><i class="dot dot--${p.o.kind}"></i><span>${esc(p.o.n)}</span></button></li>`).join('') || '<li class="none">Κανένα σημείο με αυτά τα επίπεδα.</li>'}</ul></div>`;
      el.innerHTML = `${tools}<div class="map__wrap"><div class="map__stage">${svg}${zoom}${cardSel}</div>${list}</div><p class="map__cap">Διοικητικά όρια: © EuroGeographics, Eurostat GISCO (NUTS 2024). Οι θέσεις των σημείων είναι κατά προσέγγιση.</p>`;
      el._vb = vb;
    };
    draw();
    if (mini) return;
    const pickUnit = u => { st.unit = st.unit === u ? null : u; st.vb = null; st.sel = null; draw(); };
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-u],[data-o],[data-z],[data-x]'); if (!t) return;
      if (t.dataset.z) { const v = el._vb, z = t.dataset.z; if (z === 'all') { st.unit = null; st.vb = null; } else if (z === 'urban') { st.unit = 'thessaloniki'; st.vb = URBAN.slice(); } else { const f = z === 'in' ? 0.62 : 1.6, w = Math.min(v[2] * f, FULL[2]), h = Math.min(v[3] * f, FULL[3]); st.vb = [v[0] + (v[2] - w) / 2, v[1] + (v[3] - h) / 2, w, h]; if (w >= FULL[2]) { st.vb = null; st.unit = null; } } draw(); }
      else if ('x' in t.dataset) { st.sel = null; draw(); }
      else if (t.dataset.o) { st.sel = t.dataset.o; const p = byId[st.sel]; if (el._vb[2] > 640) { st.unit = p.unit; st.vb = null; } draw(); }
      else if (t.dataset.u) pickUnit(t.dataset.u);
    });
    el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.mu,.mp')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
    el.addEventListener('change', e => { if (e.target.dataset.lay) { st.layers[e.target.dataset.lay] = e.target.checked; draw(); } else if ('msec' in e.target.dataset) { st.sector = e.target.value; draw(); document.getElementById('map-sector')?.focus(); } });
  }

  /* ---------- routing + render ---------- */
  function resolve(r) {
    if (!r || r === 'arxiki') return { home: true, title: 'Αρχική', html: PKM.skin.home() };
    if (byId[r]) return detailView(byId[r]);
    if (r === 'odigos') return needsView();
    if (r.startsWith('odigos-')) return wizardView(r.slice(7));
    if (r.startsWith('pe-')) return unitView(r.slice(3));
    if (r === 'anazitisi') return searchView();
    if (r === 'oikosystima') return ecoView();
    if (r === 'xartis') return mapView();
    if (r === 'enimerosi') return nlView();
    if (r === 'gia-foreis') return adminView();
    if (r === 'apothikevmena') return savedView();
    const p = pillarByRoute(r); if (p) return listView(p);
    return { title: 'Η σελίδα δεν βρέθηκε', html: head('Η σελίδα δεν βρέθηκε', 'Ο σύνδεσμος δεν αντιστοιχεί σε περιεχόμενο της πύλης.', [{ l: 'Σφάλμα' }]) + '<p><a class="btn btn--primary" href="#arxiki">Επιστροφή στην αρχική</a></p>' };
  }
  const ABOUT = `<h2 id="dlg-t">Τι βλέπετε σε αυτό το πρωτότυπο</h2><p>Πρόκειται για σχεδιαστική πρόταση και λειτουργικό πρωτότυπο διεπαφής. Δεν είναι επίσημος ιστότοπος της Περιφέρειας Κεντρικής Μακεδονίας και δεν συνδέεται με βάση δεδομένων.</p><ul><li><b>Πραγματικά στοιχεία:</b> οι φορείς του Παραρτήματος 1, οι τεχνοβλαστοί από τον δημόσιο κατάλογο του ΑΠΘ, ο πληθυσμός και η έκταση ανά Π.Ε. (ΕΛΣΤΑΤ 2021), τα όρια του χάρτη (Eurostat) και όσες ειδήσεις, εκδηλώσεις και προσκλήσεις αναφέρουν πηγή.</li><li><b>Ενδεικτικά πεδία:</b> όπου μια πραγματική εγγραφή φέρει την ένδειξη «ενδεικτικό», το συγκεκριμένο πεδίο (συνήθως ημερομηνία) συμπληρώθηκε για την επίδειξη.</li><li><b>Δείγματα:</b> οι εγγραφές με την ένδειξη «δείγμα» δημιουργήθηκαν για να φανεί η λειτουργία σε όλες τις Περιφερειακές Ενότητες.</li></ul><p>Φόρμες, αποθηκεύσεις και υποβολές λειτουργούν μόνο τοπικά στον browser σας. Τίποτα δεν αποστέλλεται.</p>`;
  function dialogHTML() {
    const d = S.dlg; if (!d) return '';
    let inner = d.t === 'about' ? ABOUT : d.t === 'report' ? `<h2 id="dlg-t">Αναφορά λάθους</h2><p>Εγγραφή: <b>${esc((byId[d.id] || {}).t || (byId[d.id] || {}).n)}</b></p><form data-form="report"><label class="fld"><span>Τι πρέπει να διορθωθεί;</span><textarea id="rep-text" rows="4" required placeholder="π.χ. Η προθεσμία παρατάθηκε"></textarea></label><div class="actions"><button class="btn btn--primary" type="submit">Υποβολή αναφοράς</button></div></form>` : `<h2 id="dlg-t">${esc(d.h)}</h2><p>${esc(d.p)}</p>`;
    return `<div class="dlg" data-act="dlgx"><div class="dlg__box" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><button type="button" class="x" data-act="dlgx" aria-label="Κλείσιμο">${icon('close')}</button>${inner}</div></div>`;
  }
  function render(scroll) {
    const app = document.getElementById('app'), ae = document.activeElement, fid = ae && ae.id, pos = ae && ae.selectionStart;
    const v = resolve(S.route), k = PKM.skin;
    const enR = S.lang === 'en' && k.nameEn && v.home;
    app.innerHTML = (enR ? `<div class="ribbon"><span><b>Demo prototype</b> · Concept ${k.letter} “${k.nameEn}” · sample data · not an official website of the Region of Central Macedonia</span><button type="button" data-act="about">What is real?</button></div>` : `<div class="ribbon"><span><b>Πρωτότυπο επίδειξης</b> · Πρόταση ${k.letter} «${k.name}» · ενδεικτικά δεδομένα · δεν είναι επίσημος ιστότοπος της ΠΚΜ</span><button type="button" data-act="about">Τι είναι πραγματικό;</button></div>`) + k.shell(v, S.route) + dialogHTML() + (S.toast ? `<div class="toast" role="status">${esc(S.toast)}</div>` : '');
    app.querySelectorAll('[data-map]').forEach(mountMap);
    document.title = `${v.title} · Πύλη Καινοτομίας ΠΚΜ · Πρόταση ${k.letter}`;
    if (k.after) k.after(v, S.route);
    if (scroll) { const sc = k.scroller && document.querySelector(k.scroller); (sc || window).scrollTo(0, 0); const h = app.querySelector('main h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    else if (fid) { const n = document.getElementById(fid); if (n) { n.focus({ preventScroll: true }); try { if (pos != null) n.setSelectionRange(pos, pos); } catch (e) { } } }
    if (S.dlg) { const x = app.querySelector('.dlg__box textarea, .dlg__box .x'); x && x.focus(); }
  }
  let toastT;
  const toast = m => { S.toast = m; clearTimeout(toastT); toastT = setTimeout(() => { S.toast = ''; const t = document.querySelector('.toast'); t && t.remove(); }, 4200); };
  const go = r => { if (location.hash.slice(1) === r) { S.route = r; render(true); } else location.hash = r; };
  PKM.go = go; PKM.rerender = () => render();

  function onClick(e) {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, d = b.dataset;
    if (a === 'dlgx') { if (e.target !== b && !e.target.closest('.x')) return; S.dlg = null; }
    else if (a === 'about') S.dlg = { t: 'about' };
    else if (a === 'clear') S.filters[d.p] = {};
    else if (a === 'evview') S.evView = d.v;
    else if (a === 'cal') { const n = new Date(S.cal.y, S.cal.m + +d.d, 1); S.cal = { y: n.getFullYear(), m: n.getMonth() }; }
    else if (a === 'save') { const i = S.saved.indexOf(d.id); i < 0 ? S.saved.push(d.id) : S.saved.splice(i, 1); try { localStorage.setItem('pkm-demo-saved', JSON.stringify(S.saved)); } catch (er) { } toast(i < 0 ? 'Αποθηκεύτηκε στα «Αποθηκευμένα».' : 'Αφαιρέθηκε από τα αποθηκευμένα.'); }
    else if (a === 'report') S.dlg = { t: 'report', id: d.id };
    else if (a === 'interest') S.dlg = { t: 'msg', h: 'Εκδήλωση ενδιαφέροντος', p: 'Στην πραγματική πύλη, το αίτημά σας προωθείται στον φορέα που ανάρτησε τη συνεργασία μέσω της συντονιστικής ομάδας. Στο demo δεν αποστέλλεται τίποτα.' };
    else if (a === 'lang') S.dlg = { t: 'msg', h: 'English version', p: 'Η πλήρης αγγλική έκδοση του microsite προβλέπεται στη Φάση Γ του έργου. Το πρωτότυπο παρουσιάζει την ελληνική.' };
    else if (a === 'wpick') { const w = S.wiz[d.n]; if (d.v) w.a[d.k] = d.v; else delete w.a[d.k]; w.i++; }
    else if (a === 'wgo') S.wiz[d.n].i = +d.i;
    else if (a === 'wreset') S.wiz[d.n] = { i: 0, a: {} };
    else if (a === 'qtab') S.qtab = d.v;
    else if (a === 'q') { S.q = d.v; S.qtab = 'all'; if (S.route !== 'anazitisi') return go('anazitisi'); }
    else if (a === 'eco') S.eco.sector = d.v;
    else if (a === 'role') S.role = d.v;
    else if (a === 'qapprove' || a === 'qreturn') { const q = S.queue.find(x => x.id === d.id); q.state = a === 'qapprove' ? 'Εγκρίθηκε και δημοσιεύτηκε' : 'Επιστράφηκε στον συντάκτη'; q._when = TODAY; toast(a === 'qapprove' ? 'Η εγγραφή εγκρίθηκε.' : 'Η εγγραφή επιστράφηκε για διόρθωση.'); }
    else if (PKM.skin.act && PKM.skin.act(a, d) !== false) { }
    else return;
    render(a === 'wpick' || a === 'wgo' || a === 'wreset');
  }
  function onInput(e) {
    const t = e.target;
    if (t.dataset.f) { const [p, k] = t.dataset.f.split(':'); F(p)[k] = t.value; render(); }
    else if (t.dataset.s) { S[t.dataset.s] = t.value; render(); }
    else if (t.dataset.live === 'q' && S.route === 'anazitisi') { S.q = t.value; render(); }
  }
  function onSubmit(e) {
    const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
    const k = f.dataset.form;
    if (k === 'search') { const i = f.querySelector('input[type=search]'); S.q = i.value; S.qtab = 'all'; if (S.route === 'anazitisi') render(); else go('anazitisi'); }
    else if (k === 'nl') { const m = f.querySelector('.nl__msg'); m.textContent = 'Στο demo δεν αποθηκεύεται και δεν αποστέλλεται τίποτα. Στην πραγματική πύλη θα λάβετε email επιβεβαίωσης για τις θεματικές που επιλέξατε.'; f.reset(); }
    else if (k === 'report') { const it = byId[S.dlg.id]; S.queue.unshift({ id: 'q' + Date.now(), t: 'Αναφορά λάθους: ' + (it.t || it.n), type: 'Αναφορά επισκέπτη', by: 'Επισκέπτης', state: 'Υποβλήθηκε', _when: TODAY }); S.dlg = null; toast('Η αναφορά καταχωρίστηκε στην ουρά ελέγχου (demo).'); render(); }
    else if (k === 'submit') { S.queue.unshift({ id: 'q' + Date.now(), t: document.getElementById('sub-title').value, type: document.getElementById('sub-type').value, by: document.getElementById('sub-org').value, state: 'Υποβλήθηκε', _when: TODAY }); toast('Η υποβολή καταχωρίστηκε και περιμένει έλεγχο.'); render(); }
  }

  PKM.boot = function (saved) {
    saved = saved || {};
    if (saved.filters) S.filters = saved.filters; if (saved.wiz) S.wiz = saved.wiz; if (saved.q) S.q = saved.q;
    S.route = decodeURIComponent(location.hash.slice(1));
    const app = document.getElementById('app');
    app.addEventListener('click', onClick); app.addEventListener('input', onInput); app.addEventListener('change', e => { if (e.target.tagName === 'SELECT') return; }); app.addEventListener('submit', onSubmit);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.dlg) { S.dlg = null; render(); } });
    window.addEventListener('hashchange', () => { S.route = decodeURIComponent(location.hash.slice(1)); S.dlg = null; render(true); });
    window.claude?.hot?.snapshot?.(() => ({ filters: S.filters, wiz: S.wiz, q: S.q }));
    render();
  };

  /* what the skins build with */
  Object.assign(PKM, { D, T, PILLARS, NEEDS, KIND, TODAY, fmt, esc, icon, card, cards, pill, due, tags, flag, status, sortBy, lab, unitName, needsHTML, factTiles, unitCards, matchHTML, mapHTML, newsletterHTML, days, byId,
    deadlines: n => sortBy([...D.funding, ...D.competitions, ...D.skills].filter(x => status(x) === 'open' && x._closes), 'deadline').slice(0, n),
    upcoming: n => sortBy(D.events.filter(e => status(e) !== 'closed'), 'start').slice(0, n),
    latest: n => sortBy(D.news, 'date').slice(0, n),
    rows: items => `<ul class="rows">${items.map(it => { const d = it._closes || it._start || it._date; return `<li><a href="#${it.id}"><span class="rows__d"><b>${d.getDate()}</b>${MONS[d.getMonth()]}</span><span class="rows__t"><b>${esc(it.t || it.n)}</b><small>${esc(T[it._type].n)} · ${esc(it.host || it.source || it.place || it.src || '')}</small></span><span class="rows__s">${it._type === 'events' ? esc(it.unit ? lab(D.units, it.unit) : 'Εκτός ΠΚΜ') : due(it)}</span></a></li>`; }).join('')}</ul>`,
    navItems: () => PILLARS.map(p => ({ route: p.route, n: p.s || p.n, full: p.n, d: p.d, id: p.id })),
    isActive: (route, cur) => { if (cur === route) return true; const it = byId[cur]; if (it) { const t = it._type; const pr = t === 'orgs' ? (['research', 'university'].includes(it.kind) ? 'erevna' : ['innovation', 'support'].includes(it.kind) ? 'ypostirixi' : 'oikosystima') : (PILLARS.find(p => p.id === t) || {}).route; return pr === route; } return route === 'oikosystima' && (cur === 'xartis' || cur === 'foreis' || cur.startsWith('pe-')); },
    featured: n => ['o5', 'o8', 'o1', 'o4', 'o19', 'o30', 'o2', 'o37'].slice(0, n).map(id => byId[id]),
    searchBox: (id, ph, btn) => `<form class="sbox" data-form="search"><label for="${id}" class="sr">Αναζήτηση σε όλη την πύλη</label>${icon('search')}<input id="${id}" type="search" placeholder="${esc(ph || 'Αναζήτηση προγράμματος, φορέα, τεχνολογίας')}" autocomplete="off"><button class="btn btn--primary" type="submit">${esc(btn || 'Αναζήτηση')}</button></form>`,
    footer: () => `<footer class="foot"><div class="foot__in"><div><b>Πύλη Καινοτομίας ΠΚΜ</b><p>Ενιαίο σημείο αναφοράς για την έρευνα, την τεχνολογία, την καινοτομία και την επιχειρηματικότητα στην Κεντρική Μακεδονία.</p></div><nav aria-label="Υποσέλιδο"><a href="#odigos">Τι χρειάζεστε;</a><a href="#foreis">Μητρώο φορέων</a><a href="#xartis">Χάρτης</a><a href="#enimerosi">Ενημερώσεις</a><a href="#gia-foreis">Για φορείς</a><a href="#apothikevmena">Αποθηκευμένα</a></nav><p class="foot__legal">Πρωτότυπο επίδειξης της infoteam HELLAS για συζήτηση με την Περιφέρεια Κεντρικής Μακεδονίας. Δεν αποτελεί επίσημο ιστότοπο. Πηγές: Παράρτημα 1 της πρότασης, ris3rcm.eu, rc.auth.gr, ΕΛΣΤΑΤ, Eurostat GISCO, δημοσιεύματα Τύπου.</p></div></footer>`,
  });
})();
