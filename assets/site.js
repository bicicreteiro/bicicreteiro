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

// Ciclocomputador: mapa de rota noturno que também é a navegação do site.
(function () {
  var TXT = window.TXT || {};
  var LISTA = [['inicio', 'Largada'], ['bicicreteiro', 'Bicicreteiro'], ['hishare', 'HiShare Pets'], ['labclear', 'LabClear'], ['playgpx', 'PlayGPX'], ['cursaki', 'Cursaki'], ['empresas', 'Empresas'], ['open-source', 'Open source'], ['curriculo', 'Currículo'], ['contato', 'Chegada']];
  var cores = { inicio: '#1d4a3a', bicicreteiro: '#0f5a40', hishare: '#4a3283', labclear: '#173f7a', playgpx: '#0d5238', cursaki: '#1d4b55', empresas: '#3d3320', 'open-source': '#3f2f14', curriculo: '#23294a', contato: '#4a3312' };
  var paradas = LISTA.map(function (p, i) { return { id: p[0], nome: (TXT.paradas && TXT.paradas[i]) || p[1], el: document.getElementById(p[0]) }; }).filter(function (p) { return p.el; });
  var painel = document.getElementById('ciclo'), botao = document.getElementById('ciclo-botao'), fundo = document.getElementById('ciclo-fundo'), fechar = document.getElementById('ciclo-fechar');
  var tela = painel.querySelector('.ciclo-tela'), cv = document.getElementById('relevo'), svg = document.getElementById('rota');
  var estrada = svg.querySelector('.estrada'), feita = svg.querySelector('.feita'), caixa = document.getElementById('pinos');
  var ciclista = document.getElementById('ciclista'), nome = document.getElementById('ciclo-parada'), pct = document.getElementById('ciclo-pct'), barra = document.getElementById('ciclo-progresso');
  var bNome = document.getElementById('botao-parada'), bPct = document.getElementById('botao-pct'), anel = botao.querySelector('.anel');
  var pontos = [], pinos = [], total = 0, larg = 0, alt = 0, atualIdx = -1;
  var BANDEIRA = ciclista.querySelector('.bandeira').outerHTML;
  var fixo = matchMedia('(min-width: 1280px) and (min-height: 640px)');

  function irPara(id) {
    var s = document.getElementById(id);
    if (s.classList.contains('cartao') && getComputedStyle(s).position === 'sticky') {
      // Cartão grudado não tem posição própria: soma a altura dos anteriores para achar onde ele encaixa.
      var pai = s.parentNode, y = pai.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(pai).paddingTop);
      for (var p = pai.firstElementChild; p !== s; p = p.nextElementSibling) y += p.offsetHeight + parseFloat(getComputedStyle(pai).rowGap);
      scrollTo({ top: y - parseFloat(getComputedStyle(s).top) + 1 });
    } else {
      s.scrollIntoView();
    }
    history.replaceState(null, '', '#' + id);
  }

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
      return [larg * (i % 2 ? .6 : .4) + Math.sin(i * 1.7) * larg * .03, alt * (.06 + t * .88)];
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
    caixa.innerHTML = ''; pinos = []; atualIdx = -1;
    paradas.forEach(function (p, i) {
      var li = document.createElement('li'), a = document.createElement('a');
      // O nome fica do lado de fora da curva, para não cobrir a rota.
      var meta = i === paradas.length - 1;
      a.className = 'pino' + (pontos[i][0] < larg * .5 ? ' dir' : '') + (meta ? ' meta' : '');
      a.href = '#' + p.id;
      a.style.left = pontos[i][0] + 'px'; a.style.top = pontos[i][1] + 'px';
      a.innerHTML = (meta ? BANDEIRA : '<i></i>') + '<span></span>'; a.querySelector('span').textContent = p.nome;
      a.addEventListener('click', function (e) { e.preventDefault(); fecha(false); irPara(p.id); });
      li.appendChild(a); caixa.appendChild(li); pinos.push({ el: a, comp: comp[i] });
    });
  }

  function progresso() {
    var meio = Math.min(innerHeight * .5, scrollY), i = 0, frac = 0;
    for (var k = 0; k < paradas.length; k++) if (paradas[k].el.getBoundingClientRect().top <= meio) i = k;
    var prox = paradas[i + 1];
    if (prox) {
      var ini = paradas[i].el.getBoundingClientRect().top, fim = prox.el.getBoundingClientRect().top;
      frac = Math.min(1, Math.max(0, (meio - ini) / Math.max(1, fim - ini)));
    }
    var doc = document.documentElement, fimPag = scrollY + innerHeight >= doc.scrollHeight - 4;
    return { i: fimPag ? paradas.length - 1 : i, frac: frac, fim: fimPag };
  }

  function atualiza() {
    var st = progresso(), i = st.i;
    var geral = (i + st.frac) / Math.max(1, paradas.length - 1);
    if (pinos.length) {
      var a = pinos[i].comp, b = (pinos[i + 1] || pinos[i]).comp, L = st.fim ? total : a + (b - a) * st.frac;
      feita.style.strokeDashoffset = total - L;
      var q = feita.getPointAtLength(L), q2 = feita.getPointAtLength(Math.min(total, L + 3)), q0 = feita.getPointAtLength(Math.max(0, L - 3));
      ciclista.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)';
      ciclista.classList.toggle('volta', q2.x - q0.x < -0.2);
      ciclista.classList.toggle('chegou', st.fim);
      pinos.forEach(function (p) { p.el.classList.toggle('passou', p.comp <= L + 1); });
      geral = L / total;
    }
    var porc = Math.round(Math.min(1, geral) * 100) + '%';
    pct.textContent = bPct.textContent = porc; barra.style.width = porc;
    painel.classList.toggle('chegou', st.fim); botao.classList.toggle('chegou', st.fim);
    anel.style.setProperty('--p', Math.round(Math.min(1, geral) * 100));
    if (i !== atualIdx) {
      atualIdx = i;
      nome.textContent = bNome.textContent = paradas[i].nome;
      pinos.forEach(function (p, k) { if (k === i) p.el.setAttribute('aria-current', 'location'); else p.el.removeAttribute('aria-current'); });
      document.documentElement.style.setProperty('--glow', cores[paradas[i].id]);
    }
  }

  function prepara() {
    larg = tela.clientWidth; alt = tela.clientHeight;
    if (!larg || !alt) return;
    relevo(); rota(); atualiza();
  }

  // Celular e telas menores: o botão abre o mapa num painel deslizante.
  function abre() {
    painel.classList.add('aberto'); fundo.hidden = false; botao.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () { prepara(); var at = caixa.querySelector('[aria-current]') || caixa.querySelector('a'); if (at) at.focus({ preventScroll: true }); });
  }
  function fecha(devolveFoco) {
    if (!painel.classList.contains('aberto')) return;
    painel.classList.remove('aberto'); fundo.hidden = true; botao.setAttribute('aria-expanded', 'false');
    if (devolveFoco) botao.focus();
  }
  botao.addEventListener('click', function () { painel.classList.contains('aberto') ? fecha(true) : abre(); });
  fechar.addEventListener('click', function () { fecha(true); });
  fundo.addEventListener('click', function () { fecha(true); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(true); });
  (fixo.addEventListener ? fixo.addEventListener.bind(fixo, 'change') : fixo.addListener.bind(fixo))(function () { fecha(false); prepara(); });

  var pedido = false;
  addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(function () { pedido = false; atualiza(); }); } }, { passive: true });
  var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(prepara, 150); });
  prepara(); atualiza();
})();

