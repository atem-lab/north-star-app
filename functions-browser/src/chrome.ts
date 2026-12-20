// Where the browser is: the one packed for a server, unpacked once per machine, with only the flags that place needs
// (the package's own list also turns the browser's walls between sites off: not taken). `CHROME_PATH` on a computer.
import chromium from '@sparticuz/chromium'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function browserHere(): Promise<{ path: string; args?: string[] }> {
  if (process.env.CHROME_PATH) return { path: process.env.CHROME_PATH }
  chromium.setGraphicsMode = false
  process.env.FONTCONFIG_PATH ??= join(tmpdir(), 'fonts')
  // A server's container gives its programs no sandbox of the browser's own; the function's account has no rights and
  // the container is thrown away.
  return { path: await chromium.executablePath(), args: ['--no-sandbox', '--no-zygote', '--in-process-gpu'] }
}
