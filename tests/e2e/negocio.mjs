/* Pagos en la demostración: se registra uno, y una fecha a medias no se guarda como si no la hubiera */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('negocio', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.nav').waitFor(); await p.goto(URL_ + 'negocio'); await p.getByRole('heading', { level: 1, name: 'Negocio' }).waitFor()
  const caja = p.getByRole('dialog'), rellena = async (imp) => { await caja.getByLabel('Cliente').selectOption({ label: 'Marcos Vidal' }); await caja.getByLabel('Importe en euros').fill(imp) }, guardar = caja.getByRole('button', { name: 'Guardar', exact: true })
  // Una cuota con la fecha de cobro a medio escribir: el formulario no sale
  await p.getByRole('button', { name: 'Apuntar una cuota' }).click(); assert.equal(await guardar.isDisabled(), true); await rellena('73'); await caja.getByLabel('Concepto').fill('Prueba de cuota'); await caja.getByLabel('Cobrada el, si ya lo está').fill('12/1'); await guardar.click(); await p.waitForTimeout(400)
  assert.equal(await caja.count(), 1, 'con la fecha a medias no se guarda'); await caja.getByText('Escríbela así').waitFor()
  await caja.getByLabel('Cobrada el, si ya lo está').fill(''); await guardar.click(); await caja.waitFor({ state: 'detached' }); await p.getByText('73 €').first().waitFor()
  // Un pago: la fecha de hoy ya está puesta y sin fecha no se puede guardar
  await p.getByRole('button', { name: 'Registrar un pago' }).click(); await rellena('41'); await caja.getByLabel('Concepto').fill('Prueba de pago'); const dia = caja.getByLabel('Pagado el'); assert.match(await dia.inputValue(), /^\d{2}\/\d{2}\/\d{4}$/)
  const puesta = await dia.inputValue(); await dia.fill(''); assert.equal(await guardar.isDisabled(), true); await dia.fill(puesta); await foto('pago'); await guardar.click(); await caja.waitFor({ state: 'detached' }); const hechas = p.locator('details.pliega', { hasText: 'Cobradas' }); await hechas.getByText('La última, Marcos Vidal').waitFor(); await hechas.locator('summary').click(); await hechas.getByText('41 €').first().waitFor()
})
await fin()
