export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  // 1) copiar cupón de promo
  const promoCopy = await page.locator('[data-promo]').first().getAttribute('data-promo');
  await page.locator('[data-copy]').first().click();
  await page.waitForTimeout(300);
  const toastText = await page.locator('#toastWrap').innerText();

  // 2) categorías del blog
  const cats = await page.locator('[data-blog-cat]').allInnerTexts();
  const target = cats.find(c => c !== 'Todas') || 'Todas';
  await page.locator(`[data-blog-cat="${target}"]`).click();
  await page.waitForTimeout(200);
  const activeCat = await page.locator('[data-blog-cat].on').innerText();

  // 3) usar promo -> abre modal de cita con el cupón
  await page.locator('[data-promo]').first().click();
  await page.waitForTimeout(400);
  const couponInModal = await page.locator('#apCoupon').inputValue();
  const modalOpen = await page.locator('#apptModal.open').count();
  await page.locator('#apptModal [data-close="apptModal"]').click();

  return { promoCopy, toastText, activeCat, couponInModal, modalOpen, errors };
}
