// A matrix's, table's or deck's template as the agent names it (D-538 phase 2 step 6): the app's own, or a setup of a
// bundle installed here; one of a bundle not installed is refused, saying which bundle brings it.
import { installedHere, templateNamed, templatesFor, type SetupKind, type SetupShape, type Template } from '../bundles/setups'
import type { OpCtx } from './types'
import { refuse } from './util'

export function templateAt<K extends SetupKind>(ctx: OpCtx, op: string, kind: K, key: unknown): Template<SetupShape[K]> {
  const installed = installedHere(ctx.ws)
  const { template, bundle } = templateNamed(kind, String(key), installed, ctx.ws.bundles)
  if (template) return template
  const here = templatesFor(kind, installed, ctx.ws.bundles).map((t) => t.key)
  if (bundle) refuse(op, `the ${kind} template ${String(key)} comes with ${bundle}, which isn't in this workspace`, `add ${bundle} in Bundles first, or use one of ${here.join(', ')}`)
  return refuse(op, `there is no ${kind} template ${String(key)}`, `use one of ${here.join(', ')}`)
}
