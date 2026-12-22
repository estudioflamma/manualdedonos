{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- capítulos: sumário, índice e barra saem do próprio HTML ---------- */
  const chapters = $$('[data-ch]').map((el, i) => ({ el, id: el.id, name: el.dataset.ch, n: String(i + 1).padStart(2, '0'), img: el.dataset.img }));
  const row = c => `<a href="#${c.id}" data-id="${c.id}" data-img="${c.img}">${c.name}<span>${c.n}</span></a>`;
  $('#toc').innerHTML = chapters.map(row).join('');
  $('#menuList').innerHTML = chapters.map(c => `<li>${row(c)}</li>`).join('');

  $('#footNav').innerHTML = chapters.map(c => `<a href="#${c.id}">${c.name}</a>`).join('');

  const menu = $('#menu');
  $('#openMenu').onclick = () => menu.showModal();
  $('#closeMenu').onclick = () => menu.close();
  menu.addEventListener('click', e => { if (e.target.closest('a')) menu.close(); });

  /* imagem que segue o cursor no sumário */
  const peek = $('#peek'), toc = $('#toc');
  if (matchMedia('(hover: hover)').matches && !calm) {
    let x = 0, y = 0, tx = 0, ty = 0, live = false;
    const move = () => {
      x += (tx - x) * .14; y += (ty - y) * .14;
      peek.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      if (live) requestAnimationFrame(move);
    };
    toc.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; });
    toc.addEventListener('pointerover', e => {
      const a = e.target.closest('a'); if (!a) return;
      $('img', peek).src = `img/${a.dataset.img}.webp`;
      if (!live) { live = true; x = tx = e.clientX; y = ty = e.clientY; peek.classList.add('on'); move(); }
    });
    toc.addEventListener('pointerleave', () => { live = false; peek.classList.remove('on'); });
  }

  /* ---------- texto que acende na leitura ---------- */
  const reads = $$('.read').map(p => {
    p.innerHTML = p.textContent.split(' ').map(w => `<i>${w}</i>`).join(' ');
    return { p, words: $$('i', p) };
  });

  /* ---------- rolagem: barra, progresso, parallax ---------- */
  const bar = $('.bar'), barNow = $('#barNow'), secs = $$('main > section');
  const par = $$('[data-par]'), drift = $$('[data-drift]'), belts = $$('[data-belt]');
  let current = -1, queued = false;
  const frame = () => {
    queued = false;
    const vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    bar.style.setProperty('--p', max > 0 ? clamp(scrollY / max, 0, 1) : 0);
    let k = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= 30) k = i; });
    if (k !== current) {
      current = k;
      const st = getComputedStyle(secs[k]);
      bar.style.setProperty('--bar-bg', st.backgroundColor);
      bar.style.setProperty('--bar-ink', st.color);
      let h = k; while (h > 0 && secs[h].hasAttribute('data-cont')) h--;
      const c = chapters.find(c => c.el === secs[h]);
      barNow.textContent = c ? c.name : secs[h].dataset.name;
      $$('#menuList a').forEach(a => a.toggleAttribute('aria-current', !!c && a.dataset.id === c.id));
    }
    reads.forEach(({ p, words }) => {
      const r = p.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      const t = clamp((vh * .86 - r.top) / (r.height + vh * .3), 0, 1);
      words.forEach((w, i) => w.classList.toggle('on', calm || i < t * words.length * 1.05));
    });
    if (calm) return;
    par.forEach(im => {
      const r = im.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) im.style.transform = `translateY(${clamp(r.top / vh, -1, 1) * -5}%)`;
    });
    if (scrollY < vh * 1.2) drift.forEach(d => { d.style.transform = `translateY(${scrollY * d.dataset.drift * 2}px)`; });
    belts.forEach(b => {
      const r = b.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const track = b.firstElementChild;
      track.style.transform = `translateX(${-(track.scrollWidth - innerWidth) * (1 - (r.top + r.height) / (vh + r.height))}px)`;
    });
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);

  /* setas do teclado passam os capítulos, como numa apresentação */
  addEventListener('keydown', e => {
    if (menu.open || !/^Arrow(Left|Right)$/.test(e.key) || e.metaKey || e.altKey || e.target.closest?.('input, [role=tab], #covers')) return;
    const stops = secs.filter(s => s.id), d = e.key === 'ArrowRight' ? 1 : -1;
    const next = d > 0 ? stops.find(s => s.getBoundingClientRect().top > 10) : stops.filter(s => s.getBoundingClientRect().top < -10).pop();
    if (next) { e.preventDefault(); next.scrollIntoView(); }
  });

  /* ---------- entradas ---------- */
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px', threshold: .05 });
  $$('.rv, .ln, [data-in]').forEach(el => seen.observe(el));

  /* ---------- capas que se alternam ---------- */
  $$('.cycle').forEach(c => {
    const im = $$('img', c); let i = 0, vis = false;
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(c);
    if (!calm) setInterval(() => {
      if (!vis) return;
      im.forEach(x => x.classList.remove('was'));
      im[i].classList.replace('on', 'was');
      i = (i + 1) % im.length;
      im[i].classList.add('on');
    }, 2600);
  });

  /* vídeo do evento: mudo, só toca quando aparece */
  $$('[data-loop]').forEach(v => {
    if (calm) { v.controls = true; return; }
    new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => { v.controls = true; }); else v.pause(); }, { threshold: .2 }).observe(v);
  });

  /* ---------- telas da plataforma ---------- */
  const tabs = $$('#tabs button'), stage = [...$('#stage').children];
  const pick = i => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
    stage.forEach((s, k) => s.classList.toggle('on', k === i));
    $('#stageNote').textContent = i === 5 ? 'Um modelo visual para todas as páginas internas de conteúdo. Esquema ilustrativo.' : 'A plataforma hoje, em desktop.';
  };
  tabs.forEach((t, i) => {
    t.onclick = () => pick(i);
    t.onkeydown = e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); const n = (i + d + tabs.length) % tabs.length; pick(n); tabs[n].focus(); }
    };
  });
  pick(0);

  /* ---------- do manual à revista ---------- */
  $('#pages').innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="--n:${i}"></i>`).join('');
  const cells = $$('#pages i'), kinds = $$('.trans-r');
  const mark = b => {
    const on = new Set(b.dataset.p.split(',').map(Number));
    kinds.forEach(k => k.setAttribute('aria-pressed', k === b));
    cells.forEach((c, i) => c.classList.toggle('on', on.has(i + 1)));
  };
  kinds.forEach(b => { b.onclick = () => mark(b); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') mark(b); }); });
  mark(kinds[0]);

  /* arrastar as capas com o mouse */
  const cov = $('#covers'); let grab = null;
  cov.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { grab = { x: e.clientX, s: cov.scrollLeft }; cov.setPointerCapture(e.pointerId); cov.classList.add('drag'); } });
  cov.addEventListener('pointermove', e => { if (grab) cov.scrollLeft = grab.s - (e.clientX - grab.x); });
  ['pointerup', 'pointercancel'].forEach(t => cov.addEventListener(t, () => { grab = null; cov.classList.remove('drag'); }));

  /* ---------- asterisco: um raio por canal ---------- */
  const canais = $$('#channels details');
  $('#star').innerHTML = canais.map((_, i) => {
    const a = i * 40, r = a * Math.PI / 180;
    return `<g data-i="${i}"><g transform="rotate(${a})"><path d="M-15 -34 L-44 -236 Q0 -256 44 -236 L15 -34 Z"/></g><text x="${(Math.sin(r) * 276).toFixed(1)}" y="${(-Math.cos(r) * 276).toFixed(1)}">${i + 1}</text></g>`;
  }).join('');
  const rays = $$('#star > g');
  const sync = () => rays.forEach((g, i) => g.classList.toggle('on', canais[i].open));
  canais.forEach(d => d.addEventListener('toggle', sync));
  rays.forEach((g, i) => { g.onclick = () => { canais.forEach((d, k) => { d.open = k === i; }); }; });
  sync();

  /* ---------- cronograma ---------- */
  const steps = [
    { f: 1, s: 3, when: 'Semana 01', dates: '04 a 08 de janeiro', t: 'Immersion & Concept', l: ['Kick-off oficial e alinhamento com as lideranças de produto e marketing.', 'Análise dos materiais existentes, pesquisa e benchmarking.', 'Definição das direções criativas digital e editorial.'] },
    { f: 1, s: 10, when: 'Semanas 02 e 03', dates: '11 a 22 de janeiro', t: 'Creative Development', l: ['Desenvolvimento das principais interfaces da plataforma.', 'Desenvolvimento do conceito visual da revista.', 'Criação da capa e do sistema editorial.', 'Apresentação e validação das propostas criativas.'] },
    { f: 1, s: 24, when: 'Semanas 04 e 05', dates: '25 de janeiro a 05 de fevereiro', t: 'Design & Production', l: ['Desdobramento das interfaces digitais e adaptação desktop e mobile.', 'Desenvolvimento do UI Kit e sistema de banners.', 'Diagramação da primeira edição da revista.', 'Consolidação dos sistemas visuais.'] },
    { f: 1, s: 38, when: 'Semana 06', dates: '08 a 12 de fevereiro', t: 'Refinement & Delivery', l: ['Refinamento e ajustes finais.', 'Organização dos arquivos editáveis.', 'Handoff técnico da plataforma e fechamento gráfico da revista.', 'Entrega final dos dois projetos.'] },
    { f: 2, s: 45, when: 'Mês 01', dates: '15 de fevereiro a 14 de março', t: 'Map & Implement', l: ['Imersão presencial na operação e alinhamento com as equipes internas.', 'Revisão do mapeamento dos pontos de contato e definição das prioridades.', 'Início da implementação visual, primeiras aplicações e templates.', 'Acompanhamento visual da implementação da plataforma e da revista.'] },
    { f: 2, s: 73, when: 'Mês 02', dates: '15 de março a 14 de abril', t: 'Design & Systemize', l: ['Continuidade da implementação visual nos canais da marca.', 'Desenvolvimento de sistemas gráficos por canal e templates.', 'Estruturação dos Brand Playbooks.', 'Identificação de oportunidades de expansão da marca.', 'Definição do perfil e seleção do profissional criativo interno.'] },
    { f: 2, s: 104, when: 'Mês 03', dates: '15 de abril a 14 de maio', t: 'Consolidate & Handoff', l: ['Consolidação das aplicações visuais e finalização dos Brand Playbooks.', 'Organização e entrega do Brand Hub.', 'Integração e treinamento do profissional interno.', 'Acompanhamento prático da operação e transferência de conhecimento.'] }
  ];
  const esc = s => s.replace(/&/g, '&amp;');
  const li = l => l.map(x => `<li>${esc(x)}</li>`).join('');
  [1, 2].forEach(f => {
    $('#acc' + f).innerHTML = steps.filter(s => s.f === f).map((s, i) =>
      `<details${i ? '' : ' open'}><summary><span>${esc(s.t)}<small>${s.when}, ${s.dates}</small></span></summary><div class="acc-in"><ul class="ticks">${li(s.l)}</ul></div></details>`).join('');
  });

  const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio'], ini = [0, 31, 59, 90, 120];
  const scrub = $('#scrub'), gantt = $('#gantt'), stones = $$('#stones button');
  let shown = null, anim = 0;
  const show = v => {
    v = Math.round(v); scrub.value = v;
    gantt.style.setProperty('--v', v);
    let m = 4; while (ini[m] > v) m--;
    const dd = String(v - ini[m] + 1).padStart(2, '0');
    $('#nowD').innerHTML = `${dd} <small>${meses[m]}</small>`;
    scrub.setAttribute('aria-valuetext', `${dd} de ${meses[m]}`);
    $$('#rows a').forEach(a => a.classList.toggle('idle', v < +a.dataset.s || v > +a.dataset.e));
    stones.forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === v));
    const s = steps.filter(s => s.s <= v).pop();
    $('#nowP').textContent = `Fase 0${s.f}, ${s.when.toLowerCase()}${v === 70 ? '. Dia de Donos.' : ''}`;
    if (s !== shown) { shown = s; $('#nowT').textContent = s.t; $('#nowL').innerHTML = li(s.l); }
  };
  const go = (to, ms = 1100) => {
    cancelAnimationFrame(anim);
    if (calm) return show(to);
    const from = +scrub.value, t0 = performance.now();
    const tick = t => {
      const p = clamp((t - t0) / ms, 0, 1);
      show(from + (to - from) * (1 - (1 - p) ** 3));
      if (p < 1) anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  };
  scrub.addEventListener('input', () => { cancelAnimationFrame(anim); show(+scrub.value); });
  stones.forEach(b => { b.onclick = () => go(+b.dataset.v, 800); });
  show(3);
  const start = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    start.disconnect(); $('#rows').classList.add('in');
    setTimeout(() => { if (+scrub.value === 3) go(70, 2600); }, 900);
  }, { threshold: .4 });
  start.observe(gantt);

  /* imprimir / salvar em PDF com tudo aberto */
  addEventListener('beforeprint', () => $$('details').forEach(d => { d.removeAttribute('name'); d.open = true; }));

  frame();
}
