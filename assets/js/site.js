/**
 * Casa Pet Zen · V3 — JavaScript do site (módulo ES, sem dependências).
 *
 * O site funciona sem JavaScript: aqui só entram melhorias. Cada função cuida de um
 * componente e não faz nada se ele não estiver na página.
 */

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
const dados = JSON.parse($('#dados-site')?.textContent || '{}');
const reduzirMovimento = matchMedia('(prefers-reduced-motion: reduce)');
const reais = (v) => { const c = Number(v) % 1 ? 2 : 0; return 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }); };
const linkZap = (texto) => `https://wa.me/${dados.whatsapp}?text=${encodeURIComponent(texto)}`;

/* ---------------------------------------------------------------------------
   Cabeçalho: fundo de vidro ao rolar; some ao descer e volta ao subir.
   --------------------------------------------------------------------------- */
function cabecalho() {
  const el = $('[data-cabecalho]');
  if (!el) return;
  let ultimoY = scrollY;
  let agendado = false;
  const atualizar = () => {
    const y = scrollY;
    el.toggleAttribute('data-rolou', y > 8);
    const descendo = y > ultimoY + 2 && y > 480;
    const subindo = y < ultimoY - 2;
    if (descendo && !el.contains(document.activeElement)) el.setAttribute('data-escondido', '');
    if (subindo || y < 480) el.removeAttribute('data-escondido');
    ultimoY = y;
    agendado = false;
  };
  addEventListener('scroll', () => {
    if (!agendado) { agendado = true; requestAnimationFrame(atualizar); }
  }, { passive: true });
  el.addEventListener('focusin', () => el.removeAttribute('data-escondido'));
  atualizar();
}

/* ---------------------------------------------------------------------------
   Menu do celular (<dialog>): Esc fecha, foco preso dentro, clique fora fecha.
   --------------------------------------------------------------------------- */
function menu() {
  const dialogo = $('#menu-movel');
  if (!dialogo) return;
  const abrir = $$('[data-abrir-menu]');
  abrir.forEach((b) => {
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => { dialogo.showModal(); b.setAttribute('aria-expanded', 'true'); });
  });
  $$('[data-fechar-menu]', dialogo).forEach((b) => b.addEventListener('click', () => dialogo.close()));
  $$('a[href*="#"]', dialogo).forEach((a) => a.addEventListener('click', () => dialogo.close()));
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener('close', () => abrir.forEach((b) => b.setAttribute('aria-expanded', 'false')));
  matchMedia('(min-width: 1061px)').addEventListener('change', (e) => { if (e.matches && dialogo.open) dialogo.close(); });
}

/* ---------------------------------------------------------------------------
   Fotos que passam dentro de uma forma (arco do herói da Home e das páginas; troca suave a cada 5 s).
   Para quando a aba não está visível, quando o herói sai da tela e com o mouse em cima.
   Com "reduzir movimento" ligado no sistema, não troca sozinho (só pelos pontinhos).
   Clicar num pontinho mostra a foto e para a troca automática.
   --------------------------------------------------------------------------- */
function slides() {
  $$('[data-slides]').forEach(umCarrossel);
}

