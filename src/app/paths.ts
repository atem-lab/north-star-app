// Every app URL in one place (D-070). Plain paths under the Pages base, no `#`:
//   /                                   landing
//   /workspaces                         your workspaces
//   /workspaces/<id>                    a workspace's canvas (D-174); there are no other pages
//   /workspaces/<id>?canvas=<c>         another of its canvases (D-302)
//   /workspaces/<id>/<more>             the workspace, its `?` kept (C3)
//   anything else, signed in            the workspaces page, keeping what `keptAnywhere` keeps (C3)
export const WORKSPACES = '/workspaces'
// North Star's key for a lab admin (D-434, agent-server.md §10); anyone else is sent to the workspaces.
export const BACKOFFICE = '/backoffice'

// What the address may say on any page (the refactor's C3): a path the app doesn't know goes to the workspaces page
// with these kept and the rest let go. `release` shows what's new (dev, Coach.tsx); `agentServer` the agent on the
// server (agent/ui/settings.ts).
export const KEPT_ANYWHERE = ['release', 'agentServer'] as const
export const keptAnywhere = (search: string): string => {
  const q = new URLSearchParams(search)
  for (const k of [...q.keys()]) if (!(KEPT_ANYWHERE as readonly string[]).includes(k)) q.delete(k)
  return q.size ? `?${q}` : ''
}

export function workspacePath(wid: string) {
  return `${WORKSPACES}/${wid}`
}

// One of its canvases (D-302): `?canvas=<id>`, left out for the first (`main`, src/data/canvases.ts).
// With a focus it's said for `main` too: a piece shown there through a spot (D-302's session 3) stays there.
export const canvasParams = (canvas: string, rest: Record<string, string> = {}): Record<string, string> => (canvas === 'main' && !rest.focus ? rest : { canvas, ...rest })
export function canvasPath(wid: string, canvas: string) {
  return canvas === 'main' ? workspacePath(wid) : `${workspacePath(wid)}?canvas=${encodeURIComponent(canvas)}`
}
