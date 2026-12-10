// The browser's settings started (theme, interface size, motion): put on <html> and following the OS from here on. Boot's
// first step (src/app/boot.ts); the demo realm and the gallery, which follow the app's theme and motion, start them too.
import { startDisplay } from './display'
import { startMotion } from './motion'
import { startTheme } from './theme'

export function startPrefs() {
  startTheme()
  startDisplay()
  startMotion()
}
