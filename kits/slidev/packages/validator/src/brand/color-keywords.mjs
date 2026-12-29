import { Color } from './color.mjs'

/**
 * A CSS colour keyword is a colour literal too, and a hex-only scan waves it
 * through: `color: black` paints #000000, the one shade the brand names
 * explicitly to exclude it.
 *
 * The verdict never needs the keyword's value. No Miragon value has a CSS name
 * except #FFFFFF, so `white` is weiss and passes, `transparent` / `currentColor`
 * are absent from this list because they are not colours, and every other keyword
 * is off-palette by construction. Only the sixteen basic keywords carry a hex
 * below (values beyond doubt) so the report can name the nearest allowed colour;
 * for the remaining keywords the hint is dropped rather than guessed.
 */
const CSS_COLOR_KEYWORDS = new Set(`
aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown
burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan
darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid
darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet
deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro
ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki
lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow
lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray
lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine
mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise
mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab
orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru
pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown
seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan
teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen
`.trim().split(/\s+/))

/** The sixteen basic HTML keywords, the only ones whose value this file asserts. */
const BASIC_KEYWORD_HEX = {
  black: '#000000', silver: '#c0c0c0', gray: '#808080', white: '#ffffff',
  maroon: '#800000', red: '#ff0000', purple: '#800080', fuchsia: '#ff00ff',
  green: '#008000', lime: '#00ff00', olive: '#808000', yellow: '#ffff00',
  navy: '#000080', blue: '#0000ff', teal: '#008080', aqua: '#00ffff',
}

/** Shorthands whose value carries a colour but whose name does not end in `color`. */
const COLOR_PROPS = new Set([
  'fill', 'stroke', 'background', 'border', 'border-top', 'border-right', 'border-bottom',
  'border-left', 'border-block', 'border-inline', 'outline', 'box-shadow', 'text-shadow',
  'text-decoration', 'column-rule',
])

/**
 * Is this property's value a colour? `*color` covers CSS (`background-color`,
 * `stop-color`) and camelCase theme keys alike (`primaryTextColor` in the mermaid
 * setup); a custom property may hold anything, so it is always inspected.
 */
function isColorProp(name) {
  const p = String(name).toLowerCase()
  if (p.startsWith('--')) return true
  if (p.endsWith('color')) return true
  return COLOR_PROPS.has(p)
}

// Keywords only count in value position, never in prose, a class name, or a
// property name: `slategray` in a comment is documentation, `--gray` is a token
// reference, `grayscale(1)` is a filter.
const DECLARATION = /(--[a-zA-Z0-9_-]+|[a-zA-Z][a-zA-Z-]*)\s*:\s*([^;{}<\n]*)/g
const COLOR_ATTR = /\b(fill|stroke|color|stop-color|flood-color|lighting-color)\s*=\s*(["'])([^"']*)\2/gi
/** A whole word, where `-` counts as a word character: `sans-serif` yields neither `sans` nor `serif`. */
const WORD = /(?<![\w-])([a-zA-Z]+)(?![\w-])/g
const blankUrls = (v) => v.replace(/url\([^)]*\)/gi, (m) => ' '.repeat(m.length))

function keywordsInValue(value, offset) {
  return [...blankUrls(value).matchAll(WORD)]
    .filter(([, word]) => CSS_COLOR_KEYWORDS.has(word.toLowerCase()))
    .map(({ 1: word, index }) => ({ column: offset + index, value: word, color: Color.parseHex(BASIC_KEYWORD_HEX[word.toLowerCase()] ?? '') }))
}

/** Every CSS colour keyword in a colour value on this line, as `{ column, value, color }`; `color` is null where the value is not asserted here. */
export function findColorKeywords(line) {
  const inDeclarations = [...line.matchAll(DECLARATION)]
    .filter(([, property]) => isColorProp(property))
    .flatMap(({ 0: declaration, 2: value, index }) => keywordsInValue(value, index + declaration.length - value.length))
  const inAttributes = [...line.matchAll(COLOR_ATTR)].flatMap(({ 0: attribute, 3: value, index }) => keywordsInValue(value, index + attribute.length - value.length - 1))
  return [...new Map([...inDeclarations, ...inAttributes].map((keyword) => [keyword.column, keyword])).values()]
}