function umCarrossel(raiz) {
  const caixaPontos = raiz.parentElement.querySelector('[data-slides-pontos]');
  const pontos = caixaPontos ? $$('button', caixaPontos) : [];
  const fotos = $$('.slide', raiz);
  if (fotos.length < 2) return;
  if (caixaPontos) caixaPontos.hidden = false;
  const controles = raiz.parentElement.querySelector('[data-slides-controles]');
  if (controles) controles.hidden = false;
  const intervalo = Number(raiz.dataset.intervalo) || 5000;
  let atual = 0;
  let parado = false;
  let visivel = true;
  let timer = null;

  const mostrar = (i) => {
    atual = (i + fotos.length) % fotos.length;
    fotos.forEach((f, j) => {
      f.classList.toggle('ativo', j === atual);
      f.toggleAttribute('aria-hidden', j !== atual);
    });
    pontos.forEach((p, j) => (j === atual ? p.setAttribute('aria-current', 'true') : p.removeAttribute('aria-current')));
  };
  const agendar = () => {
    clearTimeout(timer);
    if (parado || !visivel || document.hidden || reduzirMovimento.matches) return;
    timer = setTimeout(() => {
      const proxima = fotos[(atual + 1) % fotos.length].querySelector('img');
      // Só troca quando a próxima foto já carregou (nada de arco vazio no 4G)
      const trocar = () => { mostrar(atual + 1); agendar(); };
      if (proxima.complete) trocar();
      else proxima.addEventListener('load', trocar, { once: true });
    }, intervalo);
  };
  // Escolha da pessoa (pontinho, seta ou dedo): mostra o slide e para a troca automática
  const escolher = (i) => { parado = true; clearTimeout(timer); mostrar(i); };

  mostrar(0);
  // A miniatura borrada (fundo da 1ª foto) só serve enquanto ela carrega; depois sai, senão aparece na troca
  const primeira = fotos[0].querySelector('img');
  const semBorrao = () => { fotos[0].style.backgroundImage = 'none'; };
  if (primeira.complete) semBorrao(); else primeira.addEventListener('load', semBorrao, { once: true });
  pontos.forEach((p, j) => p.addEventListener('click', () => escolher(j)));
  raiz.parentElement.querySelector('[data-slides-ant]')?.addEventListener('click', () => escolher(atual - 1));
  raiz.parentElement.querySelector('[data-slides-prox]')?.addEventListener('click', () => escolher(atual + 1));
  // Deslizar o dedo para o lado troca o slide (na vertical a página rola normalmente: CSS touch-action)
  let toque = null;
  raiz.addEventListener('pointerdown', (e) => { toque = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }; }, { passive: true });
  raiz.addEventListener('pointercancel', () => { toque = null; });
  raiz.addEventListener('pointerup', (e) => {
    if (!toque) return;
    const dx = e.clientX - toque.x;
    const dy = e.clientY - toque.y;
    toque = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) escolher(atual + (dx < 0 ? 1 : -1));
  }, { passive: true });
  raiz.addEventListener('pointerenter', () => clearTimeout(timer));
  raiz.addEventListener('pointerleave', agendar);
  document.addEventListener('visibilitychange', agendar);
  new IntersectionObserver((e) => { visivel = e[0].isIntersecting; agendar(); }).observe(raiz);
  // As próximas fotos só começam a carregar depois que a página terminou (não disputam com a primeira)
  const liberar = () => fotos.slice(1).forEach((f) => { const img = f.querySelector('img'); img.loading = 'eager'; });
  if (document.readyState === 'complete') liberar(); else addEventListener('load', liberar, { once: true });
}

/* ---------------------------------------------------------------------------
   Número que "conta" até o valor novo (simulador).
   --------------------------------------------------------------------------- */
