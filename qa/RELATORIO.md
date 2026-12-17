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

## Testes com Playwright e axe-core (executados em 16/12/2026, Chromium, servidor local)

- **Integridade**: 378 testes (27 rotas x 14 larguras: 320, 360, 375, 390, 430, 480, 768, 820, 1024, 1280, 1366, 1440, 1920, 2560). Todos passaram: sem rolagem horizontal, sem texto encostado ou cortado, sem imagem quebrada ou deformada, sem erro de console, sem requisição falhada, sem variável CSS indefinida.
- **Reflow** equivalente a zoom de 125, 150 e 200% (1024, 853 e 640 px) em três páginas: passou.
- **Acessibilidade (axe-core, WCAG 2.0 a 2.2 AA)**: 27 páginas. Na primeira rodada, as 27 falharam em 1 regra (`label-content-name-mismatch`: o link "EN" tinha o nome acessível "Mudar para inglês", sem a sigla visível), e as 2 páginas do Cadim em mais 11 nós (links do índice e pontos de destaque). Corrigido, e o resultado final é **27 de 27 sem violações**.
- **Regressão visual**: 21 imagens de referência geradas (7 rotas x 390, 768 e 1440 px) e uma segunda execução passou. Isso só prova que a página é estável na mesma máquina. As imagens ocupam 43 MB e dependem do sistema operacional, então não foram para o repositório (`qa/.gitignore`). Para gerar de novo: `npm run baseline`.
- Dois erros do próprio teste foram corrigidos no caminho: o servidor local de uma conexão só recusava requisições e simulava imagens quebradas, e o teste de imagem não esperava a decodificação.

## Teste de teclado (executado em 16/12/2026, Chromium, servidor local)

`qa/teclado.spec.mjs`: 55 testes passaram (27 páginas x 1280 e 390 px, mais o menu móvel). Em cada página o teste aperta Tab até 250 vezes e confere:

- o primeiro foco é o link "Pular para o conteúdo";
- todo elemento focado tem indicador visível (contorno ou sombra, inclusive o anel esticado de cartões inteiros, que fica no `::after`);
- nenhum elemento focado fica fora da tela, nem com a parte visível tapada pelo cabeçalho fixo (WCAG 2.4.11);
- todo elemento focado tem nome acessível (aria-label, rótulo, texto, title ou alt de imagem interna);
- o foco não prende (sem armadilha) e nada com cursor de clique fica sem acesso por teclado;
- no celular, Enter abre o menu, o foco entra nele e Esc fecha e devolve o foco ao botão.

Primeiras rodadas falharam por defeitos do **teste**, não do site, e foram corrigidos: medição feita no meio da rolagem suave do site, nome acessível calculado só pelo texto (ignorava `alt` de imagem e `<label>`), CTA decorativo com `aria-hidden` dentro de cartão com link esticado contado como "clicável sem teclado", e miniaturas de 860 a 1000 px de altura, maiores que a tela, acusadas por terem o topo sob o cabeçalho (o que importa é a parte visível). Nenhum ajuste de CSS ou HTML do site foi necessário.

Limites: isso automatiza a parte mecânica. **Não** avalia se a ordem de foco faz sentido para quem lê, nem o que um leitor de tela anuncia (NVDA, VoiceOver, TalkBack). Também não cobre a caixa de ampliação das imagens por teclado, só que seus botões de abertura são alcançáveis. A busca (Ctrl K) foi removida do site em 17/12/2026, a pedido, e não faz mais parte do teste.

## Limitações (sem maquiagem)

- O axe-core detecta só parte dos problemas de acessibilidade. Leitor de tela e a lógica da ordem de foco (só a parte mecânica do teclado foi testada, ver seção acima) **não** foram avaliados por pessoa.
- O contraste do `audit.js` só cobre texto sobre fundo sólido. Texto sobre imagem, gradiente e efeitos de luz precisa de olho humano. O axe também não resolve esses casos.
- Só Chromium. Não houve teste em Safari, Firefox nem em aparelho físico.
- A revisão visual foi amostral (home, FiscalizaSP, Lab, Design System, página de QA e cabeçalho em 320 px). As outras páginas foram checadas por medição e pelos testes.
- Heurísticas de Nielsen e princípios de design: não foi feita avaliação formal documentada. Os achados vieram de medição e inspeção.
- Motion: não foi alterado nesta rodada, de propósito.
- Os testes rodaram contra o servidor local. Rode `npm test` (aponta para o site no ar) depois que o cache de CSS expirar.
- Cache: os arquivos CSS não têm versão no nome. Quem abriu o site pouco antes da publicação pode ver o CSS antigo por até cerca de 10 minutos.

## Como repetir

1. `cd qa && npm install && npx playwright install chromium`
2. `npm test` (site no ar) ou, com um servidor local que aceite várias conexões em `127.0.0.1:8765`, `BASE=http://127.0.0.1:8765 npx playwright test`.
3. `/qa/index.html` mostra os componentes em casos extremos; `ECAudit.run(document, window)` no console roda a mesma auditoria numa página só.
