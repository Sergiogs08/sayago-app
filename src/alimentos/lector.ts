import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import motor from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { codigoValido } from '../dominio/catalogo.ts'

/** Lector de códigos de barras (ZXing, MIT). Va en la propia app: en iPhone el navegador no trae ninguno. La imagen no sale del móvil. */
export const preparaLector = async () => { await prepareZXingModule({ overrides: { locateFile: (f: string, p: string) => f.endsWith('.wasm') ? motor : p + f }, fireImmediately: true }) }
/** El código que se ve, si se ve entero y sus dígitos cuadran */
export async function lee(que: ImageData | Blob, aFondo = false): Promise<string | null> {
  const rs = await readBarcodes(que, { formats: ['EAN13', 'EAN8', 'UPCA'], tryHarder: aFondo, tryRotate: true, tryInvert: false, tryDownscale: true, maxNumberOfSymbols: 1 })
  const t = rs.find((r) => r.isValid)?.text.replace(/\D/g, '') ?? ''; return codigoValido(t) ? t : null
}
