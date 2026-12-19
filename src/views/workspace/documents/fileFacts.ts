// What an image, a PDF or a recording says about itself before it goes up (D-425): its size in px, its pages, and a small picture
// for the list's sheets and rows (a thumbnail, webp). Worked out in the browser; a file it can't read goes up without
// them (its sheet shows its kind instead).
import type { FileFacts } from '../../../data/documents'
import { openPdf, drawPage } from './pdf'
import { waveOf } from '../../../model/wave'

const THUMB_W = 480 // tokens-ok: a thumbnail's width in image px, enough for a sheet on a sharp screen

const toBlob = (canvas: HTMLCanvasElement) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/webp', 0.82))

function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  return new Promise((ok, no) => {
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = () => no(new Error('not an image'))
    img.src = url
  }).finally(() => URL.revokeObjectURL(url)) as Promise<HTMLImageElement>
}

async function imageFacts(file: File): Promise<FileFacts> {
  const img = await loadImage(file)
  const [w, h] = [img.naturalWidth, img.naturalHeight]
  if (!w || !h) return {}
  const k = Math.min(1, THUMB_W / w)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * k))
  canvas.height = Math.max(1, Math.round(h * k))
  canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
  const thumb = await toBlob(canvas)
  return { width: w, height: h, ...(thumb && { thumb }) }
}

async function pdfFacts(file: File): Promise<FileFacts> {
  const pdf = await openPdf(await file.arrayBuffer())
  try {
    const { canvas } = await drawPage(pdf, 1, THUMB_W / (window.devicePixelRatio || 1))
    const thumb = await toBlob(canvas)
    return { pages: pdf.numPages, ...(thumb && { thumb }) }
  } finally {
    void pdf.loadingTask.destroy()
  }
}

// A recording's length and its wave (D-519). Reading its sound whole takes memory by its length (an hour, 230 MB at
// this rate, some seconds), so a longer one gets no wave; one the browser can't read goes up with neither.
const WAVE_HZ = 8000 // tokens-ok: the lowest rate a browser reads sound at, plenty for a wave's bars
const WAVE_SECONDS = 3700 // tokens-ok: the longest read for its wave, an hour and a little

const lengthOfSound = (file: Blob) =>
  new Promise<number | undefined>((ok) => {
    const url = URL.createObjectURL(file)
    const el = new Audio()
    const done = (s?: number) => (URL.revokeObjectURL(url), (el.src = ''), ok(s && Number.isFinite(s) ? s : undefined))
    el.preload = 'metadata'
    el.onloadedmetadata = () => done(el.duration)
    el.onerror = () => done()
    el.src = url
  })

async function soundFacts(file: File): Promise<FileFacts> {
  const said = await lengthOfSound(file)
  if (said && said > WAVE_SECONDS) return { duration: said }
  try {
    const sound = await new OfflineAudioContext(1, 1, WAVE_HZ).decodeAudioData(await file.arrayBuffer())
    return { duration: sound.duration, peaks: waveOf(sound.getChannelData(0)) }
  } catch {
    return { duration: said }
  }
}

export async function fileFacts(file: File, type: string): Promise<FileFacts> {
  try {
    if (type.startsWith('audio/')) return await soundFacts(file)
    return type === 'application/pdf' ? await pdfFacts(file) : await imageFacts(file)
  } catch {
    return {}
  }
}
