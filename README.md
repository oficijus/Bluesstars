# Internet Blues Stars (`bluesstars.com.br`)

Portal e enciclopédia moderna dedicada ao universo do Blues — reconstruído a partir do acervo histórico pioneiro brasileiro criado por **Nelson Prado Junior** (banda **Dr. Blues**) em homenagem ao Prof. **Newton Prado**.

## Recursos

- **174 artistas catalogados** (144 internacionais, 27 brasileiros e 3 argentinos)
- **173 vídeos do YouTube** integrados com miniaturas e player responsivo `16:9`
- **174 páginas HTML individuais** otimizadas para SEO (Open Graph, Twitter Cards e Schema.org)
- **102 arquivos históricos da Bibliografia (`Biblio`)** preservados em UTF-8
- **Página especial da banda Dr. Blues** (`dr-blues.html`) com histórico em português e inglês
- **Busca instantânea** por nome, origem ou biografia, com atalho `/` ou `Ctrl+K`
- **Filtros** por categoria (`Todos`, `Internacional`, `Brasil`, `Argentina`) e barra alfabética `A–Z`
- **`sitemap.xml` (176 URLs)**, **`robots.txt`** e **`favicon.svg`** prontos para produção

## Estrutura

```text
├── index.html          # Página principal do portal
├── dr-blues.html       # Especial da banda Dr. Blues
├── artistas/           # 174 páginas HTML individuais (SEO)
├── css/style.css       # Design system responsivo (dark + âmbar/dourado)
├── js/app.js           # Busca, filtros, modal e navegação
├── data/               # Catálogo em JSON (artists.json, biblio.json, drblues.json, meta.json)
├── favicon.svg         # Ícone do portal
├── sitemap.xml         # Mapa do site para buscadores
└── robots.txt          # Diretivas de indexação
```

## Como executar localmente

```bash
npx serve .
```

Abra `http://localhost:3000` no navegador.

## Publicação

Site 100% estático (HTML5, CSS3 e JavaScript ES6), pronto para hospedagem em **GitHub Pages**, **Vercel**, **Netlify** ou qualquer `public_html`.

- **Domínio:** https://bluesstars.com.br/
- **Contato:** contato@bluesstars.com.br