function animarValor(el, valor) {
  const anterior = Number(el.dataset.valor || valor);
  el.dataset.valor = valor;
  if (reduzirMovimento.matches || anterior === valor) { el.textContent = reais(valor); return; }
  const inicio = performance.now();
  const duracao = 450;
  const passo = (t) => {
    const p = Math.min(1, (t - inicio) / duracao);
    const suave = 1 - Math.pow(1 - p, 3);
    el.textContent = reais(Math.round(anterior + (valor - anterior) * suave));
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

/* ---------------------------------------------------------------------------
   Simulador de valores (abas acessíveis + cálculo + mensagem pronta do WhatsApp).
   --------------------------------------------------------------------------- */
function simulador() {
  const raiz = $('[data-simulador]');
  if (!raiz || !dados.precos) return;
  const abas = $('[data-abas]', raiz);
  const botoes = $$('[role="tab"]', abas);
  const paineis = $$('[data-painel]', raiz);
  abas.hidden = false;

  const mostrar = (nome, focar = false) => {
    botoes.forEach((b) => {
      const sel = b.id === `aba-${nome}`;
      b.setAttribute('aria-selected', String(sel));
      b.tabIndex = sel ? 0 : -1;
      if (sel && focar) b.focus();
    });
    paineis.forEach((p) => { p.hidden = p.dataset.painel !== nome; });
  };
  botoes.forEach((b) => b.addEventListener('click', () => mostrar(b.id.replace('aba-', ''))));
  abas.addEventListener('keydown', (e) => {
    const i = botoes.indexOf(document.activeElement);
    const mapa = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: botoes.length - 1 };
    if (!(e.key in mapa)) return;
    e.preventDefault();
    const n = (mapa[e.key] + botoes.length) % botoes.length;
    mostrar(botoes[n].id.replace('aba-', ''), true);
  });
  $$('[data-aba]').forEach((a) => a.addEventListener('click', () => mostrar(a.dataset.aba)));
  mostrar(raiz.dataset.abaInicial || 'creche');

  const escrever = (painel, chave, texto) => { const el = $(`[data-r="${chave}"]`, painel); if (el) el.textContent = texto; };

  // Creche
  const pc = $('[data-painel="creche"]', raiz);
  const creche = dados.precos.creche;
  const atualizarCreche = () => {
    const d = Number($('input[name="dias"]:checked', pc).value);
    const p = creche[d];
    escrever(pc, 'rotulo', `Plano de ${d}x por semana`);
    animarValor($('[data-r="valor"]', pc), p.mensal);
    escrever(pc, 'detalhe', `${reais(p.diaria)} por diária · ${d * 4} diárias no mês`);
    escrever(pc, 'economia', d > 1 ? `Diária ${reais(creche[1].diaria - p.diaria)} mais barata que no plano de 1x` : '');
    $('[data-r="link"]', pc).href = linkZap(`Olá, Casa Pet Zen! Tenho interesse no plano de ${d}x por semana na creche (${reais(p.mensal)} por mês, pela simulação do site).`);
  };
  pc.addEventListener('change', atualizarCreche);
  $('[data-r="valor"]', pc).dataset.valor = creche[Number($('input[name="dias"]:checked', pc).value)].mensal;

  // Hotel: cobrado por diária, mesmo valor para todos os portes (sem valor na config = "pelo WhatsApp")
  const ph = $('[data-painel="hotel"]', raiz);
  const noite = dados.precos.hotel.noite;
  let noites = 3;
  const saidaNoites = $('[data-noites-valor]', ph);
  const nNoites = (n) => `${n} ${n === 1 ? 'diária' : 'diárias'}`;
  const atualizarHotel = () => {
    saidaNoites.textContent = nNoites(noites);
    if (noite) {
      animarValor($('[data-r="valor"]', ph), noite * noites);
      escrever(ph, 'detalhe', `${nNoites(noites)} de ${reais(noite)}`);
    } else {
      escrever(ph, 'detalhe', `${nNoites(noites)} · o valor a equipe passa pelo WhatsApp`);
    }
    $('[data-r="link"]', ph).href = linkZap(`Olá, Casa Pet Zen! Quero consultar a disponibilidade e o valor do hotel: ${nNoites(noites)}.`);
  };
  $$('[data-noites]', ph).forEach((b) => b.addEventListener('click', () => {
    noites = Math.min(30, Math.max(1, noites + Number(b.dataset.noites)));
    atualizarHotel();
  }));
  ph.addEventListener('change', atualizarHotel);
  if (noite) $('[data-r="valor"]', ph).dataset.valor = noite * noites;
}

/* ---------------------------------------------------------------------------
   Carrossel: rolagem nativa + setas + arrastar com o mouse (no toque é nativo).
   Começa com um cartão do meio no centro (sobra cartão dos dois lados). O cartão do
   centro ganha a classe "centro". No celular, os cartões giram em 3D conforme a
   distância do centro (como o carrossel do site atual): o JS só calcula a distância
   (--d) e o CSS desenha. Com "reduzir movimento" ligado, sem 3D.
   --------------------------------------------------------------------------- */
function carrossel() {
  const celular = matchMedia('(max-width: 760px)');
  $$('[data-carrossel]').forEach((raiz) => {
    const trilho = $('.carrossel-trilho', raiz);
    const itens = $$(':scope > li', trilho);
    const ant = $('[data-carrossel-ant]', raiz);
    const prox = $('[data-carrossel-prox]', raiz);
    const caixaPontos = $('[data-carrossel-pontos]', raiz);
    const pontos = caixaPontos ? $$('button', caixaPontos) : [];
    if (!itens.length) return;

    // Distância de cada cartão até o centro, em cartões. Usa a posição sem o 3D (offsetLeft),
    // que não muda quando os cartões giram.
    const distancias = () => {
      const centro = trilho.scrollLeft + trilho.clientWidth / 2;
      return itens.map((li) => (li.offsetLeft + li.offsetWidth / 2 - centro) / li.offsetWidth);
    };
    const maisPerto = (d) => d.reduce((m, x, i) => (Math.abs(x) < Math.abs(d[m]) ? i : m), 0);
    const centralizar = (i, comportamento = 'auto') => {
      const li = itens[Math.max(0, Math.min(itens.length - 1, i))];
      trilho.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 - trilho.clientWidth / 2, behavior: comportamento });
    };
    const suave = () => (reduzirMovimento.matches ? 'auto' : 'smooth');
    ant?.addEventListener('click', () => centralizar(maisPerto(distancias()) - 1, suave()));
    prox?.addEventListener('click', () => centralizar(maisPerto(distancias()) + 1, suave()));
    pontos.forEach((p, i) => p.addEventListener('click', () => centralizar(i, suave())));

    // 3D igual ao do site atual (giro de 28° e 140 px de profundidade por cartão de distância).
    // Quem pede menos movimento no sistema vê a fileira reta.
    let agendado = false;
    const atualizar = () => {
      agendado = false;
      const tres = !reduzirMovimento.matches;
      trilho.toggleAttribute('data-3d', tres);
      const d = distancias();
      const atual = maisPerto(d);
      if (ant) ant.disabled = atual === 0;
      if (prox) prox.disabled = atual === itens.length - 1;
      itens.forEach((li, i) => {
        const di = Math.max(-4, Math.min(4, d[i]));
        li.classList.toggle('centro', i === atual);
        if (tres) {
          li.style.setProperty('--d', di.toFixed(3));
          li.style.setProperty('--ad', Math.abs(di).toFixed(3));
          li.style.zIndex = String(100 - Math.round(Math.abs(d[i]) * 10));
        } else {
          li.style.removeProperty('--d');
          li.style.removeProperty('--ad');
          li.style.zIndex = '';
        }
      });
      pontos.forEach((p, j) => (j === atual ? p.setAttribute('aria-current', 'true') : p.removeAttribute('aria-current')));
    };
    const agendar = () => { if (!agendado) { agendado = true; requestAnimationFrame(atualizar); } };
    trilho.addEventListener('scroll', agendar, { passive: true });
    addEventListener('resize', agendar);

    // Primeira vista. No computador, as postagens mais novas primeiro: centraliza o cartão mais à direita
    // possível sem cortar o 1º na esquerda (a fileira enche a tela). No celular, começa no meio.
    const cartaoInicial = () => {
      if (celular.matches) return 0; // no celular começa pela postagem mais recente (1º card)
      const esquerda = trilho.getBoundingClientRect().left;
      let escolhido = 0;
      for (let i = 0; i < itens.length; i++) {
        centralizar(i);
        atualizar();
        if (itens[0].getBoundingClientRect().left < esquerda) break;
        escolhido = i;
      }
      return escolhido;
    };

    // Só mede quando o carrossel está chegando na tela: medir no carregamento força o navegador
    // a calcular o layout da página inteira antes da hora (trava o celular por ~0,5 s).
    const observador = new IntersectionObserver((entradas) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      observador.disconnect();
      centralizar(cartaoInicial());
      atualizar();
    }, { rootMargin: '400px 0px' });
    observador.observe(trilho);

    // Arrastar com o mouse: só "captura" depois de 6 px, para o clique normal continuar funcionando.
    let x0 = null, s0 = 0, arrastou = false;
    trilho.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      x0 = e.clientX; s0 = trilho.scrollLeft; arrastou = false;
    });
    trilho.addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      if (!arrastou && Math.abs(dx) > 6) {
        arrastou = true;
        trilho.dataset.arrastando = '';
        trilho.setPointerCapture(e.pointerId);
      }
      if (arrastou) trilho.scrollLeft = s0 - dx;
    });
    const soltar = () => {
      if (x0 === null) return;
      x0 = null;
      delete trilho.dataset.arrastando;
    };
    trilho.addEventListener('pointerup', soltar);
    trilho.addEventListener('pointercancel', soltar);
    trilho.addEventListener('click', (e) => {
      if (arrastou) { e.preventDefault(); e.stopPropagation(); arrastou = false; }
    }, true);
  });
}

