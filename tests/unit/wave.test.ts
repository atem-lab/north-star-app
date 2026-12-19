import { describe, expect, it } from 'vitest'
import { waveOf } from '../../src/model/wave'
import { clock } from '../../src/model/words'
import { refusal, typeOfFile } from '../../src/data/documents'

describe('a recording (D-519)', () => {
  it('its wave: the loudest 100, every part heard, never more bars than asked', () => {
    expect(waveOf([0, 0.1, -0.5, 0.2], 2)).toEqual([20, 100])
    expect(waveOf(new Float32Array(1000).fill(0.01))).toHaveLength(200)
    expect(waveOf([0, 0, 0])).toEqual([0, 0, 0])
    expect(waveOf([])).toEqual([])
  })
  it('its length, said', () => expect([0, 7.4, 245, 3750].map(clock)).toEqual(['0:00', '0:07', '4:05', '1:02:30']))
  it('the files taken, and up to how much', () => {
    expect(typeOfFile({ name: 'Interview.M4A', type: 'audio/x-m4a' })).toBe('audio/mp4')
    expect(typeOfFile({ name: 'note.webm', type: 'audio/webm;codecs=opus' })).toBe('audio/webm')
    expect(typeOfFile({ name: 'clip.webm', type: 'video/webm' })).toBeNull()
    expect(typeOfFile({ name: 'clip.mp4', type: 'video/mp4' })).toBeNull()
    const big = (mb: number, name: string, type: string) => ({ name, type, size: mb * 1024 * 1024 }) as File
    expect(refusal(big(30, 'a.mp3', 'audio/mpeg'))).toBeNull()
    expect(refusal(big(51, 'a.mp3', 'audio/mpeg'))).toBe('over 50 MB')
    expect(refusal(big(30, 'a.pdf', 'application/pdf'))).toBe('over 10 MB')
  })
})
