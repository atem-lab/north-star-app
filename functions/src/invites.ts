// Email invites (D-323, REFACTOR-PLAN D12, D13): an invite (`invites/<wid>_<email>`) is the one record that an address
// is invited, read only by the workspace's owners and the invitee. The server keeps each invite's name and member
// count as the workspace's (keepInvites), so no browser has to, and no invited address stays on the workspace doc.
// Kept apart from index.ts so it's tested without Firebase.
export type WorkspaceLike = { name?: string; memberIds?: string[]; invitedEmails?: unknown }

// What the rules take for an invite's name (`isText(d.name, 200)`): an older workspace name may be that long.
export const INVITE_NAME_MAX = 200

// What its invites must now say, when the workspace's name or number of members changed; null when nothing did.
export function inviteChange(before: WorkspaceLike | undefined, after: WorkspaceLike | undefined): { name: string; memberCount: number } | null {
  if (!after) return null
  const name = String(after.name ?? '').slice(0, INVITE_NAME_MAX)
  const memberCount = after.memberIds?.length ?? 0
  if (before && String(before.name ?? '').slice(0, INVITE_NAME_MAX) === name && (before.memberIds?.length ?? 0) === memberCount) return null
  return { name, memberCount }
}

// A workspace doc that still holds the addresses it invited (before D13): to be taken off.
export const holdsAddresses = (w: WorkspaceLike | undefined) => !!w && 'invitedEmails' in w