/* ---------------------------------------------------------------------------
   Visualizador de fotos da Galeria (<dialog>): setas, teclado, deslizar o dedo.
   Navega só pelas fotos visíveis no filtro escolhido.
   --------------------------------------------------------------------------- */
function visualizador() {
  const grade = $('[data-galeria]');
  const dlg = $('#visualizador');
  if (!grade || !dlg) return;
  const img = $('[data-foto]', dlg);
  const legenda = $('[data-legenda]', dlg);
  const contador = $('[data-contador]', dlg);
  let lista = [];
  let atual = 0;

  const visiveis = () => $$('.mosaico-item', grade).filter((li) => li.offsetParent !== null).map((li) => $('a', li));
  const mostrar = (i) => {
    atual = (i + lista.length) % lista.length;
    const a = lista[atual];
    img.style.opacity = '0';
    const nova = new Image();
    nova.src = a.href;
    nova.decode().catch(() => {}).finally(() => {
      img.src = a.href;
      img.alt = a.dataset.alt || '';
      img.style.opacity = '1';
    });
    legenda.textContent = a.dataset.alt || '';
    contador.textContent = `${atual + 1} de ${lista.length}`;
    [atual + 1, atual - 1].forEach((j) => { const v = lista[(j + lista.length) % lista.length]; if (v) new Image().src = v.href; });
  };

  grade.addEventListener('click', (e) => {
    const a = e.target.closest('.mosaico-item a');
    if (!a) return;
    e.preventDefault();
    lista = visiveis();
    mostrar(lista.indexOf(a));
    dlg.showModal();
  });
  $('[data-ant]', dlg).addEventListener('click', () => mostrar(atual - 1));
  $('[data-prox]', dlg).addEventListener('click', () => mostrar(atual + 1));
  $('[data-fechar]', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') mostrar(atual + 1);
    if (e.key === 'ArrowLeft') mostrar(atual - 1);
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.matches('.visualizador-palco')) dlg.close(); });
  let xToque = null;
  dlg.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') xToque = e.clientX; });
  dlg.addEventListener('pointerup', (e) => {
    if (xToque === null) return;
    const dx = e.clientX - xToque;
    xToque = null;
    if (Math.abs(dx) > 50) mostrar(atual + (dx < 0 ? 1 : -1));
  });
}

