// Teste de integridade visual, responsivo e de acessibilidade (Playwright + axe-core).
// Não foi executado nesta sessão: depende de instalar @playwright/test, @axe-core/playwright e os navegadores.
//   cd qa && npm install && npx playwright install chromium
//   npx playwright test integrity.spec.mjs            # roda contra https://eliascandido.dpdns.org
//   BASE=http://localhost:8765 npx playwright test    # roda contra o servidor local
//   npx playwright test --update-snapshots            # (re)gera as referências de regressão visual
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

const BASE = process.env.BASE || 'https://eliascandido.dpdns.org';
const audit = readFileSync(new URL('./audit.js', import.meta.url), 'utf8');

const ROTAS = ['/', '/sobre.html', '/lab.html', '/design-system.html', '/404.html', '/ia.html', '/en/ai.html',
  '/work/app-anjo.html', '/work/cadim-confeitaria.html', '/work/correios.html', '/work/fiscaliza-sp.html',
  '/work/personas-grupo-primo.html', '/work/sicoob-vgbl.html', '/work/siplac.html', '/work/sitelaccess.html', '/work/sitelpass.html',
  '/en/', '/en/about.html', '/en/lab.html', '/en/design-system.html',
  '/en/work/app-anjo.html', '/en/work/cadim-confeitaria.html', '/en/work/correios.html', '/en/work/fiscaliza-sp.html',
  '/en/work/personas-grupo-primo.html', '/en/work/sicoob-vgbl.html', '/en/work/siplac.html', '/en/work/sitelaccess.html', '/en/work/sitelpass.html'];
const LARGURAS = [320, 360, 375, 390, 430, 480, 768, 820, 1024, 1280, 1366, 1440, 1920, 2560];
// regressão visual só em larguras-chave, para o conjunto de referências não explodir
const LARGURAS_VISUAIS = [390, 768, 1440];

async function abrir(page, rota, largura, extra = {}) {
  await page.setViewportSize({ width: largura, height: 900 });
  const erros = [];
  page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  page.on('pageerror', e => erros.push(String(e)));
  page.on('requestfailed', r => erros.push('requisição falhou: ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
  await page.emulateMedia({ reducedMotion: extra.reducedMotion || 'reduce' });
  const resp = await page.goto(BASE + rota, { waitUntil: 'networkidle' });
  await page.evaluate(() => { document.querySelectorAll('.rv').forEach(e => e.classList.add('in')); document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'); });
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
  return { resp, erros };
}

for (const rota of ROTAS) {
  for (const w of LARGURAS) {
    test(`integridade ${rota} @${w}`, async ({ page }) => {
      const { resp, erros } = await abrir(page, rota, w);
      if (rota !== '/404.html') expect(resp.status(), 'status HTTP').toBeLessThan(400);
      await page.addScriptTag({ content: audit });
      const achados = await page.evaluate(() => window.ECAudit.run(document, window));
      // exceções legítimas conhecidas e documentadas em qa/audit.js: carrosséis (overflow-x:auto) e [data-qa-ignore]
      expect(achados, JSON.stringify(achados, null, 1)).toEqual([]);
      const vars = await page.evaluate(() => window.ECAudit.varsAusentes(document));
      // variáveis definidas por JS/inline por elemento e usadas com fallback
      const permitidas = ['--case-h', '--d', '--x', '--y', '--w', '--run', '--px', '--py'];
      expect(vars.filter(v => !permitidas.includes(v)), 'variáveis CSS sem definição').toEqual([]);
      const visiveis = await page.evaluate(() => [...document.querySelectorAll('[hidden]')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.tagName + '#' + e.id + '.' + e.className));
      expect(visiveis, 'elementos com hidden que continuam visíveis').toEqual([]);
      expect(erros, 'erros de console').toEqual([]);
    });
  }
}

for (const rota of ROTAS) {
  test(`acessibilidade (axe, WCAG 2.2 AA) ${rota}`, async ({ page }) => {
    await abrir(page, rota, 1280);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map(v => `${v.id}: ${v.nodes.length}`), 'axe é só parte da auditoria: complementar com teclado e leitor de tela').toEqual([]);
  });
}

for (const zoom of [1.25, 1.5, 2]) {
  test(`reflow com zoom ${zoom * 100}% (equivale a ${Math.round(1280 / zoom)} px de largura)`, async ({ page }) => {
    for (const rota of ['/', '/work/fiscaliza-sp.html', '/lab.html']) {
      await abrir(page, rota, Math.round(1280 / zoom));
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(sobra, `${rota}: rolagem horizontal`).toBeLessThanOrEqual(1);
    }
  });
}

for (const rota of ['/', '/work/fiscaliza-sp.html', '/work/cadim-confeitaria.html', '/lab.html', '/design-system.html', '/sobre.html', '/qa/index.html']) {
  for (const w of LARGURAS_VISUAIS) {
    // referência: Chromium, pt-BR/en conforme a rota, tema escuro, movimento reduzido, rede ociosa
    test(`regressão visual ${rota} @${w}`, async ({ page }) => {
      await abrir(page, rota, w);
      await expect(page).toHaveScreenshot(`${rota.replace(/[^\w]+/g, '_')}_${w}.png`, { fullPage: true, maxDiffPixelRatio: 0.002, animations: 'disabled' });
    });
  }
}
