// A competitor's pricing page as it looked on two days (D-524): `a` in March, `b` now. Drawn, no network; the
// `media-days` scene's and the gallery's (Shots.gallery.tsx).
export const SIZE = { width: 1440, height: 3600 }
// A made-up pricing page as it looked on a day: the price its own, a band more on top once.
export const page = (now: boolean) =>
  new Blob(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="3600" font-family="sans-serif"><rect width="1440" height="3600" fill="#f7f4ee"/>${now ? '<rect width="1440" height="90" fill="#2b4b3f"/><text x="720" y="60" font-size="34" fill="#fff" text-anchor="middle">New: lunch for offices</text>' : ''}<text x="90" y="250" font-size="84" fill="#222">Lunch for your team</text>${['Small', 'Team', 'Office'].map((n, i) => `<rect x="${90 + i * 430}" y="360" width="390" height="460" fill="#fff" stroke="#ccc"/><text x="${130 + i * 430}" y="450" font-size="42" fill="#222">${n}</text><text x="${130 + i * 430}" y="560" font-size="56" fill="#222">${[now ? '€29' : '€25', '€49', 'ask us'][i]}</text><rect x="${130 + i * 430}" y="700" width="310" height="70" fill="#d4572a"/>`).join('')}${[0, 1, 2, 3].map((i) => `<rect x="90" y="${960 + i * 640}" width="1250" height="500" fill="${i % 2 ? '#e9e3d6' : '#dfe7e2'}"/>`).join('')}</svg>`, // tokens-ok: a made-up picture's own colours, not the app's
    ],
    { type: 'image/svg+xml' },
  )
export const WORDS: Record<string, string> = {
  a: 'Lunch for your team\nSmall\n€25 a month\nTeam\n€49 a month\nOffice\nask us\nFirst week free',
  b: 'New: lunch for offices\nLunch for your team\nSmall\n€29 a month\nTeam\n€49 a month\nOffice\nask us',
}
