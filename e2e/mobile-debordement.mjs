// Controle de l'affichage sur telephone (390 px) : parcourt les ecrans et signale tout contenu qui depasse de la largeur.
// Usage (pile de developpement demarree, navigateur sur l'hote) :
//   UI_PASSWORD='<mot de passe du compte>' [UI_APP=http://localhost:4200] [UI_USER=admin.test] [UI_CHROME=<chemin de chrome>] \
//   [UI_PERSONNE_ID=<uuid>] [UI_DOSSIER_ID=<uuid>] node mobile-debordement.mjs
// Sortie : une ligne par ecran ; code de sortie 1 si un ecran deborde. Captures dans out/mobile-*.png.
import { chromium } from 'playwright';

const APP = process.env.UI_APP || 'http://localhost:4200';
const USER = process.env.UI_USER || 'admin.test';
const PW = process.env.UI_PASSWORD;
if (!PW) { console.error('UI_PASSWORD manquant'); process.exit(2); }

const ROUTES = ['/verification', '/registre-officiel', '/tableau-de-bord', '/personnes', '/personnes/recherche', '/personnes/nouveau',
  '/dossiers', '/validation', '/rapports', '/etats-trimestriels', '/documents', '/audit', '/referentiels',
  '/referentiels/zones-geographiques', '/referentiels/categories-infraction', '/administration'];
if (process.env.UI_PERSONNE_ID) ROUTES.push(`/personnes/${process.env.UI_PERSONNE_ID}`, `/verification/personnes/${process.env.UI_PERSONNE_ID}`);
if (process.env.UI_DOSSIER_ID) ROUTES.push(`/dossiers/${process.env.UI_DOSSIER_ID}`);

const navigateur = await chromium.launch(process.env.UI_CHROME ? { executablePath: process.env.UI_CHROME } : {});
const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'fr-FR' });
const page = await ctx.newPage();
await page.goto(APP);
await page.waitForSelector('#username', { timeout: 60000 });
await page.fill('#username', USER); await page.fill('#password', PW); await page.click('#kc-login');
await page.locator('app-topbar').waitFor({ timeout: 60000 });
await page.waitForTimeout(1500);

// Les panneaux lateraux (drawer) fermes sont ranges hors ecran a dessein : ils ne comptent pas.
// Ce qui compte : la zone de contenu ne doit pas pouvoir defiler sur le cote (hors tableaux qui defilent dans leur cadre).
const mesure = () => page.evaluate(() => {
  const c = document.querySelector('.app-shell__content');
  const fautifs = [];
  c.querySelectorAll('*').forEach((e) => {
    const b = e.getBoundingClientRect();
    if (b.width > 0 && b.height > 0 && b.right > innerWidth + 2 && getComputedStyle(e).position !== 'fixed' &&
        !e.closest('.mat-mdc-tab-header, .mat-mdc-tab-body:not(.mat-mdc-tab-body-active), table, [class*="table"], [class*="tableau"], [class*="drawer"]') && fautifs.length < 4) {
      fautifs.push(`${e.tagName.toLowerCase()}.${(e.className || '').toString().split(' ')[0]} (droite ${Math.round(b.right)} px)`);
    }
  });
  return { deborde: document.documentElement.scrollWidth > innerWidth + 2 || c.scrollWidth > c.clientWidth + 2, fautifs };
});

let echecs = 0;
for (const [i, route] of ROUTES.entries()) {
  await page.goto(APP + route);
  await page.waitForLoadState('load');
  await page.waitForTimeout(1800);
  const m = await mesure();
  const ko = m.deborde || m.fautifs.length > 0;
  if (ko) echecs++;
  await page.screenshot({ path: `out/mobile-${String(i + 1).padStart(2, '0')}${route.replace(/[^a-z0-9]+/gi, '-')}.png` });
  console.log(`${ko ? 'ECHEC ' : 'OK    '} ${route}${ko ? ' : ' + m.fautifs.join(' ; ') : ''}`);
}
await navigateur.close();
console.log(echecs === 0 ? '\nAUCUN DEBORDEMENT' : `\n${echecs} ECRAN(S) QUI DEBORDENT`);
process.exit(echecs === 0 ? 0 : 1);
