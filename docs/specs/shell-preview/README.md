# The shell lab (2026-12-03)

Three shells for a place as a column and as the whole room, and a tab strip for the right column, tried on the real
components over the made-up workspace. Not in the app: a copy of the tree with `lab.patch` applied.

To run it again: copy the tree somewhere outside the repo, `patch -p0 < lab.patch`, put `lab.html` at its root, start
Vite on a port of its own (`server.fs.strict: false` if `node_modules` is a link), open `/lab.html`.
