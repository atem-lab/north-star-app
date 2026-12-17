// check:kit's typeName (D-499): a card type told apart by its name. Its own file so a test can hold what it catches
// (tests/unit/kitTypeName.test.ts); where it looks and its home are check-kit.mjs'. A form it catches: a test with
// `==`, `===`, `!=` or `!==`, a `case`, a fallback after `??` or `||`, a list of two or more names (an array, a Set's),
// a name handed to a call that reads a type or a card (typeDef('package'), cardColl('idea'), cardPlaceholder…) or a
// JSX `type="package"`, a constant read by a name (CARD_TONE.package), a key named for one; in single or double quotes.
const SIX = '(?:customer|problem|competitor|idea|feature|package)'
export const TYPE_NAME = new RegExp(
  [
    `(?:[!=]==?|\\?\\?|\\|\\||\\bcase\\s)\\s*['"]${SIX}['"](?!\\w)`,
    `\\[\\s*['"]${SIX}['"]\\s*,\\s*['"]${SIX}['"]`,
    `\\b\\w*(?:[Tt]ype|[Cc]ard|[Cc]oll|[Tt]one)\\w*\\(\\s*(?:[^()'"\`]*,\\s*)?['"]${SIX}['"]`,
    `\\b[A-Z][A-Z_]+\\.${SIX}\\b`,
    `\\btype=['"]${SIX}['"]`,
    `\\b['"]?${SIX}['"]?:\\s*['"\`\\d[{]`,
  ].join('|'),
  'g',
)