/* ---------------------------------------------------------------------------
   Barra de ações do celular: some enquanto o teclado está aberto num campo.
   --------------------------------------------------------------------------- */
function barraAcoes() {
  const barra = $('[data-barra-acoes]');
  if (!barra) return;
  const campo = (el) => el && el.matches('input, textarea, select');
  document.addEventListener('focusin', (e) => { if (campo(e.target)) barra.setAttribute('data-oculta', ''); });
  document.addEventListener('focusout', (e) => { if (campo(e.target)) barra.removeAttribute('data-oculta'); });
}

/* ---------------------------------------------------------------------------
   Modo revisão: destaca o que a Casa Pet Zen ainda precisa confirmar.
   --------------------------------------------------------------------------- */
function revisao() {
  const botao = $('[data-revisao]');
  if (!botao) return;
  const alvos = $$('[data-validar]');
  $('[data-revisao-contador]', botao).textContent = alvos.length;
  const aplicar = (ligado) => {
    document.documentElement.classList.toggle('modo-revisao', ligado);
    botao.setAttribute('aria-pressed', String(ligado));
    alvos.forEach((el) => { if (ligado) el.title = 'A validar: ' + el.dataset.validar; else el.removeAttribute('title'); });
    try { localStorage.setItem('v3-revisao', ligado ? '1' : '0'); } catch { /* navegação privada */ }
  };
  botao.addEventListener('click', () => aplicar(!document.documentElement.classList.contains('modo-revisao')));
  let salvo = false;
  try { salvo = localStorage.getItem('v3-revisao') === '1'; } catch { /* sem localStorage */ }
  aplicar(salvo || new URLSearchParams(location.search).has('revisao'));
}

/* ---------------------------------------------------------------------------
   Google Ads: conversão "Clique no WhatsApp (site)" — a mesma do site atual.
   Só dispara se a tag do Google estiver na página (ela só entra no site no ar).
   --------------------------------------------------------------------------- */
function conversaoWhatsapp() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href*="wa.me/"]');
    if (link && typeof window.gtag === 'function' && dados.conversaoWhatsapp) {
      window.gtag('event', 'conversion', { send_to: dados.conversaoWhatsapp });
    }
  });
}

