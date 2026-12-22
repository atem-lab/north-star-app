// What an image, a PDF or a recording says about itself before it goes up (D-425): its size in px, its pages, and a small picture
// for the list's sheets and rows (a thumbnail, webp). Worked out in the browser; a file it can't read goes up without
// them (its sheet shows its kind instead).
import type { FileFacts } from '../../../data/documents'
import { openPdf, drawPage } from './pdf'
import { waveOf } from '../../../model/wave'
import { SHOT_BYTES_MAX, SHOT_SIDE_MAX } from '../../../model/shots'
import type { OwnShot } from '../../../data/shots'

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
    // Its first page's shape (D-534 step 4): the piece on the canvas takes it, as a picture's does.
    return { pages: pdf.numPages, width: canvas.width, height: canvas.height, ...(thumb && { thumb }) }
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

// A screenshot of one's own as a site's picture (D-526): no wider than the server's own pictures, cut at the tallest kept,
// and small enough to send. Safari writes no webp, so a jpeg then.
const SHOT_W = 1440 // tokens-ok: the width a site is drawn at (functions-browser/src/draw.ts)
const SHOT_THUMB = { w: 720, h: 450 } // tokens-ok: as the server's
const WAYS = [['image/webp', 0.82], ['image/jpeg', 0.82], ['image/jpeg', 0.5]] as const // tokens-ok: how finely a picture is written
async function written(img: HTMLImageElement, w: number, h: number, k: number): Promise<string> {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(img, 0, 0, img.naturalWidth * k, img.naturalHeight * k)
  for (const [type, fine] of WAYS) {
    const b = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, fine))
    if (b && b.type === type && b.size <= SHOT_BYTES_MAX) return base64(await b.arrayBuffer())
  }
  throw new Error('That picture is too big to keep.')
}
function base64(bytes: ArrayBuffer) {
  const b = new Uint8Array(bytes)
  let s = ''
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192))
  return btoa(s)
}
export async function shotOf(file: File): Promise<OwnShot> {
  const img = await loadImage(file).catch(() => Promise.reject(new Error('That file isn’t a picture.')))
  const k = Math.min(1, SHOT_W / img.naturalWidth)
  const width = Math.max(1, Math.round(img.naturalWidth * k))
  const height = Math.max(1, Math.min(SHOT_SIDE_MAX, Math.round(img.naturalHeight * k)))
  const small = Math.min(1, SHOT_THUMB.w / width)
  return {
    picture: await written(img, width, height, k),
    thumb: await written(img, Math.max(1, Math.round(width * small)), Math.max(1, Math.min(SHOT_THUMB.h, Math.round(height * small))), k * small),
    width,
    height,
  }
}
