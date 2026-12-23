// Teste de teclado: ordem de foco, foco visível, foco não encoberto, armadilhas, link de pular, menu.
// Uso: BASE=http://127.0.0.1:8765 npx playwright test teclado.spec.mjs
import { test, expect } from '@playwright/test';
const BASE = process.env.BASE || 'https://eliascandido.dpdns.org';
const PT = ['/', '/sobre.html', '/lab.html', '/design-system.html', '/404.html',
  '/work/app-anjo.html', '/work/cadim-confeitaria.html', '/work/correios.html', '/work/fiscaliza-sp.html',
  '/work/personas-grupo-primo.html', '/work/sicoob-vgbl.html', '/work/siplac.html', '/work/sitelaccess.html', '/work/sitelpass.html'];
const ROTAS = [...PT, ...PT.filter(r => r !== '/404.html').map(r => '/en' + (r === '/' ? '/' : r.replace('/sobre.html', '/about.html').replace('/ia.html', '/ai.html')))];

async function assentar(page) {
  // a rolagem suave do site ainda corre logo após o foco; mede só depois que parar
  await page.evaluate(() => new Promise(res => { let ult = -1, n = 0, t0 = performance.now();
    const f = () => { const y = scrollY + ':' + scrollX; n = (y === ult) ? n + 1 : 0; ult = y;
      if (n >= 3 || performance.now() - t0 > 1500) res(); else requestAnimationFrame(f); }; f(); }));
}
async function descrever(page) {
  await assentar(page);
  let d = await medir(page);
  // animações de entrada ainda podem estar correndo: confirma uma vez antes de acusar
  if (!d.corpo && (d.encoberto || !d.visivel)) { await page.waitForTimeout(700); await assentar(page); d = await medir(page); }
  return d;
}
async function medir(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body || el === document.documentElement) return { corpo: true };
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const nome = (el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') ? [...el.getAttribute('aria-labelledby').split(' ')].map(i => (document.getElementById(i) || {}).textContent || '').join(' ') : '') || (el.labels && el.labels[0] && el.labels[0].textContent) || el.closest('label')?.textContent || el.textContent || el.getAttribute('title') || (el.querySelector('img[alt]') || {}).alt || el.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const anel = c => (parseFloat(c.outlineWidth) > 0 && c.outlineStyle !== 'none') || (c.boxShadow && c.boxShadow !== 'none');
    const pa = getComputedStyle(el, '::after'), pb = getComputedStyle(el, '::before');
    // link esticado: o anel pode estar no ::after (cartão inteiro), desde que o pseudo exista
    const temAnel = anel(cs) || (pa.content !== 'none' && pa.display !== 'none' && anel(pa)) || (pb.content !== 'none' && pb.display !== 'none' && anel(pb));
    const vx0 = Math.max(r.left, 0), vx1 = Math.min(r.right, innerWidth), vy0 = Math.max(r.top, 0), vy1 = Math.min(r.bottom, innerHeight);
    // ponto no centro da parte visível: só acusa quando o que se vê do elemento está tapado
    const cx = (vx0 + vx1) / 2 - (vx1 <= vx0 ? 0 : 0), cy = (vy0 + vy1) / 2;
    const topo = document.elementFromPoint(cx, cy);
    const encoberto = !!topo && topo !== el && !el.contains(topo) && !topo.contains(el);
    return { tag: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''), nome, temAnel,
      visivel: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight, encoberto, cobertoPor: encoberto ? topo.tagName.toLowerCase() + '.' + String(topo.className).split(' ')[0] : '',
      semNome: !nome, topo: Math.round(r.top) };
  });
}

for (const w of [1280, 390]) {
  for (const rota of ROTAS) {
    test(`teclado ${rota} @${w}`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: 800 } });
      const page = await ctx.newPage();
      await page.goto(BASE + rota, { waitUntil: 'networkidle' });
      const problemas = [];
      const vistos = new Set();
      let primeiro = null, voltou = false;
      for (let i = 0; i < 250; i++) {
        await page.keyboard.press('Tab');
                const d = await descrever(page);
        if (d.corpo) { if (i > 3) { voltou = true; break; } continue; }
        if (!primeiro) primeiro = d;
        const chave = d.tag + '|' + d.nome;
        if (vistos.has(chave) && vistos.size > 3 && i > 3) { /* possível repetição legítima */ }
        vistos.add(chave);
        if (!d.temAnel) problemas.push(`sem indicador de foco: ${chave}`);
        if (!d.visivel) problemas.push(`foco fora da tela: ${chave}`);
        if (d.encoberto) problemas.push(`foco encoberto por ${d.cobertoPor}: ${chave}`);
        if (d.semNome) problemas.push(`foco sem nome: ${d.tag}`);
      }
      // armadilha: o foco precisa sair da página (volta ao corpo/barra do navegador) dentro do limite
      if (!voltou && vistos.size >= 245) problemas.push('possível armadilha de foco (250 tabs sem sair)');
      // elementos clicáveis que o teclado não alcança
      const orfaos = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => {
        if (getComputedStyle(e).cursor !== 'pointer') return false;
        const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
        if (e.closest('[aria-hidden="true"]')) return false;
        if (e.closest('a[href],button,input,select,textarea,summary,[tabindex],label,[role=button],[role=tab],[role=link]')) return false;
        if (e.querySelector('a[href],button,input,select,textarea,[tabindex]')) return false;
        return true;
      }).slice(0, 5).map(e => e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0] + ':' + (e.textContent || '').trim().slice(0, 25)));
      if (orfaos.length) problemas.push('clicável sem teclado: ' + orfaos.join(' ; '));
      // link de pular para o conteúdo
      if (!primeiro || !/pular|skip|conte/i.test(primeiro.nome)) problemas.push('primeiro foco não é um link de pular para o conteúdo: ' + (primeiro && primeiro.nome));
      await ctx.close();
      expect(problemas.slice(0, 12), problemas.length + ' problema(s) de teclado').toEqual([]);
    });
  }
}

test('menu móvel: abre e fecha por teclado, Esc devolve o foco', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const btn = page.locator('.menu-btn');
  await btn.focus();
  await page.keyboard.press('Enter');
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  const dentro = await page.evaluate(() => !!document.activeElement.closest('nav,.menu,.top'));
  expect(dentro, 'o foco vai para dentro do menu aberto').toBe(true);
  await page.keyboard.press('Escape');
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  const volta = await page.evaluate(() => document.activeElement.classList.contains('menu-btn'));
  expect(volta, 'Esc devolve o foco ao botão do menu').toBe(true);
  await ctx.close();
});
