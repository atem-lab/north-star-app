// Which links can be live (D-518, docs/specs/media.md §8c): a site whose answer let it be framed (`frameable`,
// functions/src/link.ts), or a known embed, whatever its own page answers. Only `https`, and never our own app: framed
// with its own origin's storage it could reach this page.
import type { Doc } from '../data/documents'

// The known embeds, by their pages' addresses; the address each is framed by is embedAddress.ts' (it comes with the
// live frame, later). tests/unit/embeds.test.ts holds the two together.
const KNOWN =
  /^https:\/\/((www\.)?figma\.com\/(file|design|board|proto|slides|deck)\/|miro\.com\/app\/board\/|docs\.google\.com\/(document|spreadsheets|presentation)\/d\/|codepen\.io\/(team\/)?[^/]+\/pen\/|my\.spline\.design\/|[\w-]+\.typeform\.com\/to\/)[^/?#]/i
// A video by its link (D-519, §8d): YouTube, Vimeo and Loom, in their own players.
const VIDEO =
  /^https:\/\/(((www|m)\.)?youtube\.com\/(watch\?([^#]*&)?v=|shorts\/|live\/|embed\/)[\w-]{6}|youtu\.be\/[\w-]{6}|(www\.)?vimeo\.com\/\d|player\.vimeo\.com\/video\/\d|(www\.)?loom\.com\/(share|embed)\/[\w-]*[0-9a-f]{32})/i
export const isVideo = (url: string | undefined) => !!url && VIDEO.test(url)
export const isEmbed = (url: string | undefined) => !!url && (KNOWN.test(url) || VIDEO.test(url))

// What a known tool is called on its card when its page gave no picture (D-532): its maker's word for the thing.
const TOOLS: [RegExp, string][] = [
  [/^https:\/\/(www\.)?figma\.com\//i, 'Figma'],
  [/^https:\/\/miro\.com\//i, 'Miro board'],
  [/^https:\/\/docs\.google\.com\/document\//i, 'Google Doc'],
  [/^https:\/\/docs\.google\.com\/spreadsheets\//i, 'Google Sheet'],
  [/^https:\/\/docs\.google\.com\/presentation\//i, 'Google Slides'],
  [/^https:\/\/codepen\.io\//i, 'CodePen'],
  [/^https:\/\/my\.spline\.design\//i, 'Spline'],
  [/^https:\/\/[\w-]+\.typeform\.com\//i, 'Typeform'],
]
export const toolName = (url: string | undefined) => (url && KNOWN.test(url) ? (TOOLS.find(([re]) => re.test(url))?.[1] ?? null) : null)

const OURS = /^https:\/\/north-star\.atem-lab\.com([:/?#]|$)/i
export function canBeLive(d: Pick<Doc, 'kind' | 'url' | 'frameable'>, own = typeof location === 'undefined' ? '' : location.origin) {
  if (d.kind !== 'link' || !d.url || !/^https:\/\//i.test(d.url) || OURS.test(d.url)) return false
  try {
    return new URL(d.url).origin !== own && (!!d.frameable || isEmbed(d.url))
  } catch {
    return false
  }
}
