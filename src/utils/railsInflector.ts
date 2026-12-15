/**
 * Rails-compatible singularization utility
 * Ported from activesupport/lib/active_support/inflections.rb
 * https://github.com/rails/rails/blob/main/activesupport/lib/active_support/inflections.rb
 */

type Rule = [RegExp, string];

// Singular rules in the order inflections.rb defines them.
const singularRules: Rule[] = [
  [/s$/i, ""],
  [/(ss)$/i, "$1"],
  [/(n)ews$/i, "$1ews"],
  [/([ti])a$/i, "$1um"],
  [/((a)naly|(b)a|(d)iagno|(p)arenthe|(p)rogno|(s)ynop|(t)he)(sis|ses)$/i, "$1sis"],
  [/(^analy)(sis|ses)$/i, "$1sis"],
  [/([^f])ves$/i, "$1fe"],
  [/(hive)s$/i, "$1"],
  [/(tive)s$/i, "$1"],
  [/([lr])ves$/i, "$1f"],
  [/([^aeiouy]|qu)ies$/i, "$1y"],
  [/(s)eries$/i, "$1eries"],
  [/(m)ovies$/i, "$1ovie"],
  [/(x|ch|ss|sh)es$/i, "$1"],
  [/^(m|l)ice$/i, "$1ouse"],
  [/(bus)(es)?$/i, "$1"],
  [/(o)es$/i, "$1"],
  [/(shoe)s$/i, "$1"],
  [/(cris|test)(is|es)$/i, "$1is"],
  [/^(a)x[ie]s$/i, "$1xis"],
  [/(octop|vir)(us|i)$/i, "$1us"],
  [/(alias|status)(es)?$/i, "$1"],
  [/^(ox)en/i, "$1"],
  [/(vert|ind)ices$/i, "$1ex"],
  [/(matr)ices$/i, "$1ix"],
  [/(quiz)zes$/i, "$1"],
  [/(database)s$/i, "$1"],
];

// inflect.irregular(singular, plural) adds two singular rules that match the end of a word,
// so "salespeople" becomes "salesperson" and "women" becomes "woman".
const irregulars: Array<[string, string]> = [
  ["person", "people"],
  ["man", "men"],
  ["child", "children"],
  ["sex", "sexes"],
  ["move", "moves"],
  ["zombie", "zombies"],
];
for (const [singular, plural] of irregulars) {
  const rest = singular.slice(1);
  singularRules.push([new RegExp(`(${singular[0]})${rest}$`, "i"), `$1${rest}`]);
  singularRules.push([new RegExp(`(${plural[0]})${plural.slice(1)}$`, "i"), `$1${rest}`]);
}

// Rails tries the rule defined last first.
const rulesByPriority = [...singularRules].reverse();

const uncountables = [
  "equipment",
  "information",
  "rice",
  "money",
  "species",
  "series",
  "fish",
  "sheep",
  "jeans",
  "police",
];
// A word, or the last word after a non-word character, that is uncountable.
const uncountablePattern = new RegExp(`\\b(?:${uncountables.join("|")})$`, "i");

export function singularize(word: string): string {
  if (word === "" || uncountablePattern.test(word)) return word;

  for (const [pattern, replacement] of rulesByPriority) {
    if (pattern.test(word)) {
      return word.replace(pattern, replacement);
    }
  }

  return word;
}
