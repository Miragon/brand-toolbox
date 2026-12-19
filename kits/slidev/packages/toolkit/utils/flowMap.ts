/**
 * Layout of a <FlowMap>: turns the map file (columns, nodes on a grid, groups,
 * edges) into boxes and arrow paths in one fixed coordinate system, and works
 * out what a `focus` lights up and where the view zooms to. Pure functions, no
 * Vue, so `test/flow-map.test.mjs` can pin them.
 *
 * The canvas is WIDTH units wide. Columns share the width by their `width`
 * weight, with COL_GAP between them for the arrows. Rows are ROW_HEIGHT units
 * tall, below a HEADER band for the column labels. A node sits in its cell
 * (or cells, with `rowSpan`) with NODE_INSET all round; a group frames its
 * nodes GROUP_PAD outside their boxes.
 */

export const WIDTH = 1000
export const HEADER = 36
export const ROW_HEIGHT = 140
export const COL_GAP = 60
export const NODE_INSET = { x: 20, y: 25 }
export const GROUP_PAD = 14
const ARROW_GAP = 4
const ZOOM_PAD = 12
const ZOOM_SHARE = 0.52

export type FlowMapColumn = string | { label: string; width?: number }

export type FlowMapNode = {
  id: string
  label: string
  icon?: string
  sub?: string
  col: number
  row: number
  rowSpan?: number
  to?: string | number
  area?: string | string[]
  goal?: boolean
}

export type FlowMapGroup = {
  id: string
  nodes: string[]
  dashed?: boolean
  area?: string | string[]
}

export type FlowMapEdge = { from: string; to: string }

export type FlowMapData = {
  columns: FlowMapColumn[]
  rows?: number
  nodes: FlowMapNode[]
  groups?: FlowMapGroup[]
  edges?: FlowMapEdge[]
}

export type Rect = { x: number; y: number; w: number; h: number }

/** Every name a `focus` can take in this map: node ids, group ids and areas. */
export function focusNames(data: FlowMapData): Set<string> {
  return new Set([
    ...data.nodes.flatMap((n) => [n.id, ...list(n.area)]),
    ...(data.groups ?? []).flatMap((g) => [g.id, ...list(g.area)]),
  ])
}

export type FlowMapLayout = {
  width: number
  height: number
  headers: { label: string; x: number; w: number }[]
  nodes: (FlowMapNode & Rect & { active: boolean })[]
  groups: (FlowMapGroup & Rect & { active: boolean })[]
  edges: (FlowMapEdge & { d: string; active: boolean })[]
  region: Rect
}

const list = (v?: string | string[]) => (v === undefined ? [] : Array.isArray(v) ? v : [v])

/** Bounding box of several rects. */
export function union(rects: Rect[]): Rect {
  const x = Math.min(...rects.map((r) => r.x))
  const y = Math.min(...rects.map((r) => r.y))
  const right = Math.max(...rects.map((r) => r.x + r.w))
  const bottom = Math.max(...rects.map((r) => r.y + r.h))
  return { x, y, w: right - x, h: bottom - y }
}

const round = (n: number) => Math.round(n * 10) / 10

/**
 * The arrow from box `a` to box `b`. Side by side, it leaves the facing edge of
 * `a` and ends just short of the facing edge of `b`: straight where the two
 * overlap vertically (at the middle of the overlap), else a curve between
 * points pulled towards each other. Stacked in one column, it runs straight
 * down or up through the middle of their horizontal overlap.
 */
export function edgePath(a: Rect, b: Rect): string {
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
  const sideBySide = b.x >= a.x + a.w || b.x + b.w <= a.x
  if (sideBySide) {
    const right = b.x >= a.x + a.w
    const x1 = right ? a.x + a.w : a.x
    const x2 = right ? b.x - ARROW_GAP : b.x + b.w + ARROW_GAP
    const top = Math.max(a.y, b.y)
    const bottom = Math.min(a.y + a.h, b.y + b.h)
    if (bottom > top) {
      const y = round((top + bottom) / 2)
      return `M${round(x1)} ${y} L${round(x2)} ${y}`
    }
    const y1 = clamp(b.y + b.h / 2, a.y + a.h * 0.25, a.y + a.h * 0.75)
    const y2 = clamp(a.y + a.h / 2, b.y + b.h * 0.25, b.y + b.h * 0.75)
    const mx = (x1 + x2) / 2
    return `M${round(x1)} ${round(y1)} C${round(mx)} ${round(y1)} ${round(mx)} ${round(y2)} ${round(x2)} ${round(y2)}`
  }
  const left = Math.max(a.x, b.x)
  const right = Math.min(a.x + a.w, b.x + b.w)
  const x = round((left + right) / 2)
  const down = b.y >= a.y + a.h / 2
  const y1 = down ? a.y + a.h : a.y
  const y2 = down ? b.y - ARROW_GAP : b.y + b.h + ARROW_GAP
  return `M${x} ${round(y1)} L${x} ${round(y2)}`
}

