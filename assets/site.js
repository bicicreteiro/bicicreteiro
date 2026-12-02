// Carrossel de aparelhos da abertura.
(function () {
  var palco = document.getElementById('palco');
  if (!palco) return;
  var fones = Array.prototype.slice.call(palco.querySelectorAll('.fone'));
  var nome = document.getElementById('palco-nome');
  var atual = 0, total = fones.length, timer = null, inicioX = null, arrastou = false;
  function mostra(n) {
    atual = (n + total) % total;
    fones.forEach(function (f, i) {
      var d = (i - atual + total) % total;
      if (d > total / 2) d -= total;
      f.dataset.pos = d;
      f.tabIndex = d === 0 ? 0 : -1;
    });
    nome.textContent = fones[atual].dataset.nome;
  }
  function para() { clearInterval(timer); timer = null; }
  fones.forEach(function (f, i) {
    f.addEventListener('click', function (e) {
      if (arrastou) { e.preventDefault(); return; }
      if (i !== atual) { e.preventDefault(); para(); mostra(i); }
    });
    f.addEventListener('dragstart', function (e) { e.preventDefault(); });
  });
  document.getElementById('ant').addEventListener('click', function () { para(); mostra(atual - 1); });
  document.getElementById('prox').addEventListener('click', function () { para(); mostra(atual + 1); });
  palco.addEventListener('pointerdown', function (e) { inicioX = e.clientX; arrastou = false; });
  window.addEventListener('pointerup', function (e) {
    if (inicioX === null) return;
    var d = e.clientX - inicioX; inicioX = null;
    if (Math.abs(d) > 40) { arrastou = true; para(); mostra(atual + (d < 0 ? 1 : -1)); setTimeout(function () { arrastou = false; }, 50); }
  });
  palco.addEventListener('pointerenter', para);
  palco.addEventListener('focusin', para);
  mostra(0);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(function () { if (!document.hidden) mostra(atual + 1); }, 3600);
})();

// Bicicreteiro: a tela do aparelho acompanha o passo no meio da janela.
(function () {
  var passos = document.querySelectorAll('.passo'), telas = document.querySelectorAll('.telas-bici img');
  if (!('IntersectionObserver' in window) || !passos.length) return;
  telas.forEach(function (t) { t.loading = 'eager'; });
  function ativa(n) {
    passos.forEach(function (p, i) { p.classList.toggle('on', i === n); });
    telas.forEach(function (t, i) { t.classList.toggle('on', i === n); });
  }
  ativa(0);
  var obs = new IntersectionObserver(function (itens) {
    itens.forEach(function (i) { if (i.isIntersecting) ativa(+i.target.dataset.tela); });
  }, { rootMargin: '-49% 0px -49% 0px' });
  passos.forEach(function (p) { obs.observe(p); });
})();

// Dock: marca o trecho atual, muda a luz de fundo e leva aos cartões empilhados.
(function () {
  var cores = { inicio: '#1d4a3a', bicicreteiro: '#0f5a40', hishare: '#4a3283', labclear: '#173f7a', playgpx: '#0d5238', cursaki: '#1d4b55', empresas: '#3d3320', 'open-source': '#3f2f14', curriculo: '#23294a', contato: '#4a3312' };
  var links = {}, secs = [];
  document.querySelectorAll('.dock a').forEach(function (a) {
    var id = a.hash.slice(1), s = document.getElementById(id);
    if (!s) return;
    links[id] = a; secs.push(s);
    a.addEventListener('click', function (e) {
      if (!s.classList.contains('cartao') || getComputedStyle(s).position !== 'sticky') return;
      // Cartão grudado não tem posição própria: soma a altura dos anteriores para achar onde ele encaixa.
      e.preventDefault();
      var y = s.parentNode.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(s.parentNode).paddingTop);
      for (var p = s.parentNode.firstElementChild; p !== s; p = p.nextElementSibling) y += p.offsetHeight + parseFloat(getComputedStyle(s.parentNode).rowGap);
      scrollTo({ top: y - parseFloat(getComputedStyle(s).top) + 1 });
      history.replaceState(null, '', '#' + id);
    });
  });
  var antigo = null;
  function atualiza() {
    var meio = innerHeight * 0.5, novo = secs[0];
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= meio) novo = s; });
    if (novo === antigo) return;
    antigo = novo;
    Object.keys(links).forEach(function (k) { links[k].removeAttribute('aria-current'); });
    links[novo.id].setAttribute('aria-current', 'true');
    document.documentElement.style.setProperty('--glow', cores[novo.id]);
  }
  var pedido = false;
  addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(function () { pedido = false; atualiza(); }); } }, { passive: true });
  addEventListener('resize', atualiza);
  atualiza();
})();

