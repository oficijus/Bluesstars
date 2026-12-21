/* ==========================================================================
   Internet Blues Stars — bluesstars.com.br
   Interactive Portal Engine (ES6, zero dependencies)
   ========================================================================== */

(() => {
  const PAGE_SIZE = 24;
  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const FEATURED_SLUGS = [
    'b-b-king',
    'muddy-waters',
    'robert-johnson',
    'buddy-guy',
    'albert-collins',
    'howlin-wolf',
    'john-lee-hooker',
    'etta-james'
  ];
  const BRASIL_FEATURED_SLUGS = [
    'nuno-mindelis',
    'andre-cristovam',
    'dr-blues',
    'igor-prado',
    'irmandade-do-blues',
    'paulo-meyer-the-thunderheads',
    'solon-fishbone',
    'celso-blues-boys'
  ];

  const state = {
    artists: [],
    filtered: [],
    category: 'Todos',
    letter: 'ALL',
    query: '',
    visibleCount: PAGE_SIZE,
    currentSlug: null
  };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function normalize(str) {
    return (str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function escapeHtml(str) {
    return (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getMonogram(name) {
    const clean = (name || 'BS').replace(/[^A-Za-zÀ-ÿ0-9 ]/g, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  }

  function catClass(cat) {
    if (cat === 'Brasil') return 'brasil';
    if (cat === 'Argentina') return 'argentina';
    return '';
  }

  function ytThumb(id) {
    return id ? `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg` : null;
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function createArtistCard(artist) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'artist-card';
    card.setAttribute('aria-label', `Ler biografia de ${artist.name}`);
    const thumb = ytThumb(artist.youtubeId);

    card.innerHTML = `
      <div class="card-thumb">
        ${thumb
          ? `<img src="${thumb}" alt="${escapeHtml(artist.name)}" loading="lazy" decoding="async">`
          : `<span class="card-monogram">${escapeHtml(getMonogram(artist.name))}</span>`
        }
        <span class="card-cat-tag ${catClass(artist.category)}">${escapeHtml(artist.category)}</span>
        ${artist.youtubeId ? `
          <span class="card-video-badge" title="Possui vídeo">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
          </span>` : ''}
      </div>
      <div class="card-body">
        <h3>${escapeHtml(artist.name)}</h3>
        <p>${escapeHtml(artist.excerpt || 'Biografia completa disponível no acervo.')}</p>
        <div class="card-footer">
          <span>Ler biografia</span>
          <span aria-hidden="true">→</span>
        </div>
      </div>
    `;

    card.addEventListener('click', () => openArtistModal(artist.slug));
    return card;
  }

  function pickBySlugs(slugs, fallbackFilter) {
    const map = new Map(state.artists.map(a => [a.slug, a]));
    const picked = [];
    for (const s of slugs) {
      if (map.has(s)) picked.push(map.get(s));
    }
    if (picked.length < 4 && fallbackFilter) {
      for (const a of state.artists.filter(fallbackFilter)) {
        if (!picked.some(p => p.slug === a.slug)) picked.push(a);
        if (picked.length >= 4) break;
      }
    }
    return picked.slice(0, 8);
  }

  function renderSpotlight() {
    const heroArtist =
      state.artists.find(a => a.slug === 'albert-collins') ||
      state.artists.find(a => a.youtubeId) ||
      state.artists[0];
    if (!heroArtist) return;

    const el = $('heroSpotlight');
    const thumb = ytThumb(heroArtist.youtubeId);
    el.innerHTML = `
      <div class="spotlight-media">
        ${thumb ? `<img src="${thumb}" alt="${escapeHtml(heroArtist.name)}">` : ''}
        <span class="spotlight-badge">Destaque do acervo</span>
        ${heroArtist.youtubeId ? `
          <div class="spotlight-play" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
          </div>` : ''}
      </div>
      <div class="spotlight-body">
        <div class="spotlight-meta">${escapeHtml(heroArtist.category)} · ${escapeHtml(heroArtist.country)}</div>
        <h2>${escapeHtml(heroArtist.name)}</h2>
        <p>${escapeHtml(heroArtist.excerpt)}</p>
        <span class="spotlight-link">Assistir e ler biografia →</span>
      </div>
    `;
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => openArtistModal(heroArtist.slug));
  }

  function renderFeaturedSections() {
    const featured = pickBySlugs(FEATURED_SLUGS, a => a.category === 'Internacional' && a.youtubeId);
    const fGrid = $('featuredGrid');
    fGrid.innerHTML = '';
    featured.forEach(a => fGrid.appendChild(createArtistCard(a)));

    const brasil = pickBySlugs(BRASIL_FEATURED_SLUGS, a => a.category === 'Brasil');
    const bGrid = $('brasilGrid');
    bGrid.innerHTML = '';
    brasil.forEach(a => bGrid.appendChild(createArtistCard(a)));
  }

  function renderAlphaBar() {
    const bar = $('alphaBar');
    const available = new Set(
      state.artists
        .filter(a => state.category === 'Todos' || a.category === state.category)
        .map(a => a.letter)
    );

    bar.innerHTML = '';
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = `alpha-btn${state.letter === 'ALL' ? ' active' : ''}`;
    allBtn.textContent = 'Todos';
    allBtn.addEventListener('click', () => {
      state.letter = 'ALL';
      state.visibleCount = PAGE_SIZE;
      applyFilters();
    });
    bar.appendChild(allBtn);

    ALPHABET.forEach(ch => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `alpha-btn${state.letter === ch ? ' active' : ''}`;
      btn.textContent = ch;
      btn.disabled = !available.has(ch);
      btn.addEventListener('click', () => {
        state.letter = ch;
        state.visibleCount = PAGE_SIZE;
        applyFilters();
      });
      bar.appendChild(btn);
    });
  }

  function applyFilters() {
    const q = normalize(state.query.trim());
    state.filtered = state.artists.filter(a => {
      if (state.category !== 'Todos' && a.category !== state.category) return false;
      if (state.letter !== 'ALL' && a.letter !== state.letter) return false;
      if (q) {
        const hay = normalize(`${a.name} ${a.country} ${a.category} ${a.excerpt}`);
        if (!hay.includes(q) && !normalize(a.bio).includes(q)) return false;
      }
      return true;
    });

    renderAlphaBar();
    renderGrid();
  }

  function renderGrid() {
    const grid = $('artistGrid');
    const countEl = $('resultsCount');
    const clearBtn = $('clearFiltersBtn');
    const loadMoreBtn = $('loadMoreBtn');

    grid.innerHTML = '';
    const total = state.filtered.length;
    const isFiltered = state.category !== 'Todos' || state.letter !== 'ALL' || state.query.trim() !== '';
    clearBtn.style.display = isFiltered ? 'inline-block' : 'none';

    countEl.textContent = total === 1
      ? '1 artista encontrado'
      : `${total} artistas encontrados`;

    if (total === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <p style="font-size:1.1rem; color:var(--text); margin:0 0 8px;">Nenhum artista encontrado.</p>
          <p style="margin:0;">Tente limpar os filtros ou buscar por outro termo.</p>
        </div>
      `;
      loadMoreBtn.style.display = 'none';
      return;
    }

    const slice = state.filtered.slice(0, state.visibleCount);
    const frag = document.createDocumentFragment();
    slice.forEach(a => frag.appendChild(createArtistCard(a)));
    grid.appendChild(frag);

    if (total > state.visibleCount) {
      const remaining = total - state.visibleCount;
      loadMoreBtn.style.display = 'inline-flex';
      loadMoreBtn.textContent = `Carregar mais (${remaining} restantes)`;
    } else {
      loadMoreBtn.style.display = 'none';
    }
  }

  function formatBioHtml(text) {
    if (!text) return '<p>Biografia em atualização.</p>';
    return text
      .split(/\n{2,}|\n/)
      .map(p => p.trim())
      .filter(Boolean)
      .map(p => `<p>${escapeHtml(p)}</p>`)
      .join('');
  }

  function openArtistModal(slug, updateHash = true) {
    const idx = state.artists.findIndex(a => a.slug === slug);
    if (idx === -1) return;
    const artist = state.artists[idx];
    state.currentSlug = slug;

    $('modalTitle').textContent = artist.name;
    const catEl = $('modalCategory');
    catEl.textContent = artist.category;
    catEl.className = `card-cat-tag ${catClass(artist.category)}`;
    $('modalCountry').textContent = artist.country;
    $('modalBio').innerHTML = formatBioHtml(artist.bio);
    const fullBtn = $('fullPageBtn');
    if (fullBtn) fullBtn.href = `artistas/${encodeURIComponent(artist.slug)}.html`;

    const videoEl = $('modalVideo');
    if (artist.youtubeId) {
      videoEl.style.display = 'block';
      const src = artist.embedUrl || `https://www.youtube.com/embed/${encodeURIComponent(artist.youtubeId)}`;
      videoEl.innerHTML = `<iframe src="${escapeHtml(src)}" title="Vídeo de ${escapeHtml(artist.name)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    } else {
      videoEl.style.display = 'none';
      videoEl.innerHTML = '';
    }

    const prev = state.artists[(idx - 1 + state.artists.length) % state.artists.length];
    const next = state.artists[(idx + 1) % state.artists.length];
    $('prevArtistBtn').textContent = `← ${prev.name}`;
    $('prevArtistBtn').onclick = () => openArtistModal(prev.slug);
    $('nextArtistBtn').textContent = `${next.name} →`;
    $('nextArtistBtn').onclick = () => openArtistModal(next.slug);

    $('artistModal').classList.add('open');
    document.body.style.overflow = 'hidden';

    if (updateHash) {
      history.replaceState(null, '', `#artista=${encodeURIComponent(slug)}`);
    }
  }

  function closeArtistModal() {
    $('artistModal').classList.remove('open');
    $('modalVideo').innerHTML = '';
    document.body.style.overflow = '';
    state.currentSlug = null;
    if (location.hash.startsWith('#artista=')) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  // Command Search Overlay
  function openCmdSearch() {
    $('cmdBackdrop').classList.add('open');
    const input = $('cmdInput');
    input.value = '';
    renderCmdResults('');
    setTimeout(() => input.focus(), 40);
  }

  function closeCmdSearch() {
    $('cmdBackdrop').classList.remove('open');
  }

  function renderCmdResults(raw) {
    const q = normalize(raw.trim());
    const box = $('cmdResults');
    const list = q
      ? state.artists.filter(a =>
          normalize(a.name).includes(q) ||
          normalize(a.category).includes(q)
        ).slice(0, 12)
      : state.artists.slice(0, 8);

    if (!list.length) {
      box.innerHTML = `<div style="padding:20px; text-align:center; color:var(--text-subtle);">Nenhum artista encontrado para "${escapeHtml(raw)}".</div>`;
      return;
    }

    box.innerHTML = '';
    list.forEach(a => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cmd-item';
      btn.innerHTML = `
        <div>
          <strong>${escapeHtml(a.name)}</strong>
          <span>${escapeHtml(a.category)} · ${a.youtubeId ? 'Com vídeo' : 'Biografia'}</span>
        </div>
        <span style="color:var(--gold);">→</span>
      `;
      btn.addEventListener('click', () => {
        closeCmdSearch();
        openArtistModal(a.slug);
      });
      box.appendChild(btn);
    });
  }

  function renderCredits(meta) {
    const box = $('creditsList');
    if (!meta || !meta.collaborators) return;
    const all = [
      ...meta.collaborators.contributors,
      ...meta.collaborators.thanks
    ];
    box.innerHTML = all
      .map(name => `<span class="credit-chip">${escapeHtml(name)}</span>`)
      .join('');
  }

  function bindEvents() {
    $('searchInput').addEventListener('input', (e) => {
      state.query = e.target.value;
      state.visibleCount = PAGE_SIZE;
      applyFilters();
    });

    document.querySelectorAll('.category-tabs .pill').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.category-tabs .pill').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        state.category = btn.dataset.category;
        state.letter = 'ALL';
        state.visibleCount = PAGE_SIZE;
        applyFilters();
      });
    });

    $('clearFiltersBtn').addEventListener('click', () => {
      state.category = 'Todos';
      state.letter = 'ALL';
      state.query = '';
      state.visibleCount = PAGE_SIZE;
      $('searchInput').value = '';
      document.querySelectorAll('.category-tabs .pill').forEach(b => {
        const active = b.dataset.category === 'Todos';
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      applyFilters();
    });

    $('loadMoreBtn').addEventListener('click', () => {
      state.visibleCount += PAGE_SIZE;
      renderGrid();
    });

    $('filterBrasilBtn').addEventListener('click', () => {
      const btn = document.querySelector('.category-tabs .pill[data-category="Brasil"]');
      if (btn) btn.click();
      $('enciclopedia').scrollIntoView({ behavior: 'smooth' });
    });

    $('randomArtistBtn').addEventListener('click', () => {
      if (!state.artists.length) return;
      const pick = state.artists[Math.floor(Math.random() * state.artists.length)];
      openArtistModal(pick.slug);
    });

    $('closeModalBtn').addEventListener('click', closeArtistModal);
    $('artistModal').addEventListener('click', (e) => {
      if (e.target === $('artistModal')) closeArtistModal();
    });

    $('shareArtistBtn').addEventListener('click', async () => {
      if (!state.currentSlug) return;
      const url = `${location.origin}${location.pathname}#artista=${encodeURIComponent(state.currentSlug)}`;
      try {
        await navigator.clipboard.writeText(url);
        showToast('Link copiado!');
      } catch {
        showToast('Link pronto na barra de endereço.');
      }
    });

    $('openCmdSearch').addEventListener('click', openCmdSearch);
    $('cmdBackdrop').addEventListener('click', (e) => {
      if (e.target === $('cmdBackdrop')) closeCmdSearch();
    });
    $('cmdInput').addEventListener('input', (e) => renderCmdResults(e.target.value));

    document.addEventListener('keydown', (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (e.key === 'Escape') {
        closeCmdSearch();
        closeArtistModal();
      } else if ((e.key === '/' && tag !== 'input' && tag !== 'textarea') || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        openCmdSearch();
      }
    });

    // Mobile menu
    const menuBtn = $('mobileMenuBtn');
    const navLinks = $('navLinks');
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });

    $('year').textContent = new Date().getFullYear();
  }

  function handleInitialHash() {
    if (location.hash.startsWith('#artista=')) {
      const slug = decodeURIComponent(location.hash.slice('#artista='.length));
      if (slug) openArtistModal(slug, false);
    }
  }

  function renderBiblio(biblio) {
    const summary = $('biblioSummary');
    const grid = $('biblioGrid');
    if (!summary || !grid || !Array.isArray(biblio)) return;

    summary.textContent = `${biblio.length} arquivos bibliográficos históricos recuperados e integrados às páginas individuais de cada artista.`;
    grid.innerHTML = '';
    const sample = biblio.slice(0, 12);
    sample.forEach(item => {
      const a = document.createElement('a');
      a.href = item.url;
      a.className = 'panel';
      a.style.padding = '18px 20px';
      a.style.display = 'block';
      a.innerHTML = `
        <div style="font-size:0.74rem; color:var(--gold); text-transform:uppercase; letter-spacing:0.1em; margin-bottom:4px;">${escapeHtml(item.category)} · Arquivo Biblio</div>
        <div style="font-family:var(--font-display); font-size:1.15rem; margin-bottom:6px; color:var(--text);">${escapeHtml(item.name)}</div>
        <div style="font-size:0.84rem; color:var(--text-muted); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${escapeHtml(item.excerpt)}</div>
      `;
      grid.appendChild(a);
    });
  }

  async function init() {
    bindEvents();
    try {
      const [artistsRes, metaRes, biblioRes] = await Promise.all([
        fetch('data/artists.json'),
        fetch('data/meta.json'),
        fetch('data/biblio.json').catch(() => null)
      ]);
      state.artists = await artistsRes.json();
      const meta = await metaRes.json();
      const biblio = biblioRes && biblioRes.ok ? await biblioRes.json() : [];

      $('statTotal').textContent = meta.totalArtists;
      $('statVideos').textContent = meta.withVideo;
      $('statBrasil').textContent = meta.byCategory.Brasil;

      renderSpotlight();
      renderFeaturedSections();
      renderBiblio(biblio);
      renderCredits(meta);
      applyFilters();
      handleInitialHash();
    } catch (err) {
      $('resultsCount').textContent = 'Erro ao carregar o acervo. Abra o site via servidor HTTP (ex.: npx serve ou hospedagem).';
      console.error(err);
    }
  }

  init();
})();