// Prévia do currículo: os botões de CV abrem as páginas aqui; o PDF fica a um clique em "Baixar PDF".
(function () {
  var leitor = document.getElementById('leitor');
  if (!leitor || typeof leitor.showModal !== 'function') return;
  var trilho = document.getElementById('leitor-paginas'), contador = document.getElementById('leitor-pagina');
  var ant = document.getElementById('leitor-ant'), prox = document.getElementById('leitor-prox');
  var paginas = trilho.querySelectorAll('figure'), total = paginas.length;
  function atual() { return Math.round(trilho.scrollLeft / Math.max(1, trilho.clientWidth)); }
  function mostra() {
    var i = atual();
    contador.textContent = (i + 1) + ' / ' + total;
    ant.disabled = i === 0; prox.disabled = i === total - 1;
  }
  function vai(i) { trilho.scrollTo({ left: Math.max(0, Math.min(total - 1, i)) * trilho.clientWidth, behavior: 'smooth' }); }
  function abre() {
    trilho.querySelectorAll('img').forEach(function (im) { im.loading = 'eager'; });
    document.documentElement.style.overflow = 'hidden';
    leitor.showModal(); trilho.scrollLeft = 0; mostra(); trilho.focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-previa]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault(); abre();
    });
  });
  leitor.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
  document.getElementById('leitor-fechar').addEventListener('click', function () { leitor.close(); });
  leitor.addEventListener('click', function (e) { if (e.target === leitor) leitor.close(); });
  ant.addEventListener('click', function () { vai(atual() - 1); });
  prox.addEventListener('click', function () { vai(atual() + 1); });
  trilho.addEventListener('scroll', function () { requestAnimationFrame(mostra); }, { passive: true });
  trilho.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); vai(atual() + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); vai(atual() - 1); }
  });
})();

var copiar = document.getElementById('copiar');
if (copiar) copiar.addEventListener('click', function () {
  var TXT = window.TXT || {}, rotulo = TXT.copiar || 'Copiar e-mail';
  var ok = function () { copiar.textContent = TXT.copiado || 'E-mail copiado'; setTimeout(function () { copiar.textContent = rotulo; }, 2500); };
  var selecionar = function () { getSelection().selectAllChildren(document.getElementById('email')); };
  if (navigator.clipboard) navigator.clipboard.writeText(document.getElementById('email').textContent).then(ok, selecionar);
  else selecionar();
});
