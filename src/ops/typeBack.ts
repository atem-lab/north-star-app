// A bundle's type put back as its file has it (D-538 phase 2 step 5, `back to Sell's` in Bundles' place): apart from
// ops/bundles.ts, which a new workspace loads, since this one brings the type ops with it.
import { stepsBack } from '../bundles/back'
import { fileDocOf } from '../bundles/shown'
import { bundleNamed } from './bundles'
import { updateCardType } from './cardTypes'
import type { OpCtx, Plan } from './types'
import { refuse } from './util'

const BACK = 'put_type_back'

// A bundle's type put back as its file has it (step 5, `back to Sell's`): the steps from what this workspace made of it
// to its file's (bundles/back.ts), run as any change to a type is, so what goes leaves every card in the same step.
export function putTypeBack(ctx: OpCtx, args: { type: string }): Plan {
  const doc = (ctx.ws.cardTypes ?? []).find((t) => t.id === args.type) ?? refuse(BACK, `${String(args.type)} isn't a card type of this workspace`, 'name one a bundle brought')
  const file = doc.bundle ? fileDocOf(doc, ctx.ws.bundles?.find((r) => r.id === doc.bundle)) : undefined
  if (!file) refuse(BACK, `${doc.name} came with no bundle`, 'only a type a bundle brought has a file to go back to')
  const plan = updateCardType(ctx, { type: doc.id, ...stepsBack(doc, file).steps })
  return { ...plan, op: BACK, label: `put ${doc.name} back as ${bundleNamed(BACK, doc.bundle!).name} has it` }
}
