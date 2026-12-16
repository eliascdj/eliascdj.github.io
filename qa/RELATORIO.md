# Relatório de QA visual · 16/12/2026

Versão anterior preservada na tag `antes-da-auditoria-2026-12-16` (commit `2ffbbeb`). Para comparar: `git diff antes-da-auditoria-2026-12-16 HEAD -- assets`.

## O que foi medido e como

- **Varredura automática** (`qa/audit.js`): 28 páginas (PT, EN, 404 e a página interna de QA) em 16 larguras (320, 360, 375, 390, 430, 480, 640, 768, 820, 853, 1024, 1280, 1366, 1440, 1920, 2560), 448 renderizações. Checa rolagem horizontal, elementos fora da viewport, conteúdo cortado por `overflow`, texto a menos de 12 px da borda de cartão, imagens quebradas ou deformadas, contraste de texto sobre fundo sólido (WCAG AA), alvos menores que 24 px, botões e links sem nome, variáveis CSS sem definição.
- **Links e arquivos internos**: 276 URLs internas respondem com sucesso (HEAD).
- **Inspeção visual** em tela: home (desktop e 320/390 px), FiscalizaSP (desktop e celular), Lab, Design System, página de QA, cabeçalho em 320 px.
- Zoom de 125, 150 e 200% foi coberto pelas larguras equivalentes (1024, 853 e 640 px), não por zoom real do navegador.

## Problemas encontrados e causas

| # | Problema | Causa raiz | Correção |
|---|---|---|---|
| 1 | Cartões Desafio/Decisão/Entrega, regras, decisões e métricas com texto colado na borda | `depth.css` deu borda, fundo e raio a esses blocos, mas nenhum `padding`. Foi uma camada de aparência colocada por cima de componentes que nunca foram cartões | Sistema único de cartões (3 tamanhos) em `depth.css`, lendo tokens |
| 2 | Duas escalas de espaço convivendo | `--s-*` (razão 1,5: 4, 8, 12, 16, 24, 32, 48, 72, 112, 160) em 356 usos, e `--sp-*` (4 px) em 34 usos | `--s-*` agora é apelido de `--sp-*`: uma escala só. Valores de 72 e 112 px viraram 64 e 96 |
| 3 | Cabeçalho quebrava em duas linhas em 320 px e entre 1001 e 1200 px (altura de 79 a 155 px) | `flex-wrap:wrap` na barra e ponto de quebra do menu (1000 px) menor que a largura real do menu (cerca de 1200 px) | Barra sem quebra, marca fluida, menu recolhido até 1200 px (CSS e JS) |
| 4 | Link da marca com 21 px de altura | `inline` sem altura mínima | `min-height:44px` |
| 5 | Campos do Lab com contorno de 1,8:1 contra o fundo (WCAG 1.4.11 pede 3:1) | `--input-border:#3A3F41` e `--line` usados em campos | `--input-border:#66706D` (3,4:1 ou mais nas superfícies do site) e foco com anel de 2 px |
| 6 | Cadim: pontos de destaque cortados no topo da imagem; legendas de poses vazando em 320 px; aviso em pílula com texto encostando na curva ao quebrar linha | `overflow:hidden` no contêiner dos pontos; grade de 4 colunas fixa; raio de 999 px em texto de 2 linhas | `overflow:visible` com raio na imagem; 2 colunas até 420 px; raio menor até 560 px |
| 7 | Raios inconsistentes entre cartões e superfícies aninhadas | `--radius` (12 px) misturado com `--card-radius` (24 px) | Tokens `--r-card`, `--r-card-compact`, `--r-card-feature`, `--r-nested` |
| 8 | Design System sem a seção de espaço | Documentava cor, movimento e botões, não espaço nem cartões | Nova seção "Espaço e cartões" (PT e EN) |

## Tokens novos (`assets/css/tokens.css`, camada semântica)

`--pad-badge`, `--pad-chip`, `--pad-btn-sm`, `--pad-btn`, `--pad-cta`, `--pad-menu`, `--pad-modal`, `--pad-card-compact` (20), `--pad-card` (32; 24 no celular), `--pad-card-feature` (48; 32 no celular), `--gap-card`, `--gap-col`, `--gap-component`, `--space-section`, `--space-editorial`, `--space-title-desc`, `--space-para`, `--space-icon-text`, `--space-nav`, `--container-margin`, `--r-card`, `--r-card-compact`, `--r-card-feature`, `--r-nested`, `--t-card-label` (13 a 15 px), `--t-card-body` (18 a 24 px), `--t-card-title`. Também `--space-1` a `--space-40` com os nomes do pedido (4 a 160 px).

Nem todos os tokens de padding de botão e menu estão ligados aos componentes existentes: os botões já usam a escala de alturas `--btn-*` e foram deixados como estão.

## Resultado final

Última varredura: **0 achados** em 448 renderizações. Estado anterior (antes das correções de cabeçalho e Cadim): 4 tipos de achado, em até 135 renderizações cada.

## Limitações (sem maquiagem)

- O contraste automático só cobre texto sobre fundo sólido. Texto sobre imagem, gradiente e efeitos de luz não foi medido e precisa de olho humano.
- O teste de Playwright com axe-core (`qa/integrity.spec.mjs`) está escrito, mas **não foi executado**: exige instalar `@playwright/test`, `@axe-core/playwright` e um navegador. Por isso não há resultado de axe, de regressão visual por imagem nem de navegação por teclado com leitor de tela. As imagens de referência de regressão visual não existem ainda: precisam ser geradas uma vez com `npm run baseline` e aprovadas por uma pessoa.
- Não houve teste em Safari nem Firefox, nem em aparelho físico. Só no navegador do painel (Chromium).
- A revisão visual foi amostral (páginas listadas acima). As outras páginas foram checadas apenas pelas medições.
- Heurísticas de Nielsen e princípios de design: não foi feita uma avaliação formal documentada nesta rodada. Os achados acima vieram de medição e de inspeção, não de uma matriz de severidade.
- Motion: não foi alterado. A revisão de movimento (item 23 do pedido) ficou para uma etapa seguinte, de propósito, depois da correção estrutural.
- Cache: os arquivos CSS não têm versão no nome. Quem abriu o site nos últimos minutos antes da publicação pode ver o CSS antigo por até cerca de 10 minutos.

## Como repetir

1. `python -m http.server 8765` na raiz do site.
2. Abrir `/qa/index.html` (cartões e imagens em situações extremas) e rodar `ECAudit.run(document, window)` no console, ou usar `qa/integrity.spec.mjs`.