/** Lay the map out and light up what `focus` (a node id, group id or area) names. */
export function layoutFlowMap(data: FlowMapData, focus = ''): FlowMapLayout {
  const columns = data.columns.map((c) => (typeof c === 'string' ? { label: c, width: 1 } : { width: 1, ...c }))
  const weight = columns.reduce((s, c) => s + c.width, 0)
  const free = WIDTH - COL_GAP * (columns.length - 1)
  const colX: number[] = []
  const colW: number[] = []
  let x = 0
  for (const c of columns) {
    colX.push(x)
    colW.push((free * c.width) / weight)
    x += colW[colW.length - 1] + COL_GAP
  }

  // A row may be fractional (0.5 sits between two rows), so round the count up.
  const rows = data.rows ?? Math.ceil(Math.max(1, ...data.nodes.map((n) => n.row + (n.rowSpan ?? 1))))
  const height = HEADER + rows * ROW_HEIGHT

  const nodes = data.nodes.map((n) => {
    const span = n.rowSpan ?? 1
    const rect = {
      x: colX[n.col] + NODE_INSET.x,
      y: HEADER + n.row * ROW_HEIGHT + NODE_INSET.y,
      w: colW[n.col] - 2 * NODE_INSET.x,
      h: span * ROW_HEIGHT - 2 * NODE_INSET.y,
    }
    const active = !focus || n.id === focus || list(n.area).includes(focus)
    return { ...n, ...rect, active }
  })
  const nodeById = new Map(nodes.map((n) => [n.id, n]))

  const groups = (data.groups ?? []).flatMap((g) => {
    const members = g.nodes.map((id) => nodeById.get(id)).filter((n) => !!n)
    if (!members.length) return []
    const box = union(members)
    const rect = { x: box.x - GROUP_PAD, y: box.y - GROUP_PAD, w: box.w + 2 * GROUP_PAD, h: box.h + 2 * GROUP_PAD }
    const active = !focus || g.id === focus || list(g.area).includes(focus) || members.some((n) => n.active)
    return [{ ...g, ...rect, active }]
  })
  const groupById = new Map(groups.map((g) => [g.id, g]))
  const find = (id: string) => nodeById.get(id) ?? groupById.get(id)

  const edges = (data.edges ?? []).flatMap((e) => {
    const a = find(e.from)
    const b = find(e.to)
    if (!a || !b) return []
    return [{ ...e, d: edgePath(a, b), active: !focus || a.active || b.active }]
  })

  // The zoom is a window of the same size for every focus of a map: the full
  // height and ZOOM_SHARE of the width (more if a group is wider), slid
  // sideways to centre what the focus names. So every detail slide shows the
  // map at one scale, and clicking from box to box never zooms in or out.
  let region: Rect = { x: 0, y: 0, w: WIDTH, h: height }
  if (focus) {
    const lit: Rect[] = [...nodes.filter((n) => n.active), ...groups.filter((g) => g.active)]
    if (lit.length) {
      const widest = Math.max(0, ...groups.map((g) => g.w), ...nodes.map((n) => n.w)) + 2 * ZOOM_PAD
      const w = Math.min(WIDTH, Math.max(WIDTH * ZOOM_SHARE, widest))
      const box = union(lit)
      const x = Math.min(Math.max(box.x + box.w / 2 - w / 2, 0), WIDTH - w)
      region = { x: round(x), y: 0, w: round(w), h: height }
    }
  }

  return {
    width: WIDTH,
    height,
    // A label starts where its column's boxes start, so a zoom never cuts it.
    headers: columns.map((c, i) => ({ label: c.label, x: colX[i] + NODE_INSET.x, w: colW[i] - 2 * NODE_INSET.x })),
    nodes,
    groups,
    edges,
    region,
  }
}
