// What is new to you in Talk (D-197, D-435): the one rule for the HUD's Talk button, the list's rows, the canvas's chips
// and the workspaces page's glance (model/glance.ts, made on the server). Pure: no Firebase.
type ThreadLike = { lastAt: number; lastUid?: string; uid: string; resolved?: boolean; mentions?: string[] }

// New to you: someone else wrote in it since you last read it.
export const isNew = (t: Pick<ThreadLike, 'lastAt' | 'lastUid' | 'uid'>, seen: Record<string, number> | undefined, tid: string, uid: string | null) =>
  !!uid && (t.lastUid ?? t.uid) !== uid && (seen?.[tid] ?? 0) < t.lastAt

// The open conversations new to you, and those of them that mention you (a mention is kept on the thread once made).
export function freshTalk<T extends ThreadLike & { id: string }>(threads: readonly T[], seen: Record<string, number> | undefined, uid: string | null): { fresh: T[]; mentions: number } {
  const fresh = threads.filter((t) => !t.resolved && isNew(t, seen, t.id, uid))
  return { fresh, mentions: uid ? fresh.filter((t) => t.mentions?.includes(uid)).length : 0 }
}
