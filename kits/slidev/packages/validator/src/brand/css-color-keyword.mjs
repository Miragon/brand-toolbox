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

/** A word that may name a colour in CSS. */
export class CssColorKeyword {
  #name

  constructor(word) {
    this.#name = word.toLowerCase()
  }

  get namesAColor() {
    return CSS_COLOR_KEYWORDS.has(this.#name)
  }

  /** Its value, or null where this file does not assert one. */
  get color() {
    return Color.parseHex(BASIC_KEYWORD_HEX[this.#name] ?? '')
  }
}
