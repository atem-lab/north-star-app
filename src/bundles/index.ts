// North Star's four bundles (D-538, founder-bundle.md §5), each a data file in the bundle format (format.ts), held whole
// by tests/unit/northStarBundles.test.ts (checkBundle, check.ts). Loaded when a bundle is picked or brought in, never on the first screen:
// only the names (model/packs/index.ts) are read before.
import type { BundleData } from './format'
import founder from './founder.json'
import product from './product.json'
import research from './research.json'
import sales from './sales.json'

// The files are checked by the test, not on every load.
export const NORTH_STAR_BUNDLES = [founder, product, research, sales] as unknown as readonly BundleData[]
