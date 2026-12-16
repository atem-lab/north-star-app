// The onboarding's demo realm (D-315, docs/specs/onboarding.md §6.1–6.2), its entry: boot.tsx. Its clock and storage are
// plain scripts in demo.html, in place before this or any library runs.
// Firebase in memory first, before anything reads the backend's ports (inMemory.ts), then started (memoryStarted.ts).
import './inMemory'
import './memoryStarted'
import './boot'
