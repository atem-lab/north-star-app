// A recording's wave (D-519, docs/specs/media.md §8d): how loud it is along its length as a few whole numbers, 0 to
// 100, the loudest always 100, so a quiet recording's wave is as tall as a loud one's. Pure.
import { PEAKS_MAX } from './limits'

// `values`: the sound itself, or how loud it was moment by moment as it was recorded.
export function waveOf(values: ArrayLike<number>, bars = PEAKS_MAX): number[] {
  const n = Math.min(bars, values.length)
  const out: number[] = []
  let top = 0
  for (let i = 0; i < n; i++) {
    let most = 0
    for (let j = Math.floor((i * values.length) / n); j < Math.floor(((i + 1) * values.length) / n); j++) most = Math.max(most, Math.abs(values[j]))
    out.push(most)
    top = Math.max(top, most)
  }
  return out.map((v) => (top ? Math.round((v / top) * 100) : 0))
}
