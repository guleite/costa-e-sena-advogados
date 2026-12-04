/* =========================================================
   Globo pontilhado com rotas a partir de Brasília
   Canvas 2D, projeção ortográfica, sem dependências.
   ========================================================= */
(function () {
  const canvas = document.getElementById('globe');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const RAD = Math.PI / 180;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Contornos simplificados dos continentes [lon, lat] */
  const LAND = [
    // América do Sul
    [[-80,10],[-75,11],[-62,10.5],[-52,5],[-50,0],[-44,-2.5],[-35,-5],[-35,-9],[-39,-15],[-41,-22],[-48,-26],[-53,-34],[-58,-38],[-62,-41],[-65,-45],[-68,-50],[-69,-55],[-74,-52],[-74,-45],[-73,-37],[-71,-30],[-70,-18],[-76,-14],[-81,-6],[-80,-1],[-78,3],[-77,8]],
    // América do Norte e Central
    [[-168,66],[-162,70],[-150,71],[-140,70],[-128,70],[-115,68],[-95,72],[-82,73],[-75,68],[-62,60],[-56,52],[-66,45],[-70,42],[-74,40],[-76,35],[-81,31],[-80,25],[-82,28],[-84,30],[-90,29],[-97,27],[-97,22],[-92,18],[-87,21],[-88,16],[-83,15],[-83,10],[-79,9],[-80,8],[-86,12],[-92,14],[-100,17],[-106,23],[-110,23],[-112,29],[-115,30],[-117,33],[-121,35],[-124,40],[-124,46],[-123,49],[-130,55],[-136,58],[-145,60],[-152,59],[-158,57],[-165,61]],
    // Groenlândia
    [[-52,60],[-44,60],[-38,65],[-22,70],[-20,76],[-18,81],[-35,83],[-60,82],[-70,77],[-58,75],[-53,70],[-52,65]],
    // Cuba
    [[-85,22],[-81,23.2],[-75,20.2],[-78,19.8]],
    // Eurásia
    [[-9,37],[-9,43],[-2,43.5],[-1,46],[-4,48],[2,51],[5,53],[8,55],[10,57],[8,58],[5,62],[12,66],[18,70],[25,71],[32,70],[40,67],[44,68],[55,69],[60,70],[70,73],[80,73],[90,76],[105,78],[115,74],[130,72],[140,72],[150,71],[160,70],[170,69],[180,68],[180,65],[172,62],[163,60],[160,54],[156,51],[155,58],[143,59],[137,54],[141,48],[135,43],[130,42],[129,35],[126,35],[126,38],[122,40],[122,37],[119,35],[122,31],[121,28],[117,24],[110,21],[108,18],[109,12],[105,9],[104,11],[100,14],[100,8],[103,1],[100,3],[98,8],[98,16],[94,17],[92,22],[89,22],[86,20],[80,16],[80,10],[77,8],[73,17],[72,21],[67,24],[62,25],[57,26],[56,24],[59,22],[55,17],[52,16],[45,13],[43,13],[39,21],[35,28],[34,31],[35,36],[30,36.5],[27,37],[26,40],[23,40],[24,37],[21,38],[19,42],[14,45],[12,44],[16,41],[16,38],[12,38],[11,42],[8,44],[3,43],[3,42],[0,39],[-2,37],[-5,36]],
    // Reino Unido e Irlanda
    [[-5,50],[1,51],[2,53],[-1,55],[-2,57],[-5,58.5],[-6,56],[-5,54],[-3,54],[-5,52]],
    [[-10,51.5],[-6,52],[-6,54],[-8,55],[-10,54]],
    // Islândia
    [[-24,64],[-13,64],[-14,66],[-22,66.5]],
    // África
    [[-17,21],[-17,15],[-15,11],[-12,8],[-8,4.5],[-3,5],[3,6],[8,4.5],[9,4],[10,2],[9,-1],[12,-5],[13,-9],[12,-14],[12,-18],[15,-27],[18,-33],[20,-35],[25,-34],[30,-31],[33,-26],[35,-22],[35,-18],[40,-15],[40,-10],[39,-5],[41,-1],[44,2],[49,6],[51,11],[44,11],[43,13],[39,16],[37,21],[35,24],[33,28],[32,31],[25,32],[20,31],[15,32],[10,34],[11,37],[3,37],[-2,35],[-6,36],[-10,30],[-13,27]],
    // Madagascar
    [[44,-25],[47,-25],[50,-15],[49,-12],[44,-16]],
    // Japão
    [[130,31],[131,34],[135,34],[140,35],[141,38],[142,41],[141,45],[143,44],[145,43],[141,41],[140,37],[139,34],[133,33]],
    // Filipinas, Indonésia, Nova Guiné
    [[120,18],[122,18],[126,7],[122,7]],
    [[95,5],[98,4],[104,-2],[106,-6],[114,-8],[120,-9],[118,-3],[119,1],[117,7],[110,1],[103,1]],
    [[131,-1],[141,-3],[150,-6],[147,-8],[141,-9],[137,-5]],
    // Austrália e Nova Zelândia
    [[114,-22],[114,-34],[118,-35],[123,-34],[130,-32],[135,-35],[138,-35],[140,-38],[147,-39],[150,-37],[153,-32],[153,-25],[146,-19],[142,-11],[141,-17],[136,-12],[131,-11],[126,-14],[122,-18]],
    [[172,-34],[178,-38],[174,-41],[170,-46],[167,-46],[172,-41]]
  ];

  const HOME = { id: 'bsb', name: 'Brasília', lat: -15.79, lon: -47.88, tz: 'America/Sao_Paulo' };
  const CITIES = [
    { id: 'lis', name: 'Lisboa',      lat: 38.72, lon: -9.14,   tz: 'Europe/Lisbon' },
    { id: 'opo', name: 'Porto',       lat: 41.15, lon: -8.61,   tz: 'Europe/Lisbon' },
    { id: 'mad', name: 'Madri',       lat: 40.42, lon: -3.70,   tz: 'Europe/Madrid' },
    { id: 'lon', name: 'Londres',     lat: 51.51, lon: -0.13,   tz: 'Europe/London' },
    { id: 'dub', name: 'Dublin',      lat: 53.35, lon: -6.26,   tz: 'Europe/Dublin' },
    { id: 'mil', name: 'Milão',       lat: 45.46, lon: 9.19,    tz: 'Europe/Rome' },
    { id: 'nyc', name: 'Nova York',   lat: 40.71, lon: -74.00,  tz: 'America/New_York' },
    { id: 'bos', name: 'Boston',      lat: 42.36, lon: -71.06,  tz: 'America/New_York' },
    { id: 'mia', name: 'Miami',       lat: 25.76, lon: -80.19,  tz: 'America/New_York' },
    { id: 'tor', name: 'Toronto',     lat: 43.65, lon: -79.38,  tz: 'America/Toronto' },
    { id: 'tyo', name: 'Tóquio',      lat: 35.68, lon: 139.69,  tz: 'Asia/Tokyo' },
    { id: 'ham', name: 'Hamamatsu',   lat: 34.71, lon: 137.73,  tz: 'Asia/Tokyo' },
    { id: 'syd', name: 'Sydney',      lat: -33.87, lon: 151.21, tz: 'Australia/Sydney' },
    { id: 'bue', name: 'Buenos Aires',lat: -34.60, lon: -58.38, tz: 'America/Argentina/Buenos_Aires' }
  ];

  /* ---------- pontos de terra ---------- */
  function inPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  const DOTS = [];
  const STEP = 2.3;
  for (let lat = -84; lat <= 83; lat += STEP) {
    const c = Math.cos(lat * RAD);
    const s = STEP / Math.max(c, 0.12);
    const off = (Math.round(lat / STEP) % 2) * s * 0.5;
    for (let lon = -180 + off; lon < 180; lon += s) {
      if (lat < -71 || LAND.some(p => inPoly(lon, lat, p))) {
        DOTS.push([lat * RAD, lon * RAD, Math.sin(lat * RAD), Math.cos(lat * RAD)]);
      }
    }
  }

  /* ---------- estado ---------- */
  let W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1;
  let lam0 = -32 * RAD, phi0 = 12 * RAD;
  let tLam = null, tPhi = null;
  let selected = null;
  let lastInteract = -1e9;
  let running = true;
  let start = performance.now(), prev = start;

  function resize() {
    const box = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = box.width; H = box.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const panel = canvas.parentElement.querySelector('.globe__panel');
    const ph = panel ? panel.offsetHeight : 0;
    const avail = H - ph;
    R = Math.max(80, Math.min(W * 0.46, avail / 2 - 12));
    cx = W / 2; cy = avail / 2 + 4;
  }

  function project(lat, lon, r) {
    const dl = lon - lam0, cl = Math.cos(lat), sl = Math.sin(lat);
    const cd = Math.cos(dl);
    const x = cl * Math.sin(dl);
    const y = Math.cos(phi0) * sl - Math.sin(phi0) * cl * cd;
    const z = Math.sin(phi0) * sl + Math.cos(phi0) * cl * cd;
    r = r || 1;
    return { sx: cx + x * R * r, sy: cy - y * R * r, z, vis: z > 0 || (x * x + y * y) * r * r > 1 };
  }

  function toVec(lat, lon) {
    const c = Math.cos(lat * RAD);
    return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  }
  function arcPoints(a, b, n) {
    const A = toVec(a.lat, a.lon), B = toVec(b.lat, b.lon);
    const dot = Math.min(1, Math.max(-1, A[0]*B[0] + A[1]*B[1] + A[2]*B[2]));
    const om = Math.acos(dot), so = Math.sin(om);
    const lift = 0.08 + 0.32 * (om / Math.PI);
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const k1 = Math.sin((1 - t) * om) / so, k2 = Math.sin(t * om) / so;
      const v = [A[0]*k1 + B[0]*k2, A[1]*k1 + B[1]*k2, A[2]*k1 + B[2]*k2];
      pts.push({ lat: Math.asin(v[2]), lon: Math.atan2(v[1], v[0]), h: 1 + lift * Math.sin(Math.PI * t) });
    }
    return pts;
  }
  CITIES.forEach((c, i) => { c.arc = arcPoints(HOME, c, 64); c.offset = i * 0.37; });

  /* ---------- desenho ---------- */
  function drawSphere() {
    const g = ctx.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
    g.addColorStop(0, '#24385C');
    g.addColorStop(.7, '#132139');
    g.addColorStop(1, '#0E1828');
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();

    const halo = ctx.createRadialGradient(cx, cy, R * .98, cx, cy, R * 1.18);
    halo.addColorStop(0, 'rgba(220,194,147,.16)');
    halo.addColorStop(1, 'rgba(220,194,147,0)');
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2); ctx.fillStyle = halo; ctx.fill();

    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(220,194,147,.32)'; ctx.lineWidth = 1; ctx.stroke();
  }

  function drawGraticule() {
    ctx.strokeStyle = 'rgba(142,153,171,.10)'; ctx.lineWidth = 1;
    for (let lo = -180; lo < 180; lo += 30) {
      ctx.beginPath(); let pen = false;
      for (let la = -84; la <= 84; la += 4) {
        const p = project(la * RAD, lo * RAD);
        if (p.z > 0) { pen ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); pen = true; } else pen = false;
      }
      ctx.stroke();
    }
    for (let la = -60; la <= 60; la += 30) {
      ctx.beginPath(); let pen = false;
      for (let lo = -180; lo <= 180; lo += 4) {
        const p = project(la * RAD, lo * RAD);
        if (p.z > 0) { pen ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); pen = true; } else pen = false;
      }
      ctx.stroke();
    }
  }

  function drawDots() {
    const sp = Math.sin(phi0), cp = Math.cos(phi0);
    const base = Math.max(1.6, R / 165);
    for (let i = 0; i < DOTS.length; i++) {
      const d = DOTS[i];
      const dl = d[1] - lam0, cd = Math.cos(dl);
      const z = sp * d[2] + cp * d[3] * cd;
      if (z <= 0.02) continue;
      const x = d[3] * Math.sin(dl);
      const y = cp * d[2] - sp * d[3] * cd;
      const a = 0.22 + 0.78 * z;
      const s = base * (0.55 + 0.55 * z);
      ctx.fillStyle = 'rgba(236,214,168,' + a.toFixed(3) + ')';
      ctx.fillRect(cx + x * R - s / 2, cy - y * R - s / 2, s, s);
    }
  }

  function strokeArc(pts, from, to, style, width) {
    ctx.beginPath(); let pen = false;
    const a = Math.floor(from * (pts.length - 1)), b = Math.ceil(to * (pts.length - 1));
    for (let i = a; i <= b; i++) {
      const p = project(pts[i].lat, pts[i].lon, pts[i].h);
      if (p.vis) { pen ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); pen = true; } else pen = false;
    }
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
  }

  function marker(c, t, big) {
    const p = project(c.lat * RAD, c.lon * RAD);
    if (p.z <= 0) return null;
    const r = big ? 4 : 2.4;
    if (big) {
      const k = reduce ? 0.5 : (t * 0.6) % 1;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r + k * 14, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(220,194,147,' + (0.6 * (1 - k)).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
    ctx.fillStyle = big ? '#E9D3A4' : 'rgba(245,240,231,.85)'; ctx.fill();
    return p;
  }

  function label(p, text, strong) {
    if (!p) return;
    const fs = window.innerWidth <= 640 ? 18 : 12;
    ctx.font = (strong ? '600 ' : '500 ') + fs + 'px "Hanken Grotesk", system-ui, sans-serif';
    const w = ctx.measureText(text).width;
    const x = p.sx + 10, y = p.sy - 10;
    const h = fs + 8;
    ctx.fillStyle = 'rgba(14,24,40,.82)';
    roundRect(x - 7, y - h + 6, w + 14, h, h / 2); ctx.fill();
    ctx.fillStyle = strong ? '#E9D3A4' : '#F5F0E7';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - h / 2 + 6);
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function shortest(a, b) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    const t = (now - start) / 1000;

    if (tLam !== null) {
      const dL = shortest(lam0, tLam), dP = tPhi - phi0;
      lam0 += dL * Math.min(1, dt * 3.2); phi0 += dP * Math.min(1, dt * 3.2);
      if (Math.abs(dL) < 0.0005 && Math.abs(dP) < 0.0005) tLam = null;
    } else if (!reduce && !dragging && now - lastInteract > 9000) {
      lam0 += dt * 4.5 * RAD;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawSphere();
    drawGraticule();
    drawDots();

    // rotas
    const trailDur = 2.6;
    CITIES.forEach(c => {
      const isSel = selected && selected.id === c.id;
      strokeArc(c.arc, 0, 1, isSel ? 'rgba(233,211,164,.95)' : 'rgba(220,194,147,.22)', isSel ? 1.8 : 1);
      if (!reduce) {
        const k = ((t / trailDur) + c.offset) % 1.6;
        if (k <= 1) {
          const head = k, tail = Math.max(0, k - 0.22);
          strokeArc(c.arc, tail, head, 'rgba(244,230,196,' + (isSel ? .95 : .7) + ')', isSel ? 2.4 : 1.6);
        }
      }
    });

    CITIES.forEach(c => marker(c, t, false));
    const ph = marker(HOME, t, true);
    label(ph, 'Brasília', true);
    if (selected) {
      const pc = project(selected.lat * RAD, selected.lon * RAD);
      if (pc.z > 0) {
        ctx.beginPath(); ctx.arc(pc.sx, pc.sy, 4, 0, Math.PI * 2); ctx.fillStyle = '#F5F0E7'; ctx.fill();
        label(pc, selected.name, false);
      }
    }

    requestAnimationFrame(frame);
  }

  /* ---------- arrastar ---------- */
  let dragging = false, dx0 = 0, dy0 = 0, lam00 = 0, phi00 = 0;
  canvas.addEventListener('pointerdown', e => {
    dragging = true; dx0 = e.clientX; dy0 = e.clientY; lam00 = lam0; phi00 = phi0; tLam = null;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const k = 1 / R;
    lam0 = lam00 - (e.clientX - dx0) * k;
    phi0 = Math.max(-50 * RAD, Math.min(60 * RAD, phi00 + (e.clientY - dy0) * k));
  });
  const end = () => { dragging = false; lastInteract = performance.now(); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  /* ---------- API ---------- */
  function select(id) {
    selected = CITIES.find(c => c.id === id) || null;
    lastInteract = performance.now();
    if (!selected) return;
    const m = selected.arc[32];
    tLam = m.lon;
    tPhi = Math.max(-25 * RAD, Math.min(35 * RAD, m.lat));
  }

  window.CSGlobe = { cities: CITIES, home: HOME, select };

  /* ---------- ciclo de vida ---------- */
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      const was = running; running = en.isIntersecting;
      if (running && !was) { prev = performance.now(); requestAnimationFrame(frame); }
    }).observe(canvas);
  }
  requestAnimationFrame(frame);
})();
