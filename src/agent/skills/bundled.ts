// The skills of North Star's bundles (D-538 phase 3, docs/specs/founder-bundle.md §7): each bundle's own file
// (`<id>.skills.json`, skills.ts' `BundleSkills`, held by checkSkills in tests/unit/bundleSkills.test.ts) with the
// bundle's id and name. Only the files: what makes them the agent's skills is in ./index (`skillsHere`), so this part
// brings nothing the workspace's code has (a bundle's page reads it from the workspaces page's moment too). The loop is
// given them (`skillsOf`): in the app through a part (agent.parts.ts' `bundleSkills`), on the server and in the evals
// at once.
import type { BundleSkills } from '../../bundles/skills'
import { id as founderId, name as founderName } from '../../bundles/founder.json'
import founderSkills from '../../bundles/founder.skills.json'

// Each bundle that has skills, its id and name (as its file says them) with its skills' file.
export type Skilled = { id: string; name: string; file: BundleSkills }
export const SKILLED: readonly Skilled[] = [{ id: founderId, name: founderName, file: founderSkills as BundleSkills }]
