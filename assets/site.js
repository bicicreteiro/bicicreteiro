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

var copiar = document.getElementById('copiar');
if (copiar) copiar.addEventListener('click', function () {
  var ok = function () { copiar.textContent = 'E-mail copiado'; setTimeout(function () { copiar.textContent = 'Copiar e-mail'; }, 2500); };
  var selecionar = function () { getSelection().selectAllChildren(document.getElementById('email')); };
  if (navigator.clipboard) navigator.clipboard.writeText(document.getElementById('email').textContent).then(ok, selecionar);
  else selecionar();
});
