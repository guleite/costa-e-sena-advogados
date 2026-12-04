/* =========================================================
   Costa & Sena — interações e animações da página
   ========================================================= */
(function () {
  const WA_NUMBER = '5561994659412';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isDesktop = () => window.innerWidth > 900;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const root = document.documentElement;

  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* =========================================================
     Rolagem suave (Lenis)
     ========================================================= */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    $$('.lead__box, .nav').forEach(el => el.setAttribute('data-lenis-prevent', ''));
  }
  function scrollToEl(el) {
    if (lenis) lenis.scrollTo(el, { offset: -60, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const el = document.querySelector(id); if (!el) return;
    e.preventDefault(); scrollToEl(el);
  });

  /* =========================================================
     Preloader e sequência de abertura
     ========================================================= */
  const loader = $('#loader');
  const t0 = performance.now();
  function revealPage() {
    const wait = reduce ? 0 : Math.max(0, 1500 - (performance.now() - t0));
    setTimeout(() => {
      loader && loader.classList.add('is-done');
      setTimeout(() => root.classList.add('is-loaded'), reduce ? 0 : 450);
      setTimeout(() => loader && (loader.style.display = 'none'), reduce ? 0 : 1300);
    }, wait);
  }
  if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1800))]).then(revealPage);
  else revealPage();

  /* =========================================================
     Divisão de títulos em palavras
     ========================================================= */
  $$('[data-reveal="words"]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map((w, i) => '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w + '</span></span>').join(' ');
  });
  $$('[data-reveal="stagger"]').forEach(el => [...el.children].forEach((c, i) => c.style.setProperty('--i', i)));

  /* manifesto: cada palavra acende com a rolagem */
  const mText = $('#manifestoText');
  let mWords = [];
  if (mText) {
    mText.innerHTML = mText.textContent.trim().split(/\s+/).map(w => '<span class="mw">' + w + '</span>').join(' ');
    mWords = $$('.mw', mText);
    if (reduce) mWords.forEach(w => w.classList.add('on'));
  }

  /* =========================================================
     Revelação ao entrar na tela
     ========================================================= */
  const counted = new WeakSet();
  function countUp(el) {
    if (counted.has(el)) return; counted.add(el);
    const target = +el.dataset.count, dur = reduce ? 0 : 1800, s = performance.now();
    const step = now => {
      const p = dur ? clamp((now - s) / dur, 0, 1) : 1;
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // elementos com clip-path fechado não são detectados pelo observer: observa-se o pai
  const watched = new Map();
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      (watched.get(en.target) || []).forEach(el => {
        el.classList.add('is-in');
        if (el.dataset.reveal === 'clip') setTimeout(() => el.classList.add('done'), 2100);
        $$('[data-count]', el).forEach(countUp);
      });
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
  $$('[data-reveal]').forEach(el => {
    const clipAnc = el.closest('[data-reveal="clip"]');
    const t = clipAnc ? clipAnc.parentElement : el;
    if (!watched.has(t)) { watched.set(t, []); io.observe(t); }
    watched.get(t).push(el);
  });

  /* =========================================================
     Header: some ao descer, volta ao subir + barra de progresso
     ========================================================= */
  const top = $('#top'), progress = $('#progress');
  const navLinks = $$('#nav a');
  const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

  const burger = $('.burger'), nav = $('#nav');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', open);
    nav.classList.toggle('is-open', open);
    if (lenis) open ? lenis.stop() : lenis.start();
    document.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  navLinks.forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* =========================================================
     Faixa em movimento (velocidade acompanha a rolagem)
     ========================================================= */
  const marquee = $('#marquee');
  let mx = 0, mHalf = 0, mDir = 1;
  if (marquee) {
    marquee.innerHTML += marquee.innerHTML;
    const measure = () => { mHalf = marquee.scrollWidth / 2; };
    measure(); window.addEventListener('resize', measure);
    if (document.fonts) document.fonts.ready.then(measure);
  }

  /* =========================================================
     Elementos do loop de rolagem
     ========================================================= */
  const heroCopy = $('[data-parallax]');
  const cards = $$('.stack .card');
  cards.forEach((c, i) => c.style.setProperty('--i', i));
  const pImgs = $$('[data-parallax-img]');
  const footBig = $('.foot__big');
  const track = $('#routeTrack');
  const stops = track ? $$('.route__stops li', track) : [];

  let lastY = window.scrollY, lastT = performance.now(), vel = 0;

  function loop(now) {
    const y = window.scrollY, vh = window.innerHeight;
    const dt = Math.min(0.05, (now - lastT) / 1000) || 0.016;
    const dy = y - lastY;
    vel = vel * 0.85 + (dy / dt) * 0.15;
    if (dy !== 0) mDir = dy > 0 ? 1 : -1;

    // header
    top.classList.toggle('is-solid', y > 40);
    if (!document.body.classList.contains('lead-open') && !nav.classList.contains('is-open')) {
      if (dy > 4 && y > 500) top.classList.add('is-hidden');
      else if (dy < -4 || y < 300) top.classList.remove('is-hidden');
    }
    const max = document.documentElement.scrollHeight - vh;
    progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0).toFixed(4) + ')';

    // link ativo
    let cur = null;
    sections.forEach(s => { const r = s.getBoundingClientRect(); if (r.top < vh * 0.4 && r.bottom > vh * 0.4) cur = s; });
    navLinks.forEach(a => a.classList.toggle('is-current', cur && a.getAttribute('href') === '#' + cur.id));

    if (!reduce) {
      // hero
      if (heroCopy && y < vh * 1.2) {
        heroCopy.style.transform = 'translate3d(0,' + (y * -0.12).toFixed(1) + 'px,0)';
        heroCopy.style.opacity = (1 - clamp(y / (vh * 0.9), 0, 1) * 0.7).toFixed(3);
      }

      // faixa
      if (marquee && mHalf) {
        mx -= (55 + Math.min(Math.abs(vel) * 0.35, 900)) * dt * mDir;
        if (mx <= -mHalf) mx += mHalf;
        if (mx > 0) mx -= mHalf;
        marquee.style.transform = 'translate3d(' + mx.toFixed(1) + 'px,0,0)';
      }

      // manifesto
      if (mText) {
        const r = mText.getBoundingClientRect();
        const p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3), 0, 1);
        const n = Math.round(p * mWords.length);
        mWords.forEach((w, i) => w.classList.toggle('on', i < n));
      }

      // cartões empilhados
      if (isDesktop()) {
        cards.forEach((c, i) => {
          const r = c.getBoundingClientRect();
          const next = cards[i + 1];
          let p = 0;
          if (next) {
            const nr = next.getBoundingClientRect();
            p = clamp(1 - (nr.top - r.top) / r.height, 0, 1);
          }
          c.style.transform = 'scale(' + (1 - p * 0.07).toFixed(4) + ')';
          c.style.filter = p > 0 ? 'brightness(' + (1 - p * 0.35).toFixed(3) + ')' : '';
          const img = $('img', c);
          img.style.transform = 'translate3d(0,' + (clamp(r.top / vh, -1, 1) * -40).toFixed(1) + 'px,0) scale(' + (1.04 + p * 0.06).toFixed(3) + ')';
        });
      }

      // parallax de imagens
      pImgs.forEach(img => {
        const box = img.parentElement.getBoundingClientRect();
        if (box.bottom < 0 || box.top > vh) return;
        const c = (box.top + box.height / 2 - vh / 2) / vh;
        img.style.setProperty('--py', (c * -50).toFixed(1) + 'px');
      });

      // letreiro do rodapé
      if (footBig) {
        const r = footBig.getBoundingClientRect();
        const p = clamp((vh - r.top) / (vh + r.height), 0, 1);
        footBig.style.setProperty('--fx', ((0.25 - p * 0.35) * 100).toFixed(2) + '%');
      }
    }

    // rota da homologação
    if (track) {
      const r = track.getBoundingClientRect();
      let p = clamp((vh * 0.8 - r.top) / (vh * 0.6), 0, 1);
      if (reduce) p = 1;
      track.style.setProperty('--p', p.toFixed(4));
      stops.forEach((s, i) => s.classList.toggle('is-on', p >= i / (stops.length - 1) - 0.001));
    }

    lastY = y; lastT = now;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* parallax depende de --py junto com o scale da revelação */
  const st = document.createElement('style');
  st.textContent = '[data-parallax-img]{transform:translate3d(0,var(--py,0),0) scale(1.08)}' +
    '.js [data-reveal="clip"] [data-parallax-img]{transform:translate3d(0,var(--py,0),0) scale(1.3)}' +
    '.js [data-reveal="clip"].is-in [data-parallax-img]{transform:translate3d(0,var(--py,0),0) scale(1.08)}' +
    '.js [data-reveal="clip"].done [data-parallax-img]{transition:none}';
  document.head.appendChild(st);

  /* =========================================================
     CTA final: fundo acompanha o mouse
     ========================================================= */
  const final = $('#final');
  if (final && finePointer && !reduce) {
    final.addEventListener('pointermove', e => {
      const r = final.getBoundingClientRect();
      final.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5) * -30 + 'px');
      final.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5) * -30 + 'px');
    });
  }

  /* =========================================================
     Botões magnéticos
     ========================================================= */
  if (finePointer && !reduce) {
    $$('[data-magnetic]').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22, y = (e.clientY - r.top - r.height / 2) * 0.35;
        b.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* =========================================================
     Relógios e seletor de cidade
     ========================================================= */
  const fmt = tz => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: tz });
  function tick() { $$('[data-tz]').forEach(b => { b.textContent = fmt(b.dataset.tz).format(new Date()); }); }
  tick(); setInterval(tick, 20000);

  function tzOffset(tz) {
    const d = new Date();
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(d);
    const g = t => +parts.find(p => p.type === t).value;
    return Math.round((Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) - d.getTime()) / 60000);
  }

  let lastCity = null;
  const chipsBox = $('#cityChips'), read = $('#cityRead');
  if (window.CSGlobe && chipsBox) {
    ['lis', 'lon', 'mil', 'nyc', 'mia', 'tor', 'tyo', 'syd'].forEach(id => {
      const c = CSGlobe.cities.find(x => x.id === id);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = c.name; b.dataset.id = id;
      b.setAttribute('aria-pressed', 'false');
      chipsBox.appendChild(b);
    });
    chipsBox.addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      $$('.chip', chipsBox).forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      const c = CSGlobe.cities.find(x => x.id === b.dataset.id);
      CSGlobe.select(c.id);
      const diffMin = tzOffset(c.tz) - tzOffset(CSGlobe.home.tz);
      const h = Math.abs(diffMin / 60);
      const hs = (Number.isInteger(h) ? h : h.toFixed(1).replace('.', ',')) + (h === 1 ? ' hora' : ' horas');
      const rel = diffMin === 0 ? 'o mesmo horário de Brasília' : diffMin > 0 ? hs + ' à frente de Brasília' : hs + ' atrás de Brasília';
      read.innerHTML = 'Em ' + c.name + ' agora são <b>' + fmt(c.tz).format(new Date()) + '</b>, ' + rel + '. Atendemos por vídeo e WhatsApp, no horário que funcionar para você.';
      read.classList.remove('flash'); void read.offsetWidth; read.classList.add('flash');
      lastCity = c.name;
    });
  }

  /* =========================================================
     Verificação de busca e apreensão
     ========================================================= */
  const checks = $$('.check input'), verdict = $('#verdict'), vText = $('#verdictText');
  const VERDICTS = [
    'Marque os itens acima para ver uma orientação inicial.',
    'Ainda há margem para agir com calma. Uma revisão do contrato pode identificar juros, tarifas e seguros cobrados de forma indevida.',
    'O sinal amarelo acendeu. Vale conversar com um advogado antes que a cobrança vire processo.',
    'Seu caso pede atenção imediata: há prazo correndo. Fale com a equipe hoje, antes de entregar o veículo ou assinar qualquer acordo.'
  ];
  checks.forEach(c => c.addEventListener('change', () => {
    const on = checks.filter(x => x.checked);
    const w = on.reduce((s, x) => s + +x.dataset.w, 0);
    const lvl = on.length === 0 ? 0 : w >= 3 ? 3 : w >= 2 ? 2 : 1;
    if (+verdict.dataset.level !== lvl) {
      verdict.dataset.level = lvl; vText.textContent = VERDICTS[lvl];
      vText.classList.remove('swap'); void vText.offsetWidth; vText.classList.add('swap');
    }
  }));

  /* =========================================================
     Perguntas frequentes com abertura suave
     ========================================================= */
  $$('.faq details').forEach(d => {
    const sum = $('summary', d), ans = $('.ans', d);
    sum.addEventListener('click', e => {
      if (reduce || !ans.animate) return;
      e.preventDefault();
      if (d.open) {
        const a = ans.animate([{ height: ans.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 450, easing: 'cubic-bezier(.76,0,.24,1)' });
        a.onfinish = () => { d.open = false; };
      } else {
        $$('.faq details[open]').forEach(o => { if (o !== d) $('summary', o).click(); });
        d.open = true;
        const h = ans.offsetHeight;
        ans.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 550, easing: 'cubic-bezier(.2,.7,.1,1)' });
      }
    });
  });

  /* =========================================================
     Botão flutuante: mostra o texto uma vez
     ========================================================= */
  const fab = $('.fab');
  setTimeout(() => { fab.classList.add('is-peek'); setTimeout(() => fab.classList.remove('is-peek'), 3800); }, 5200);

  /* =========================================================
     Popup de qualificação → WhatsApp
     ========================================================= */
  const lead = $('#lead'), form = $('#leadForm');
  const bar = $('#leadBar'), count = $('#leadCount'), leadNav = $('#leadNav');
  const back = $('#leadBack'), next = $('#leadNext'), send = $('#leadSend');
  const steps = $$('.lead__step', form);

  const AREAS = {
    internacional: { label: 'Questão internacional', q: 'O que você precisa resolver?', opts: [
      'Homologar uma sentença estrangeira no Brasil',
      'Divórcio com cônjuge em outro país',
      'Transcrever casamento feito no exterior',
      'Regularizar documentos estrangeiros',
      'Outra demanda internacional'] },
    bancario: { label: 'Financiamento / busca e apreensão', q: 'Em que ponto está a sua situação?', opts: [
      'Estou com parcelas atrasadas',
      'Recebi notificação de cobrança',
      'Fui citado(a) no processo de busca e apreensão',
      'O veículo já foi apreendido',
      'Quero revisar os juros do contrato'], urgent: [2, 3] },
    familia: { label: 'Direito de família', q: 'Qual é o assunto?', opts: [
      'Divórcio consensual',
      'Divórcio litigioso',
      'Guarda ou convivência com os filhos',
      'Pensão alimentícia',
      'Partilha de bens ou inventário'] },
    outro: { label: 'Outro assunto', q: 'Qual é o assunto?', opts: [
      'Direito Médico (erro ou responsabilidade médica)',
      'Outro assunto, explico na conversa'] }
  };

  const state = { area: null, situacao: null, local: null, pais: '', nome: '', horario: null, detalhe: '', extras: [] };
  let step = 1, opener = null, lastUrl = '';
  const TOTAL = 4;

  function pressGroup(group, val) {
    $$('[data-v]', group).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === val ? 'true' : 'false'));
  }
  function buildSituacoes() {
    const a = AREAS[state.area], box = $('#sitOpts');
    $('#sitQ').textContent = a.q;
    box.innerHTML = '';
    a.opts.forEach(o => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'opt'; b.dataset.v = o;
      b.innerHTML = '<b>' + o + '</b>';
      b.setAttribute('aria-pressed', state.situacao === o ? 'true' : 'false');
      box.appendChild(b);
    });
    updateUrgent();
  }
  function isUrgent() {
    const a = AREAS[state.area];
    return !!(a && a.urgent && state.situacao && a.urgent.includes(a.opts.indexOf(state.situacao)));
  }
  function updateUrgent() { $('#urgentNote').hidden = !isUrgent(); }

  function show(n) {
    const backwards = n < step;
    step = n;
    steps.forEach(s => { s.hidden = +s.dataset.step !== n; s.classList.toggle('back', backwards); });
    const done = n === 6;
    leadNav.hidden = done;
    bar.style.width = done ? '100%' : Math.min(100, (n / (TOTAL + 1)) * 100) + '%';
    count.textContent = n <= TOTAL ? n + ' de ' + TOTAL : 'Revisão';
    back.disabled = n === 1;
    next.hidden = n > TOTAL; send.hidden = n !== 5;
    if (n === 2) buildSituacoes();
    if (n === 5) $('#bubble').textContent = message();
    const cur = steps.find(s => +s.dataset.step === n);
    const f = done ? $('#doneTitle') : cur.querySelector('[aria-pressed="true"], input:not([type=hidden]), .opt, button');
    setTimeout(() => f && f.focus({ preventScroll: true }), 80);
  }

  function valid(n) {
    if (n === 1) return !!state.area;
    if (n === 2) return !!state.situacao;
    if (n === 3) return !!state.local && (state.local !== 'outro' || state.pais.trim().length > 1);
    if (n === 4) { const ok = state.nome.trim().length > 1; $('#nomeErr').hidden = ok; return ok; }
    return true;
  }
  function nudge() {
    const cur = steps.find(s => +s.dataset.step === step);
    if (cur.animate && !reduce) cur.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 300 });
  }
  function goNext() { if (!valid(step)) { nudge(); return; } show(step + 1); }

  function message() {
    const a = AREAS[state.area];
    const local = state.local === 'outro' ? state.pais.trim() : state.local;
    const L = ['Olá, Costa & Sena Advogados! Meu nome é ' + state.nome.trim() + '.', ''];
    if (isUrgent()) L.push('*Caso com prazo em andamento*');
    L.push('Assunto: ' + a.label);
    L.push('Situação: ' + state.situacao);
    if (state.extras.length) L.push('No checklist do site, marquei: ' + state.extras.join('; '));
    L.push('Moro em: ' + local);
    if (state.horario) L.push('Melhor período para retorno: ' + state.horario);
    if (state.detalhe.trim()) { L.push(''); L.push('Detalhes: ' + state.detalhe.trim()); }
    L.push(''); L.push('Vim pelo site e gostaria de uma análise inicial.');
    return L.join('\n');
  }

  form.addEventListener('click', e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    const group = b.closest('[data-field]'); const field = group.dataset.field;
    state[field] = b.dataset.v; pressGroup(group, b.dataset.v);
    if (field === 'area') { state.situacao = null; state.extras = []; }
    if (field === 'situacao') updateUrgent();
    if (field === 'local') {
      const other = state.local === 'outro';
      $('#otherCountry').hidden = !other;
      if (other) { setTimeout(() => $('#otherCountry input').focus(), 40); return; }
    }
    if (field === 'horario') return;
    setTimeout(goNext, reduce ? 0 : 260);
  });
  form.addEventListener('input', e => {
    const n = e.target.name; if (!n) return;
    state[n] = e.target.value;
    if (n === 'nome' && state.nome.trim().length > 1) $('#nomeErr').hidden = true;
  });
  form.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); if (step <= TOTAL) goNext(); }
  });
  next.addEventListener('click', goNext);
  back.addEventListener('click', () => { if (step > 1 && step < 6) show(step - 1); });

  function openWhatsApp() { window.open(lastUrl, '_blank', 'noopener'); }
  form.addEventListener('submit', e => {
    e.preventDefault();
    lastUrl = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(message());
    openWhatsApp();
    show(6);
  });
  $('#leadAgain').addEventListener('click', openWhatsApp);
  $('#leadRestart').addEventListener('click', () => { resetForm(); show(1); });

  function resetForm() {
    Object.assign(state, { area: null, situacao: null, local: null, pais: '', horario: null, detalhe: '', extras: [] });
    form.reset();
    $$('[aria-pressed]', form).forEach(b => b.setAttribute('aria-pressed', 'false'));
    $('#otherCountry').hidden = true; $('#nomeErr').hidden = true;
    if (state.nome) $('input[name=nome]', form).value = state.nome;
    step = 1;
  }

  function open(opts) {
    opener = document.activeElement;
    resetForm();

    if (lastCity) {
      const known = { 'Lisboa': 'Portugal', 'Porto': 'Portugal', 'Nova York': 'Estados Unidos', 'Boston': 'Estados Unidos', 'Miami': 'Estados Unidos', 'Tóquio': 'Japão', 'Hamamatsu': 'Japão' };
      const other = { 'Londres': 'Reino Unido', 'Dublin': 'Irlanda', 'Milão': 'Itália', 'Madri': 'Espanha', 'Toronto': 'Canadá', 'Sydney': 'Austrália', 'Buenos Aires': 'Argentina' };
      if (known[lastCity]) state.local = known[lastCity];
      else if (other[lastCity]) { state.local = 'outro'; state.pais = other[lastCity]; $('#otherCountry input').value = other[lastCity]; $('#otherCountry').hidden = false; }
      pressGroup($('[data-field=local]', form), state.local);
    }

    let first = 1;
    if (opts.area) {
      state.area = opts.area; pressGroup($('[data-field=area]', form), opts.area); first = 2;
      if (opts.area === 'bancario') {
        const marked = checks.filter(c => c.checked).map(c => c.value);
        const a = AREAS.bancario.opts;
        if (marked.some(v => /apreendido/.test(v))) state.situacao = a[3];
        else if (marked.some(v => /citado/.test(v))) state.situacao = a[2];
        else if (marked.some(v => /notificação/.test(v))) state.situacao = a[1];
        else if (marked.length) state.situacao = a[0];
        state.extras = marked;
        if (state.situacao) first = 3;
      }
      if (opts.sit && AREAS[opts.area].opts.includes(opts.sit)) { state.situacao = opts.sit; first = 3; }
    }
    lead.classList.remove('is-closing');
    lead.hidden = false; document.body.classList.add('lead-open');
    if (lenis) lenis.stop();
    show(first);
  }
  function close() {
    lead.classList.add('is-closing');
    setTimeout(() => {
      lead.hidden = true; lead.classList.remove('is-closing');
      document.body.classList.remove('lead-open');
      if (lenis) lenis.start();
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    }, reduce ? 0 : 330);
  }

  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open-lead]');
    if (o) { e.preventDefault(); setMenu(false); open({ area: o.dataset.area, sit: o.dataset.sit }); return; }
    if (e.target.closest('[data-close-lead]')) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false);
    if (lead.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const f = $$('button, input, textarea, [href]', lead).filter(x => x.offsetParent !== null && !x.disabled);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
