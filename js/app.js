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
    currentSlug: null,
    dict: [],
    dictFiltered: [],
    dictFilter: 'ALL',
    dictLetter: 'ALL',
    dictQuery: '',
    dictVisibleCount: 30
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

  let fullArtistsPromise = null;
  function ensureFullArtistsLoaded() {
    if (fullArtistsPromise) return fullArtistsPromise;
    fullArtistsPromise = fetch('data/artists.json')
      .then(r => (r.ok ? r.json() : []))
      .then(full => {
        if (Array.isArray(full) && full.length) {
          const map = new Map(full.map(a => [a.slug, a]));
          state.artists = state.artists.map(a => map.get(a.slug) || a);
        }
        return state.artists;
      })
      .catch(() => state.artists);
    return fullArtistsPromise;
  }

  let biblioPromise = null;
  function ensureBiblioLoaded() {
    if (biblioPromise) return biblioPromise;
    biblioPromise = fetch('data/biblio.json')
      .then(r => (r.ok ? r.json() : []))
      .then(biblio => {
        renderBiblio(biblio);
        return biblio;
      })
      .catch(() => []);
    return biblioPromise;
  }

  let dictPromise = null;
  function ensureDictLoaded() {
    if (dictPromise) return dictPromise;
    dictPromise = fetch('data/encyclopedia.json')
      .then(r => (r.ok ? r.json() : []))
      .then(dict => {
        state.dict = Array.isArray(dict) ? dict : [];
        const dictTotal = $('dictTotalCount');
        if (dictTotal && state.dict.length) dictTotal.textContent = state.dict.length;
        applyDictFilters();
        return state.dict;
      })
      .catch(() => []);
    return dictPromise;
  }

  function renderArtistDisco(artist) {
    const modalDisco = $('modalDisco');
    if (!modalDisco) return;
    if (Array.isArray(artist.discography) && artist.discography.length) {
      modalDisco.innerHTML = `
        <section class="discography-section" style="margin-top:28px; padding-top:22px; border-top:1px solid var(--border);">
          <h3 style="font-family:var(--font-display); font-size:1.4rem; margin:0 0 12px; color:var(--gold-light);">Discografia selecionada (${artist.discography.length})</h3>
          <ul class="disco-list">${artist.discography.map(al => `<li>${escapeHtml(al)}</li>`).join('')}</ul>
        </section>`;
    } else {
      modalDisco.innerHTML = '';
    }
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

    if (artist.bio) {
      $('modalBio').innerHTML = formatBioHtml(artist.bio);
      renderArtistDisco(artist);
    } else {
      $('modalBio').innerHTML = formatBioHtml(artist.excerpt || '') + '<p style="color:var(--text-subtle); font-size:0.9rem;">Carregando biografia completa…</p>';
      renderArtistDisco(artist);
      ensureFullArtistsLoaded().then(() => {
        if (state.currentSlug !== slug) return;
        const full = state.artists.find(a => a.slug === slug);
        if (full && full.bio) {
          $('modalBio').innerHTML = formatBioHtml(full.bio);
          renderArtistDisco(full);
        }
      });
    }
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
      const url = `https://bluesstars.com.br/artistas/${encodeURIComponent(state.currentSlug)}.html`;
      try {
        await navigator.clipboard.writeText(url);
        showToast('Link da página copiado!');
      } catch {
        showToast(url);
      }
    });

    const fbBtn = $('copyFbPostBtn');
    if (fbBtn) {
      fbBtn.addEventListener('click', async () => {
        if (!state.currentSlug) return;
        const artist = state.artists.find(a => a.slug === state.currentSlug);
        if (!artist) return;
        const url = `https://bluesstars.com.br/artistas/${encodeURIComponent(artist.slug)}.html`;
        const bioClean = (artist.bio || '').replace(/\n{3,}/g, '\n\n').trim();
        const lines = [
          `🎸 ${artist.name} (${artist.category})`,
          '',
          bioClean
        ];
        if (Array.isArray(artist.discography) && artist.discography.length) {
          lines.push('', `💿 Discografia: ${artist.discography.slice(0, 8).join(' • ')}${artist.discography.length > 8 ? ' ...' : ''}`);
        }
        lines.push('', `▶ Assista ao vídeo e veja a página completa: ${url}`, '', '#Blues #InternetBluesStars #BluesStars');
        try {
          await navigator.clipboard.writeText(lines.join('\n'));
          showToast('Post pronto p/ Facebook copiado!');
        } catch {
          showToast('Não foi possível copiar automaticamente.');
        }
      });
    }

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
        closeDictModal();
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

  // === Dicionário / Enciclopédia Completa ===
  function renderDictAlphaBar() {
    const bar = $('dictAlphaBar');
    if (!bar) return;
    const available = new Set(state.dict.map(d => d.letter));
    bar.innerHTML = '';

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = `alpha-btn${state.dictLetter === 'ALL' ? ' active' : ''}`;
    allBtn.textContent = 'Todos';
    allBtn.addEventListener('click', () => {
      state.dictLetter = 'ALL';
      state.dictVisibleCount = 30;
      applyDictFilters();
    });
    bar.appendChild(allBtn);

    ALPHABET.forEach(ch => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `alpha-btn${state.dictLetter === ch ? ' active' : ''}`;
      btn.textContent = ch;
      btn.disabled = !available.has(ch);
      btn.addEventListener('click', () => {
        state.dictLetter = ch;
        state.dictVisibleCount = 30;
        applyDictFilters();
      });
      bar.appendChild(btn);
    });
  }

  function applyDictFilters() {
    const q = normalize(state.dictQuery.trim());
    state.dictFiltered = state.dict.filter(d => {
      if (state.dictFilter === 'BIO' && !d.hasBio && !d.bioPt) return false;
      if (state.dictFilter === 'DISCO' && !d.hasDiscography) return false;
      if (state.dictFilter === 'LINKED' && !d.siteSlug) return false;
      if (state.dictLetter !== 'ALL' && d.letter !== state.dictLetter) return false;
      if (q) {
        const hay = normalize(`${d.name} ${d.style || ''} ${(d.discography || []).join(' ')}`);
        if (!hay.includes(q) && !normalize(d.bioPt || d.bioEn || '').includes(q)) return false;
      }
      return true;
    });
    renderDictAlphaBar();
    renderDictGrid();
  }

  function renderDictGrid() {
    const grid = $('dictGrid');
    const countEl = $('dictResultsCount');
    const clearBtn = $('dictClearBtn');
    const loadMoreBtn = $('dictLoadMoreBtn');
    if (!grid || !countEl) return;

    grid.innerHTML = '';
    const total = state.dictFiltered.length;
    const isFiltered = state.dictFilter !== 'ALL' || state.dictLetter !== 'ALL' || state.dictQuery.trim() !== '';
    if (clearBtn) clearBtn.style.display = isFiltered ? 'inline-block' : 'none';
    countEl.textContent = total === 1 ? '1 verbete encontrado' : `${total} verbetes encontrados`;

    if (total === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><p style="margin:0;">Nenhum verbete encontrado no dicionário.</p></div>`;
      if (loadMoreBtn) loadMoreBtn.style.display = 'none';
      return;
    }

    const slice = state.dictFiltered.slice(0, state.dictVisibleCount);
    const frag = document.createDocumentFragment();
    slice.forEach(item => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'dict-card';
      const preview = item.bioPt || item.bioEn || (item.refs && item.refs.length ? `Veja também: ${item.refs.join(', ')}` : (item.hasDiscography ? `${item.discography.length} registro(s) na discografia.` : 'Registro de referência no acervo histórico.'));
      card.innerHTML = `
        ${item.photoUrl ? `<div class="dict-card-thumb"><img src="${escapeHtml(item.photoUrl)}" alt="${escapeHtml(item.name)}" loading="lazy"></div>` : ''}
        <h3>${escapeHtml(item.name)}</h3>
        <p>${escapeHtml(preview)}</p>
        <div class="dict-badges">
          ${item.hasBio || item.bioPt ? `<span class="mini-badge blue">${item.bioPt ? 'PT-BR' : 'Bio EN'}</span>` : ''}
          ${item.hasDiscography ? `<span class="mini-badge">${item.discography.length} álbum(ns)</span>` : ''}
          ${item.siteSlug ? `<span class="mini-badge gold">Com vídeo</span>` : ''}
          ${item.photoUrl ? `<span class="mini-badge gold">Com foto</span>` : ''}
        </div>
      `;
      card.addEventListener('click', () => openDictModal(item));
      frag.appendChild(card);
    });
    grid.appendChild(frag);

    if (loadMoreBtn) {
      if (total > state.dictVisibleCount) {
        loadMoreBtn.style.display = 'inline-flex';
        loadMoreBtn.textContent = `Carregar mais (${total - state.dictVisibleCount} restantes)`;
      } else {
        loadMoreBtn.style.display = 'none';
      }
    }
  }

  function openDictModal(item) {
    const modal = $('dictModal');
    if (!modal) return;
    $('dictModalTitle').textContent = item.name;
    const langEl = $('dictModalLang');
    if (item.bioPt) {
      langEl.textContent = 'Biografia em português';
      langEl.style.display = 'inline-flex';
    } else if (item.bioEn) {
      langEl.textContent = 'Biografia em inglês';
      langEl.style.display = 'inline-flex';
    } else {
      langEl.textContent = 'Registro do acervo';
      langEl.style.display = 'inline-flex';
    }

    $('dictModalStyle').textContent = item.style ? `Estilo: ${item.style}` : '';
    const refsEl = $('dictModalRefs');
    refsEl.textContent = item.refs && item.refs.length ? `Ver também: ${item.refs.join(', ')}` : '';

    const photoEl = $('dictModalPhoto');
    if (photoEl) {
      if (item.photoUrl) {
        const author = escapeHtml(item.photoAuthor || 'Wikimedia Commons');
        const license = escapeHtml(item.photoLicense || 'Creative Commons');
        const srcUrl = escapeHtml(item.photoSourceUrl || 'https://commons.wikimedia.org/');
        photoEl.innerHTML = `
          <img src="${escapeHtml(item.photoUrl)}" alt="${escapeHtml(item.name)}" loading="lazy">
          <figcaption>
            Foto: <strong>${author}</strong> · Licença:
            <a href="${srcUrl}" target="_blank" rel="noopener">${license}</a> (Wikimedia Commons)
          </figcaption>
        `;
        photoEl.style.display = 'block';
      } else {
        photoEl.innerHTML = '';
        photoEl.style.display = 'none';
      }
    }

    const bioText = item.bioPt || item.bioEn;
    $('dictModalBio').innerHTML = bioText
      ? formatBioHtml(bioText)
      : '<p>Verbete de referência do acervo histórico (sem biografia expandida ainda).</p>';

    const discoEl = $('dictModalDisco');
    if (item.discography && item.discography.length) {
      discoEl.innerHTML = `
        <section class="discography-section" style="margin-top:26px; padding-top:20px; border-top:1px solid var(--border);">
          <h3 style="font-family:var(--font-display); font-size:1.4rem; margin:0 0 12px; color:var(--gold-light);">Discografia (${item.discography.length})</h3>
          <ul class="disco-list">${item.discography.map(al => `<li>${escapeHtml(al)}</li>`).join('')}</ul>
        </section>`;
    } else {
      discoEl.innerHTML = '';
    }

    const vidBtn = $('dictOpenVideoBtn');
    if (item.siteSlug) {
      vidBtn.style.display = 'inline-flex';
      vidBtn.onclick = () => {
        closeDictModal();
        openArtistModal(item.siteSlug);
      };
    } else {
      vidBtn.style.display = 'none';
      vidBtn.onclick = null;
    }

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeDictModal() {
    const modal = $('dictModal');
    if (!modal) return;
    modal.classList.remove('open');
    if (!$('artistModal').classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  function bindDictEvents() {
    const search = $('dictSearchInput');
    if (search) {
      search.addEventListener('input', (e) => {
        state.dictQuery = e.target.value;
        state.dictVisibleCount = 30;
        applyDictFilters();
      });
    }

    document.querySelectorAll('#dictFilterTabs .pill').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#dictFilterTabs .pill').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        state.dictFilter = btn.dataset.dictFilter;
        state.dictVisibleCount = 30;
        applyDictFilters();
      });
    });

    const clearBtn = $('dictClearBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.dictFilter = 'ALL';
        state.dictLetter = 'ALL';
        state.dictQuery = '';
        state.dictVisibleCount = 30;
        if (search) search.value = '';
        document.querySelectorAll('#dictFilterTabs .pill').forEach(b => {
          const active = b.dataset.dictFilter === 'ALL';
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        applyDictFilters();
      });
    }

    const loadMore = $('dictLoadMoreBtn');
    if (loadMore) {
      loadMore.addEventListener('click', () => {
        state.dictVisibleCount += 30;
        renderDictGrid();
      });
    }

    const closeBtn = $('closeDictModalBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeDictModal);
    const modal = $('dictModal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeDictModal();
      });
    }
  }

  function setupDeferredData() {
    const dictSec = $('dicionario');
    const biblioSec = $('bibliografia');

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          if (entry.target === dictSec) ensureDictLoaded();
          if (entry.target === biblioSec) ensureBiblioLoaded();
          obs.unobserve(entry.target);
        });
      }, { rootMargin: '400px 0px' });
      if (dictSec) obs.observe(dictSec);
      if (biblioSec) obs.observe(biblioSec);
    }

    const warmUp = () => {
      ensureDictLoaded();
      ensureBiblioLoaded();
    };
    if ('requestIdleCallback' in window) {
      requestIdleCallback(warmUp, { timeout: 2500 });
    } else {
      setTimeout(warmUp, 1500);
    }
  }

  async function init() {
    bindEvents();
    bindDictEvents();
    try {
      const [artistsRes, metaRes] = await Promise.all([
        fetch('data/artists-index.json').then(r => (r.ok ? r : fetch('data/artists.json'))),
        fetch('data/meta.json')
      ]);
      state.artists = await artistsRes.json();
      const meta = await metaRes.json();

      $('statTotal').textContent = meta.totalArtists;
      $('statVideos').textContent = meta.withVideo;
      $('statBrasil').textContent = meta.byCategory.Brasil;

      renderSpotlight();
      renderFeaturedSections();
      renderCredits(meta);
      applyFilters();
      handleInitialHash();

      if (location.hash === '#dicionario') ensureDictLoaded();
      if (location.hash === '#bibliografia') ensureBiblioLoaded();
      setupDeferredData();
    } catch (err) {
      $('resultsCount').textContent = 'Erro ao carregar o acervo. Abra o site via servidor HTTP (ex.: npx serve ou hospedagem).';
      console.error(err);
    }
  }

  function registerWebMCP() {
    if (typeof navigator === 'undefined' || !navigator.modelContext || typeof navigator.modelContext.registerTool !== 'function') {
      return;
    }
    try {
      navigator.modelContext.registerTool({
        name: 'search_blues_artists',
        description: 'Busca artistas de blues no acervo com vídeo e no Dicionário do Blues do Internet Blues Stars.',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Nome do artista, banda ou termo de busca.' }
          },
          required: ['query']
        },
        execute: async ({ query }) => {
          const q = normalize(query || '');
          await ensureDictLoaded();
          const videoMatches = state.artists
            .filter(a => normalize(a.name).includes(q) || normalize(a.excerpt).includes(q))
            .slice(0, 10)
            .map(a => ({ name: a.name, slug: a.slug, category: a.category, url: `https://bluesstars.com.br/artistas/${a.slug}.html` }));
          const dictMatches = state.dict
            .filter(d => normalize(d.name).includes(q))
            .slice(0, 10)
            .map(d => ({ name: d.name, slug: d.slug, hasBioPt: Boolean(d.bioPt), discographyCount: (d.discography || []).length }));
          return { totalVideoMatches: videoMatches.length, videoMatches, dictMatches };
        }
      });

      navigator.modelContext.registerTool({
        name: 'get_artist_details',
        description: 'Retorna biografia completa, vídeo e discografia de um artista pelo slug ou nome.',
        inputSchema: {
          type: 'object',
          properties: {
            slug: { type: 'string', description: 'Slug ou nome do artista (ex.: b-b-king, buddy-guy).' }
          },
          required: ['slug']
        },
        execute: async ({ slug }) => {
          await ensureFullArtistsLoaded();
          const key = normalize(slug || '');
          const artist = state.artists.find(a => a.slug === slug || normalize(a.name) === key || normalize(a.name).includes(key));
          if (!artist) return { error: 'Artista não encontrado no acervo com vídeo.' };
          return {
            name: artist.name,
            slug: artist.slug,
            category: artist.category,
            country: artist.country,
            youtubeUrl: artist.youtubeId ? `https://www.youtube.com/watch?v=${artist.youtubeId}` : null,
            pageUrl: `https://bluesstars.com.br/artistas/${artist.slug}.html`,
            bio: artist.bio || artist.excerpt,
            discography: artist.discography || []
          };
        }
      });
    } catch (e) {
      console.warn('WebMCP registration skipped:', e);
    }
  }

  init();
  registerWebMCP();
})();