// Ciclocomputador: relevo noturno gerado com semente fixa e rota que avança com a leitura.
(function () {
  var painel = document.querySelector('.ciclo');
  if (!painel) return;
  var paradas = Array.prototype.map.call(document.querySelectorAll('.dock a'), function (a) {
    return { id: a.hash.slice(1), nome: a.getAttribute('aria-label') === 'Início' ? 'Largada' : (a.getAttribute('aria-label') === 'Contato' ? 'Chegada' : a.getAttribute('aria-label')), link: a, el: document.getElementById(a.hash.slice(1)) };
  }).filter(function (p) { return p.el; });
  var tela = painel.querySelector('.ciclo-tela'), cv = document.getElementById('relevo'), svg = document.getElementById('rota');
  var estrada = svg.querySelector('.estrada'), feita = svg.querySelector('.feita'), caixa = document.getElementById('pinos');
  var ciclista = document.getElementById('ciclista'), nome = document.getElementById('ciclo-parada'), pct = document.getElementById('ciclo-pct'), barra = document.getElementById('ciclo-progresso');
  var pontos = [], pinos = [], total = 0, larg = 0, alt = 0;

  function ruido(seed) {
    var p = [], i; for (i = 0; i < 256; i++) p[i] = i;
    var s = seed; for (i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; var j = s % (i + 1), t = p[i]; p[i] = p[j]; p[j] = t; }
    function v(x, y) { return p[(p[x & 255] + (y & 255)) & 255] / 255; }
    function f(t) { return t * t * (3 - 2 * t); }
    return function (x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      var a = v(xi, yi), b = v(xi + 1, yi), c = v(xi, yi + 1), d = v(xi + 1, yi + 1);
      return a + (b - a) * f(xf) + (c - a) * f(yf) + (a - b - c + d) * f(xf) * f(yf);
    };
  }
  var n = ruido(4211);
  function altura(x, y) { return n(x / 150, y / 150) * .6 + n(x / 60 + 40, y / 60) * .3 + n(x / 26, y / 26 + 9) * .1; }

  function relevo() {
    var dpr = Math.min(2, devicePixelRatio || 1), ctx = cv.getContext('2d');
    cv.width = larg * dpr; cv.height = alt * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#121624'; ctx.fillRect(0, 0, larg, alt);
    var passo = 6, cols = Math.ceil(larg / passo) + 1, lins = Math.ceil(alt / passo) + 1, g = [], i, j;
    for (j = 0; j < lins; j++) { g[j] = []; for (i = 0; i < cols; i++) g[j][i] = altura(i * passo, j * passo); }
    var mini = document.createElement('canvas'); mini.width = cols; mini.height = lins;
    var mc = mini.getContext('2d'), px = mc.createImageData(cols, lins);
    for (j = 0; j < lins; j++) for (i = 0; i < cols; i++) {
      var h = g[j][i], o = (j * cols + i) * 4;
      if (h < .3) { px.data[o] = 24; px.data[o + 1] = 44; px.data[o + 2] = 68; px.data[o + 3] = 255; }
      else if (h > .55) { px.data[o] = 38; px.data[o + 1] = 92; px.data[o + 2] = 70; px.data[o + 3] = Math.min(110, (h - .55) * 480); }
    }
    mc.putImageData(px, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(mini, 0, 0, cols * passo, lins * passo);
    for (var k = 1; k < 16; k++) {
      var nv = k / 16; ctx.beginPath();
      ctx.strokeStyle = k % 4 === 0 ? 'rgba(255,180,84,.26)' : 'rgba(169,175,195,.13)'; ctx.lineWidth = k % 4 === 0 ? 1 : .7;
      for (j = 0; j < lins - 1; j++) for (i = 0; i < cols - 1; i++) {
        var a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], d = g[j + 1][i];
        var idx = (a > nv ? 8 : 0) | (b > nv ? 4 : 0) | (c > nv ? 2 : 0) | (d > nv ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        var x = i * passo, y = j * passo;
        var T = [x + passo * (nv - a) / (b - a), y], R = [x + passo, y + passo * (nv - b) / (c - b)], B = [x + passo * (nv - d) / (c - d), y + passo], L = [x, y + passo * (nv - a) / (d - a)];
        var seg = { 1: [L, B], 2: [B, R], 3: [L, R], 4: [T, R], 5: [T, L, B, R], 6: [T, B], 7: [T, L], 8: [T, L], 9: [T, B], 10: [T, R, L, B], 11: [T, R], 12: [L, R], 13: [B, R], 14: [L, B] }[idx];
        for (var s = 0; s < seg.length; s += 2) { ctx.moveTo(seg[s][0], seg[s][1]); ctx.lineTo(seg[s + 1][0], seg[s + 1][1]); }
      }
      ctx.stroke();
    }
  }

  function rota() {
    pontos = paradas.map(function (p, i) {
      var t = paradas.length > 1 ? i / (paradas.length - 1) : 0;
      return [larg * (i % 2 ? .7 : .3) + Math.sin(i * 1.7) * larg * .05, alt * (.06 + t * .88)];
    });
    var d = 'M' + pontos[0][0] + ' ' + pontos[0][1];
    for (var i = 0; i < pontos.length - 1; i++) {
      var p0 = pontos[i - 1] || pontos[i], p1 = pontos[i], p2 = pontos[i + 1], p3 = pontos[i + 2] || p2;
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6) + ' ' + p2[0] + ' ' + p2[1];
    }
    svg.setAttribute('viewBox', '0 0 ' + larg + ' ' + alt);
    estrada.setAttribute('d', d); feita.setAttribute('d', d);
    total = feita.getTotalLength(); feita.style.strokeDasharray = total;
    var comp = [0], alvo = 1, am = 500;
    for (var k = 1; k <= am && alvo < pontos.length; k++) {
      var L = total * k / am, q = feita.getPointAtLength(L);
      if (Math.hypot(q.x - pontos[alvo][0], q.y - pontos[alvo][1]) < 5 || k === am) { comp[alvo] = L; alvo++; }
    }
    while (comp.length < pontos.length) comp.push(total);
    caixa.innerHTML = ''; pinos = [];
    paradas.forEach(function (p, i) {
      var a = document.createElement('a');
      a.className = 'pino' + (pontos[i][0] > larg * .5 ? ' dir' : '');
      a.href = '#' + p.id; a.tabIndex = -1;
      a.style.left = pontos[i][0] + 'px'; a.style.top = pontos[i][1] + 'px';
      a.innerHTML = '<i></i><span></span>'; a.querySelector('span').textContent = p.nome;
      // Usa o mesmo caminho da dock, que já sabe chegar aos cartões empilhados.
      a.addEventListener('click', function (e) { e.preventDefault(); p.link.click(); });
      caixa.appendChild(a); pinos.push({ el: a, comp: comp[i] });
    });
  }

  function atualiza() {
    if (!pinos.length) return;
    // No topo da página a rota começa em 0%; o ponto de leitura desce até o meio da tela conforme se rola.
    var meio = Math.min(innerHeight * .5, scrollY), i = 0, frac = 0;
    for (var k = 0; k < paradas.length; k++) if (paradas[k].el.getBoundingClientRect().top <= meio) i = k;
    var prox = paradas[i + 1];
    if (prox) {
      var ini = paradas[i].el.getBoundingClientRect().top, fim = prox.el.getBoundingClientRect().top;
      frac = Math.min(1, Math.max(0, (meio - ini) / Math.max(1, fim - ini)));
    }
    var doc = document.documentElement, fimPag = scrollY + innerHeight >= doc.scrollHeight - 4;
    var a = pinos[i].comp, b = (pinos[i + 1] || pinos[i]).comp, L = fimPag ? total : a + (b - a) * frac;
    feita.style.strokeDashoffset = total - L;
    var q = feita.getPointAtLength(L);
    ciclista.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)';
    pinos.forEach(function (p, k) { p.el.classList.toggle('passou', p.comp <= L + 1); p.el.classList.toggle('aqui', k === (fimPag ? pinos.length - 1 : i)); });
    var porc = Math.round(L / total * 100);
    nome.textContent = paradas[fimPag ? paradas.length - 1 : i].nome; pct.textContent = porc + '%'; barra.style.width = porc + '%';
  }

  function prepara() {
    if (getComputedStyle(painel).display === 'none') { pinos = []; return; }
    larg = tela.clientWidth; alt = tela.clientHeight;
    relevo(); rota(); atualiza();
  }
  var pedido = false;
  addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(function () { pedido = false; atualiza(); }); } }, { passive: true });
  var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(prepara, 150); });
  prepara();
})();

var copiar = document.getElementById('copiar');
if (copiar) copiar.addEventListener('click', function () {
  var ok = function () { copiar.textContent = 'E-mail copiado'; setTimeout(function () { copiar.textContent = 'Copiar e-mail'; }, 2500); };
  var selecionar = function () { getSelection().selectAllChildren(document.getElementById('email')); };
  if (navigator.clipboard) navigator.clipboard.writeText(document.getElementById('email').textContent).then(ok, selecionar);
  else selecionar();
});
