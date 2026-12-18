// What the card types window's scenes on a type there already start from (D-499, D-517): 01 Lunch in focus, no HUD, the
// workspace's Partner, the window's code here before the first frame. The stage is the window's own size (the frame
// scales it down).
import { camera, inFocus, type Scene } from '../director'
import { cardTypeWindow } from '../../views/workspace/cardTypes/cardTypes.parts'
import { focusRoute, withPartner } from './kit'
import { stage } from './o10'

export const onTypesWindow = (id: string, steps: Scene['steps']): Scene => ({
  id,
  fixture: withPartner(),
  view: 'focus',
  parts: [cardTypeWindow],
  route: focusRoute(),
  size: [1280, 800],
  length: 8000,
  poster: 7900,
  cursor: inFocus(420, 330),
  setup: [...stage(id), camera.frame({ x: -25, y: -25, w: 525, h: 300 }, 30)],
  steps,
})