/* ---------------------------------------------------------------------------
   Google Analytics 4: todo clique em botão, link, pergunta do FAQ ou plano do simulador vira o
   evento "clique_botao", com o texto do botão, a seção da página e o tipo (whatsapp, telefone,
   rota, instagram, página, botão). No Analytics dá para ver quais são os mais e os menos clicados.
   Só funciona no site no ar e com o ID do Analytics em inc/config.php.
   --------------------------------------------------------------------------- */
// Cartões inteiros clicáveis (no celular o toque é menos preciso que o mouse): um toque em qualquer
// parte do cartão age como o link/botão indicado em data-card-link (ex.: 'a.botao-primario', 'summary').
// Cliques em links, botões e campos seguem normais; texto selecionado não dispara.
function cartoesClicaveis() {
  document.addEventListener('click', (ev) => {
    const cartao = ev.target.closest('[data-card-link]');
    if (!cartao || ev.target.closest('a, button, summary, input, select, textarea, label')) return;
    if (String(getSelection()).trim()) return;
    cartao.querySelector(cartao.dataset.cardLink)?.click();
  });
}

function rastreioCliques() {
  if (!dados.analytics) return;
  const regiao = (el) => el.closest('section[id]')?.id
    || el.closest('section[aria-labelledby]')?.getAttribute('aria-labelledby').replace(/-titulo$/, '')
    || (el.closest('.cabecalho') && 'cabecalho')
    || (el.closest('.menu-movel') && 'menu-celular')
    || (el.closest('.barra-acoes') && 'barra-celular')
    || (el.closest('.zap-flutuante') && 'whatsapp-flutuante')
    || (el.closest('.rodape') && 'rodape')
    || 'outro';
  const tipo = (href) => {
    if (!href) return 'botao';
    if (href.includes('wa.me/')) return 'whatsapp';
    if (href.startsWith('tel:')) return 'telefone';
    if (href.startsWith('mailto:')) return 'email';
    if (/google\.[^/]+\/maps|maps\.app|waze/.test(href)) return 'rota';
    if (/instagram|facebook|tiktok/.test(href)) return 'rede-social';
    if (href.startsWith('#')) return 'ancora';
    return /^https?:/.test(href) && !href.includes(location.host) ? 'externo' : 'pagina';
  };
  document.addEventListener('click', (e) => {
    if (e.target.matches?.('input')) return; // o clique "repetido" que o rótulo manda para o radio
    const el = e.target.closest?.('a, button, summary, label.escolha');
    if (!el || typeof window.gtag !== 'function') return;
    const nome = (el.dataset.rastreio || el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    window.gtag('event', 'clique_botao', {
      send_to: dados.analytics,
      botao_nome: nome || '(sem texto)',
      botao_secao: regiao(el),
      botao_tipo: el.matches('summary') ? 'faq' : el.matches('label') ? 'simulador' : tipo(el.getAttribute('href')),
    });
  });
}

/* ---------------------------------------------------------------------------
   Escolhas em pílula (radio): um toque só no celular. No iPhone o 1º toque às vezes
   só "passava o mouse" e o plano só mudava no 2º. Aqui, um toque parado (sem rolar a
   página) já marca a opção e avisa o simulador (evento change), como faria o clique.
   --------------------------------------------------------------------------- */
function escolhasUmToque() {
  let inicio = null;
  document.addEventListener('pointerdown', (e) => {
    inicio = e.pointerType !== 'mouse' && e.target.closest?.('.escolha') ? { x: e.clientX, y: e.clientY } : null;
  }, { passive: true });
  document.addEventListener('pointerup', (e) => {
    if (!inicio) return;
    const parado = Math.abs(e.clientX - inicio.x) < 10 && Math.abs(e.clientY - inicio.y) < 10;
    inicio = null;
    const input = e.target.closest?.('.escolha')?.querySelector('input[type="radio"]');
    if (!parado || !input || input.checked || input.disabled) return;
    input.checked = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, { passive: true });
}

[cabecalho, menu, slides, simulador, carrossel, visualizador, barraAcoes, revisao, conversaoWhatsapp, rastreioCliques, escolhasUmToque, cartoesClicaveis]
  .forEach((iniciar) => {
    try { iniciar(); } catch (erro) { console.error(`[site.js] ${iniciar.name}:`, erro); }
  });
