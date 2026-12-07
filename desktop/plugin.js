import {
  host,
  useQuery,
  PALETTE_AREA,
  ROUTES_AREA,
  SIDEBAR_NAV_AREA,
  Button,
  Codicon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hermes/plugin-sdk'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { jsx, jsxs, Fragment } from 'react/jsx-runtime'

const COLORS = [
  'var(--bill-text)', 'var(--bill-accent)', 'light-dark(#7928ca, #bf90ff)',
  'light-dark(#16816e, #50e3c2)', 'light-dark(#ab570a, #f5a623)',
  'light-dark(#c91c69, #ff78b6)', 'light-dark(#666, #a1a1a1)',
  'light-dark(#4c2889, #d8ccf1)',
]
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1)
const BUDGET = 8000
const BUSINESS_TIME_ZONE = 'Asia/Shanghai'
const DOT_PITCH = 6
const DOT_RADIUS = 2.25
const ACCENT = 'var(--bill-accent)'
const COMPARISON = 'var(--bill-comparison)'
const BUDGET_COLOR = 'var(--bill-error)'
const DONUT_CENTER = 100
const DONUT_OUTER = 94
const DONUT_INNER = 61
const TRANSACTIONS_PAGE_SIZE = 25
const LEGEND_PAGE_SIZE = 9
const LEGEND_ROW_HEIGHT = 20
const LEGEND_PAGER_HEIGHT = 28
const TABS = [
  { id: 'overview', label: '看板' },
  { id: 'transactions', label: '明细' },
]
const AMOUNT_SIGNS = { 收入: '+', 支出: '−' }

const MONO = '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, "PingFang SC", monospace'
const SANS = 'Geist, Inter, system-ui, -apple-system, "PingFang SC", sans-serif'

const dashboardCss = `
  .hermes-bill-dashboard {
    color-scheme: light dark;
    container-type: size;
    display: flex;
    flex-direction: column;
  }

  .hermes-bill-dashboard ::selection {
    background: var(--bill-primary);
    color: var(--bill-on-primary);
  }

  .hermes-bill-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0 24px;
    min-height: 64px;
  }

  .hermes-bill-dashboard .hermes-bill-action {
    min-height: var(--bill-control-height);
    padding-inline: 12px;
    border: 1px solid var(--bill-border);
    border-radius: 6px;
    background: var(--bill-surface);
    color: var(--bill-text);
    font: inherit;
    font-weight: 500;
  }

  .hermes-bill-dashboard .hermes-bill-action:not(:disabled):hover {
    background: var(--bill-inset);
  }

  .hermes-bill-dashboard .hermes-bill-action-primary {
    background: var(--bill-primary);
    color: var(--bill-on-primary);
    border-color: var(--bill-primary);
  }

  .hermes-bill-dashboard .hermes-bill-period-select {
    width: max-content;
    flex-shrink: 0;
    white-space: nowrap;
  }

  .hermes-bill-period-select [data-slot="select-value"] {
    flex-shrink: 0;
  }

  .hermes-bill-dashboard .hermes-bill-action-primary:not(:disabled):hover {
    background: var(--bill-primary-hover);
    border-color: var(--bill-primary-hover);
  }

  .hermes-bill-dashboard .hermes-bill-action:disabled {
    opacity: 0.55;
  }

  .hermes-bill-dashboard .hermes-bill-page-action {
    padding-inline: 8px;
    border-color: transparent;
  }

  .hermes-bill-summary {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--bill-gap);
  }

  .hermes-bill-content {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--bill-gap);
  }

  @container (width >= 840px) {
    .hermes-bill-summary { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .hermes-bill-content {
      grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    }
  }

  @container (width >= 840px) and (height >= 620px) {
    .hermes-bill-overview-shell {
      --bill-gap: clamp(12px, 2cqh, 20px);
      --bill-card-padding: clamp(12px, 2cqh, 20px);
      --bill-plot-gap: 12px;
      --bill-donut-min-height: 0px;
      --bill-fit-legend: 1;
      flex: 1;
      min-height: 0;
    }

    .hermes-bill-overview-shell > [role="tabpanel"], .hermes-bill-overview { height: 100%; }
    .hermes-bill-overview { grid-template-rows: auto minmax(0, 1fr); }
    .hermes-bill-content { grid-template-rows: repeat(2, minmax(0, 1fr)); }
    .hermes-bill-content > section { min-height: 0; }

    .hermes-bill-overview .hermes-bill-cartesian-layout {
      display: flex;
      flex: 1;
      flex-direction: column;
      justify-content: center;
      min-height: 0;
    }

    .hermes-bill-cartesian-layout > svg { flex: 1; height: 0; min-height: 0; }

    .hermes-bill-overview .hermes-bill-donut-layout {
      grid-template-rows: minmax(0, 1fr);
    }

    .hermes-bill-donut-layout > svg { height: 100%; min-height: 0; }
  }

  @container (width < 400px) {
    .hermes-bill-summary { grid-template-columns: minmax(0, 1fr); }
    .hermes-bill-dashboard :is([data-dot-chart="area"], [data-dot-chart="bar"]) text { font-size: 14px; }
    .hermes-bill-dashboard .hermes-bill-donut-layout {
      --bill-donut-columns: minmax(0, 1fr);
      --bill-donut-width: 192px;
    }
  }

  .hermes-bill-dashboard :is(button, select, [tabindex="0"]):focus-visible {
    outline: 2px solid var(--bill-accent);
    outline-offset: 2px;
  }

  .hermes-bill-dashboard tbody tr:hover {
    background: var(--bill-inset);
  }

  .hermes-bill-tabs {
    display: flex;
    align-self: stretch;
    gap: 8px;
  }

  .hermes-bill-dashboard .hermes-bill-tabs > button {
    appearance: none;
    position: relative;
    padding: 0 16px;
    min-height: 48px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--bill-secondary);
    font: inherit;
    font-weight: 500;
    cursor: pointer;
  }

  .hermes-bill-dashboard .hermes-bill-tabs > button:hover {
    color: var(--bill-text);
  }

  .hermes-bill-dashboard .hermes-bill-tabs > button[aria-selected="true"] {
    color: var(--bill-text);
    font-weight: 600;
  }

  .hermes-bill-dashboard .hermes-bill-tabs > button[aria-selected="true"]::after {
    content: '';
    position: absolute;
    inset-inline: 0;
    bottom: 0;
    height: 2px;
    background: currentColor;
  }

  .hermes-bill-pagination [aria-current="page"] {
    background: var(--bill-inset);
    color: var(--bill-text);
    box-shadow: inset 0 0 0 1px var(--bill-border);
  }

  .hermes-bill-page-status { display: none; }

  @container (width < 600px) {
    .hermes-bill-page-number { display: none; }
    .hermes-bill-page-status { display: inline; }
    .hermes-bill-toolbar { --bill-control-height: 44px; }
  }

  :is(.dark, [data-theme="dark"], [data-color-mode="dark"]) .hermes-bill-dashboard {
    color-scheme: dark;
  }

  :is(.light, [data-theme="light"], [data-color-mode="light"]) .hermes-bill-dashboard {
    color-scheme: light;
  }
`

const card = {
  minWidth: 0, border: '1px solid var(--bill-border)', borderRadius: 8,
  background: 'var(--bill-surface)', padding: 'var(--bill-card-padding)',
  boxShadow: 'var(--bill-card-shadow)',
}

const styles = {
  root: {
    '--bill-page': 'light-dark(#fafafa, #0a0a0a)',
    '--bill-surface': 'light-dark(#fff, #171717)',
    '--bill-inset': 'light-dark(#f5f5f5, #222)',
    '--bill-text': 'light-dark(#171717, #ededed)',
    '--bill-secondary': 'light-dark(#4d4d4d, #ccc)',
    '--bill-muted': 'light-dark(#666, #a1a1a1)',
    '--bill-border': 'light-dark(#ebebeb, #333)',
    '--bill-primary': 'light-dark(#171717, #ededed)',
    '--bill-on-primary': 'light-dark(#fff, #171717)',
    '--bill-primary-hover': 'light-dark(#333, #ccc)',
    '--bill-accent': 'light-dark(#0070f3, #78aaff)',
    '--bill-comparison': 'light-dark(#595959, #cfcfcf)',
    '--bill-income': 'light-dark(#0761d1, #78aaff)',
    '--bill-error': 'light-dark(#c50000, #ff9696)',
    '--bill-error-border': 'light-dark(#f7d4d6, #652b2b)',
    '--bill-card-shadow': '0 1px 1px #00000005, 0 2px 2px #0000000a',
    '--bill-gutter': 'clamp(12px, 3cqi, 32px)',
    '--bill-card-padding': 'clamp(12px, 2.5cqi, 24px)',
    '--bill-gap': 'clamp(12px, 2.5cqi, 24px)',
    '--bill-control-height': '32px',
    height: '100%', minHeight: 0, overflow: 'auto', background: 'var(--bill-page)',
    color: 'var(--bill-text)', fontFamily: SANS, fontSize: 14, lineHeight: '20px',
  },
  shell: {
    boxSizing: 'border-box', width: '100%', maxWidth: 1400, marginInline: 'auto',
    paddingInline: 'var(--bill-gutter)',
  },
  header: {
    flexShrink: 0, background: 'var(--bill-surface)', borderBottom: '1px solid var(--bill-border)',
  },
  controls: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0, paddingBlock: 12 },
  panel: { paddingBlock: 'var(--bill-gap)' },
  overview: { display: 'grid', gap: 'var(--bill-gap)' },
  card,
  section: { ...card, display: 'flex', flexDirection: 'column' },
  highlightCard: {
    ...card, background: 'var(--bill-primary)', borderColor: 'var(--bill-primary)',
    color: 'var(--bill-on-primary)',
    '--bill-secondary': 'light-dark(#ededed, #333)', '--bill-muted': 'light-dark(#a1a1a1, #4d4d4d)',
  },
  cardLabel: {
    display: 'flex', alignItems: 'center', gap: 8,
    color: 'var(--bill-secondary)', fontFamily: MONO, fontSize: 12, lineHeight: '16px',
  },
  cardValue: {
    marginTop: 12, fontSize: 'clamp(20px, 2.6cqi, 32px)', lineHeight: 1.25, fontWeight: 600,
    letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere',
  },
  hint: { marginTop: 4, color: 'var(--bill-muted)', fontSize: 12, lineHeight: '16px' },
  sectionTitle: { flexShrink: 0, margin: 0, fontSize: 20, lineHeight: '28px', fontWeight: 600, letterSpacing: '-0.6px' },
  sectionDescription: { margin: '4px 0 0', color: 'var(--bill-muted)', fontSize: 14, lineHeight: '20px' },
  chart: {
    width: '100%', maxHeight: 264, display: 'block', fontFamily: MONO,
  },
  chartWrap: { position: 'relative', marginTop: 'var(--bill-plot-gap, 16px)' },
  donutWrap: {
    position: 'relative', display: 'grid', gridTemplateColumns: 'var(--bill-donut-columns, repeat(2, minmax(0, 1fr)))',
    alignItems: 'center', gap: 'var(--bill-gap)', marginTop: 'var(--bill-plot-gap, 16px)',
    minHeight: 'var(--bill-donut-min-height, 200px)', flex: 1,
  },
  donut: { width: '100%', maxWidth: 'var(--bill-donut-width, 224px)', display: 'block', justifySelf: 'center' },
  tooltip: {
    position: 'absolute', zIndex: 2, boxSizing: 'border-box', width: 'max-content',
    maxWidth: 'min(220px, 100%)', padding: '8px 12px',
    border: '1px solid var(--bill-border)', borderRadius: 6,
    background: 'var(--bill-surface)', color: 'var(--bill-text)',
    boxShadow: '0 2px 2px #0000000a, 0 8px 16px -4px #0000000a',
    fontFamily: MONO, fontSize: 12, lineHeight: '16px',
    pointerEvents: 'none', fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere',
  },
  empty: {
    minHeight: 160, display: 'grid', placeItems: 'center', margin: '16px 0 0',
    border: '1px dashed var(--bill-border)', borderRadius: 8, background: 'var(--bill-page)',
    color: 'var(--bill-muted)', textAlign: 'center', padding: 16,
  },
  error: {
    ...card, borderColor: 'var(--bill-error-border)', display: 'flex', flexWrap: 'wrap',
    alignItems: 'center', justifyContent: 'space-between', gap: 12,
  },
  errorTitle: { color: 'var(--bill-error)', fontWeight: 600 },
  tableWrap: { overflow: 'auto', maxHeight: 'min(62vh, 640px)', marginTop: 16, border: '1px solid var(--bill-border)', borderRadius: 8 },
  table: { width: '100%', minWidth: 640, borderCollapse: 'collapse', fontSize: 14 },
  tableHeader: { position: 'sticky', top: 0, background: 'var(--bill-page)', color: 'var(--bill-secondary)', fontFamily: MONO, fontSize: 12 },
  column: { padding: '8px 12px', textAlign: 'left', fontWeight: 400 },
  cell: { padding: '12px', borderTop: '1px solid var(--bill-border)', textAlign: 'left' },
  amount: { textAlign: 'right', fontFamily: MONO, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' },
  pagination: {
    display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
    gap: 12, marginTop: 16, fontSize: 12, color: 'var(--bill-muted)',
  },
  pageControls: { display: 'flex', alignItems: 'center', gap: 4, marginInlineStart: 'auto' },
  pageNumber: { minWidth: 28, fontVariantNumeric: 'tabular-nums' },
  legend: { display: 'grid', minWidth: 0 },
  legendRow: {
    display: 'grid', gridTemplateColumns: '12px minmax(0, 1fr) auto', alignItems: 'center',
    boxSizing: 'border-box', height: LEGEND_ROW_HEIGHT, gap: 6,
    fontSize: 12, lineHeight: '16px', paddingInline: 4, borderRadius: 6,
  },
  legendPager: {
    display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4,
    height: LEGEND_PAGER_HEIGHT, paddingTop: 4, boxSizing: 'border-box', fontFamily: MONO, fontSize: 12,
  },
  legendPageButton: { minWidth: 24, minHeight: 24, height: 24, padding: 0 },
  legendValue: { color: 'var(--bill-muted)', fontFamily: MONO },
  seriesLegend: { display: 'flex', flexShrink: 0, justifyContent: 'center', gap: 16, fontSize: 12, color: 'var(--bill-secondary)' },
}

function currency(value) {
  return `¥${Number(value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function percent(value) {
  return `${Number(value || 0).toFixed(1)}%`
}

function shortCurrency(value) {
  const amount = Number(value || 0)
  return Math.abs(amount) >= 10000 ? `¥${(amount / 10000).toFixed(1)}万` : `¥${Math.round(amount).toLocaleString('zh-CN')}`
}

function displayTime(value) {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: BUSINESS_TIME_ZONE,
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function Section({ title, description, children }) {
  return jsxs('section', {
    style: styles.section,
    children: [
      jsx('h2', { style: styles.sectionTitle, children: title }),
      description ? jsx('p', { style: styles.sectionDescription, children: description }) : null,
      children,
    ],
  })
}

function SummaryCard({ icon, label, value, hint, highlight }) {
  return jsxs('div', {
    style: highlight ? styles.highlightCard : styles.card,
    children: [
      jsxs('div', { style: styles.cardLabel, children: [jsx(Codicon, { name: icon, 'aria-hidden': true }), label] }),
      jsx('div', { style: styles.cardValue, children: value }),
      jsx('div', { style: styles.hint, children: hint }),
    ],
  })
}

function EmptyChart() {
  return jsx('div', { style: styles.empty, children: '暂无数据' })
}

function tooltipPosition(event) {
  const root = event.currentTarget.closest('[data-chart-root]')
  if (!root) return { x: 0, y: 0, flipY: false }
  const rootRect = root.getBoundingClientRect()
  const targetRect = event.currentTarget.getBoundingClientRect()
  const clientX = Number.isFinite(event.clientX) ? event.clientX : targetRect.left + targetRect.width / 2
  const clientY = Number.isFinite(event.clientY) ? event.clientY : targetRect.top + targetRect.height / 2
  const x = clientX - rootRect.left
  const y = clientY - rootRect.top
  return { x, y, flipY: y > rootRect.height - 85 }
}

function ChartTooltip({ pointer, children }) {
  const translateY = pointer.flipY ? 'calc(-100% - 12px)' : '12px'
  return jsx('div', {
    role: 'tooltip',
    style: {
      ...styles.tooltip, left: `clamp(0px, ${pointer.x + 12}px, 100% - 220px)`,
      top: pointer.y, transform: `translateY(${translateY})`,
    },
    children,
  })
}

function Dot({ x, y, radius = DOT_RADIUS, opacity, stroke, strokeWidth }) {
  return jsx('circle', { cx: x, cy: y, r: radius, opacity, stroke, strokeWidth })
}

function dotAppearance(depth) {
  const strength = depth ** 0.85
  return {
    radius: 0.55 + (DOT_RADIUS - 0.55) * strength,
    opacity: 0.16 + 0.84 * strength,
  }
}

function DotSwatch({ color }) {
  return jsx('svg', {
    width: 12, height: 12, viewBox: '0 0 12 12', fill: color, 'aria-hidden': true,
    children: [2, 6, 10].flatMap((x) => [2, 6, 10].map((y) => jsx(Dot, { x, y, radius: 1.15 }, `${x}:${y}`))),
  })
}

const AREA_SERIES = [
  { key: 'lastYearCumulative', label: '去年同期', color: COMPARISON },
  { key: 'cumulative', label: '今年', color: ACCENT },
]

function areaColumns(points, baseline) {
  const columns = new Map()
  for (const [index, [x, y]] of points.entries()) {
    const column = Math.round(x / DOT_PITCH)
    columns.set(column, Math.round((baseline - y) / DOT_PITCH))
    if (index === 0) continue
    const [previousX, previousY] = points[index - 1]
    const previousColumn = Math.round(previousX / DOT_PITCH)
    for (let cell = previousColumn + 1; cell < column; cell++) {
      const fraction = (cell - previousColumn) / (column - previousColumn)
      const edge = previousY + (y - previousY) * fraction
      columns.set(cell, Math.round((baseline - edge) / DOT_PITCH))
    }
  }
  return columns
}

function areaDots(rows, x, y) {
  const baseline = y(0)
  const [previous, current] = AREA_SERIES.map(({ key }) => areaColumns(
    rows.filter((item) => item[key] !== null).map((item) => [x(item.month), y(item[key])]),
    baseline,
  ))
  const fills = [[], []]
  const outlines = [[], []]
  const sharedOutline = []
  for (const column of new Set([...previous.keys(), ...current.keys()])) {
    const edges = [previous.get(column), current.get(column)]
    const [previousRow = 0, currentRow = 0] = edges
    const dotX = column * DOT_PITCH
    for (let row = Math.min(0, previousRow, currentRow); row <= Math.max(0, previousRow, currentRow); row++) {
      if (row === 0 || edges.includes(row)) continue
      const inCurrent = Math.sign(row) === Math.sign(currentRow) && Math.abs(row) < Math.abs(currentRow)
      const edgeRow = inCurrent ? currentRow : previousRow
      const { radius, opacity } = dotAppearance(Math.abs(row / edgeRow))
      fills[Number(inCurrent)].push(jsx(Dot, {
        x: dotX, y: baseline - row * DOT_PITCH,
        radius: radius * 0.82, opacity: opacity * (inCurrent ? 0.55 : 0.26),
      }, `${column}:${row}`))
    }

    if (edges[0] !== undefined && edges[0] === edges[1]) {
      sharedOutline.push(jsx(Dot, {
        x: dotX, y: baseline - edges[0] * DOT_PITCH, radius: 1.85, stroke: COMPARISON, strokeWidth: 1.1,
      }, column))
    } else {
      for (const [index, edge] of edges.entries()) {
        if (edge === undefined) continue
        outlines[index].push(jsx(Dot, { x: dotX, y: baseline - edge * DOT_PITCH }, column))
      }
    }
  }

  return [
    ...AREA_SERIES.map(({ key, color }, index) => jsx('g', {
      fill: color, 'aria-hidden': true, 'data-area-fill': key, children: fills[index],
    }, `fill-${key}`)),
    ...AREA_SERIES.map(({ key, color }, index) => jsx('g', {
      fill: color, 'aria-hidden': true, 'data-area-outline': key, children: outlines[index],
    }, `outline-${key}`)),
    jsx('g', { fill: ACCENT, 'aria-hidden': true, 'data-area-outline': 'shared', children: sharedOutline }, 'shared'),
  ]
}

function DotBar({ center, start, end, color, highlighted }) {
  const rows = Math.max(1, Math.round(Math.abs(end - start) / DOT_PITCH))
  const direction = Math.sign(end - start)
  return jsx('g', {
    fill: color, opacity: highlighted ? 1 : 0.86, 'aria-hidden': true,
    children: Array.from({ length: rows }, (_, row) => {
      const distance = Math.min(Math.abs(end - start), (row + 0.5) * DOT_PITCH)
      const y = start + direction * distance
      const appearance = dotAppearance((row + 1) / rows)
      return [-DOT_PITCH, 0, DOT_PITCH].map((offset) => jsx(Dot, {
        x: center + offset, y, ...appearance,
      }, `${row}:${offset}`))
    }),
  })
}

function AreaChart({ months }) {
  const [hoveredMonth, setHoveredMonth] = useState(null)
  const [pointer, setPointer] = useState(null)
  const width = 480
  const height = 220
  const padding = { left: 64, right: 18, top: 18, bottom: 28 }
  const { rows, x, y, min, max, dots } = useMemo(() => {
    const rows = months.filter((item) => item.cumulative !== null || item.lastYearCumulative !== null)
    const values = rows.flatMap((item) => [item.cumulative, item.lastYearCumulative]).filter((value) => value !== null)
    const max = Math.max(...values, 1)
    const min = Math.min(...values, 0)
    const x = (month) => padding.left + ((month - 1) / 11) * (width - padding.left - padding.right)
    const y = (value) => padding.top + (max - value) / (max - min) * (height - padding.top - padding.bottom)
    return { rows, x, y, min, max, dots: areaDots(rows, x, y) }
  }, [months])
  if (!rows.length) return jsx(EmptyChart, {})
  const hitWidth = x(2) - x(1)
  const hovered = rows.find((item) => item.month === hoveredMonth)
  const ticks = [0]
  for (const value of [max, min, (max + min) / 2]) {
    if (ticks.every((tick) => Math.abs(y(tick) - y(value)) >= 16)) ticks.push(value)
  }
  const grid = ticks.map((value) => {
    const yy = y(value)
    return jsxs(Fragment, {
      children: [
        jsx('line', { x1: padding.left, x2: width - padding.right, y1: yy, y2: yy, stroke: 'var(--bill-border)' }),
        jsx('text', { x: padding.left - 8, y: yy + 4, textAnchor: 'end', fill: 'var(--bill-muted)', fontSize: 11, children: shortCurrency(value) }),
      ],
    }, value)
  })
  const showMonth = (item, event) => {
    setHoveredMonth(item.month)
    setPointer(tooltipPosition(event))
  }
  const clearMonth = () => {
    setHoveredMonth(null)
    setPointer(null)
  }
  return jsxs('div', { className: 'hermes-bill-cartesian-layout', style: styles.chartWrap, 'data-chart-root': true, onMouseLeave: clearMonth, children: [
    jsxs('svg', {
      viewBox: `0 0 ${width} ${height}`, style: styles.chart, role: 'group', 'aria-label': '累计净支出点阵面积图',
      'data-dot-chart': 'area',
      children: [
        ...grid,
        ...dots,
        hovered ? jsx('line', {
          x1: x(hovered.month), x2: x(hovered.month), y1: padding.top, y2: height - padding.bottom,
          stroke: ACCENT, strokeWidth: 1, strokeDasharray: '4 3', opacity: 0.75,
        }) : null,
        ...AREA_SERIES.map(({ key, color }) => hovered?.[key] != null && jsx('circle', {
          cx: x(hovered.month),
          cy: y(hovered[key]),
          r: 4, fill: color, stroke: 'var(--bill-surface)', strokeWidth: 1, 'aria-hidden': true,
        }, `highlight-${key}`)),
        ...MONTHS.map((month) => jsx('text', { x: x(month), y: height - 8, textAnchor: 'middle', fill: 'var(--bill-muted)', fontSize: 11, children: month }, month)),
        ...rows.map((item) => jsx('rect', {
          x: x(item.month) - hitWidth / 2, y: padding.top,
          width: hitWidth, height: height - padding.top - padding.bottom,
          fill: 'transparent', tabIndex: 0, role: 'button',
          'aria-label': `${item.month}月，今年 ${item.cumulative === null ? '无数据' : currency(item.cumulative)}，去年同期 ${item.lastYearCumulative === null ? '无数据' : currency(item.lastYearCumulative)}`,
          style: { cursor: 'crosshair' },
          onMouseEnter: (event) => showMonth(item, event), onMouseMove: (event) => showMonth(item, event), onMouseLeave: clearMonth,
          onFocus: (event) => showMonth(item, event), onBlur: clearMonth,
        }, `hit-${item.month}`)),
      ],
    }),
    jsx('div', {
      style: styles.seriesLegend,
      children: AREA_SERIES.map(({ key, label, color }) => jsxs('span', {
        style: { display: 'inline-flex', alignItems: 'center', gap: 5 },
        children: [jsx(DotSwatch, { color }), label],
      }, key)),
    }),
    hovered && pointer ? jsx(ChartTooltip, {
      pointer,
      children: jsxs('div', { children: [
        jsx('div', { style: { fontWeight: 600 }, children: `${hovered.month} 月` }),
        jsx('div', { children: `去年同期：${hovered.lastYearCumulative === null ? '--' : currency(hovered.lastYearCumulative)}` }),
        jsx('div', { children: `今年：${hovered.cumulative === null ? '--' : currency(hovered.cumulative)}` }),
      ] }),
    }) : null,
  ] })
}

function BarChart({ months }) {
  const [hoveredMonth, setHoveredMonth] = useState(null)
  const [pointer, setPointer] = useState(null)
  const populated = months.filter((item) => item.amount !== null)
  if (!populated.length) return jsx(EmptyChart, {})
  const width = 480
  const height = 220
  const padding = { left: 64, right: 18, top: 18, bottom: 28 }
  const max = Math.max(BUDGET, ...populated.map((item) => item.amount), 1)
  const min = Math.min(0, ...populated.map((item) => item.amount))
  const plotWidth = width - padding.left - padding.right
  const step = plotWidth / 12
  const y = (value) => padding.top + (max - value) / (max - min) * (height - padding.top - padding.bottom)
  const baseline = y(0)
  const budgetY = y(BUDGET)
  const hovered = months.find((item) => item.month === hoveredMonth && item.amount !== null)
  const showMonth = (item, event) => {
    setHoveredMonth(item.month)
    setPointer(tooltipPosition(event))
  }
  const clearMonth = () => {
    setHoveredMonth(null)
    setPointer(null)
  }
  return jsxs('div', { className: 'hermes-bill-cartesian-layout', style: styles.chartWrap, 'data-chart-root': true, onMouseLeave: clearMonth, children: [
    jsxs('svg', {
      viewBox: `0 0 ${width} ${height}`, style: styles.chart, role: 'group', 'aria-label': '每月净支出点阵柱状图',
      'data-dot-chart': 'bar',
      children: [
        jsx('line', { x1: padding.left, x2: width - padding.right, y1: baseline, y2: baseline, stroke: 'var(--bill-border)' }),
        jsx('text', { x: padding.left - 8, y: baseline + 4, textAnchor: 'end', fill: 'var(--bill-muted)', fontSize: 11, children: '¥0' }),
        ...months.map((item) => {
          const center = padding.left + (item.month - 0.5) * step
          return jsxs(Fragment, {
            children: [
              item.amount === null ? null : jsx(DotBar, {
                center, start: baseline, end: y(item.amount),
                color: item.amount >= BUDGET ? BUDGET_COLOR : ACCENT,
                highlighted: hoveredMonth === item.month,
              }),
              jsx('text', { x: center, y: height - 8, textAnchor: 'middle', fill: 'var(--bill-muted)', fontSize: 11, children: item.month }),
              item.amount === null ? null : jsx('rect', {
                x: padding.left + (item.month - 1) * step, y: padding.top, width: step, height: height - padding.top - padding.bottom,
                fill: 'transparent', tabIndex: 0, role: 'button', 'aria-label': `${item.month}月净支出 ${currency(item.amount)}`,
                style: { cursor: 'pointer' },
                onMouseEnter: (event) => showMonth(item, event), onMouseMove: (event) => showMonth(item, event), onMouseLeave: clearMonth,
                onFocus: (event) => showMonth(item, event), onBlur: clearMonth,
              }),
            ],
          }, item.month)
        }),
        jsx('line', {
          x1: padding.left, x2: width - padding.right, y1: budgetY, y2: budgetY,
          stroke: BUDGET_COLOR, strokeWidth: 1.5, strokeDasharray: '2 4', strokeLinecap: 'round', pointerEvents: 'none',
        }),
        jsx('text', {
          x: padding.left - 8, y: budgetY + 4, textAnchor: 'end', fill: BUDGET_COLOR, fontSize: 11, pointerEvents: 'none', children: shortCurrency(BUDGET),
        }),
      ],
    }),
    hovered && pointer ? jsx(ChartTooltip, {
      pointer,
      children: `${hovered.month} 月净支出：${currency(hovered.amount)}`,
    }) : null,
  ] })
}

function donutAngle(dx, dy) {
  return (Math.atan2(dy, dx) / (2 * Math.PI) + 1.25) % 1
}

const DONUT_DOTS = []
const donutGridRadius = Math.floor(DONUT_OUTER / DOT_PITCH)
for (let col = -donutGridRadius; col <= donutGridRadius; col++) {
  for (let row = -donutGridRadius; row <= donutGridRadius; row++) {
    const dx = col * DOT_PITCH
    const dy = row * DOT_PITCH
    const distance = Math.hypot(dx, dy)
    if (distance < DONUT_INNER || distance > DONUT_OUTER) continue
    const ringPosition = (distance - DONUT_INNER) / (DONUT_OUTER - DONUT_INNER)
    const ringDepth = 1 - Math.abs(2 * ringPosition - 1)
    DONUT_DOTS.push({
      x: DONUT_CENTER + dx, y: DONUT_CENTER + dy, angle: donutAngle(dx, dy),
      ...dotAppearance(0.45 + 0.55 * ringDepth),
    })
  }
}

function DonutChart({ categories, categoryColors, total, label }) {
  const layoutRef = useRef(null)
  const [hoveredType, setHoveredType] = useState(null)
  const [pointer, setPointer] = useState(null)
  const [legendPage, setLegendPage] = useState(0)
  const [legendPageSize, setLegendPageSize] = useState(LEGEND_PAGE_SIZE)
  useEffect(() => {
    const layout = layoutRef.current
    if (!layout) return
    const observer = new ResizeObserver(([entry]) => {
      if (!getComputedStyle(layout).getPropertyValue('--bill-fit-legend')) {
        setLegendPageSize(LEGEND_PAGE_SIZE)
        return
      }
      const { height } = entry.contentRect
      const fullLegendHeight = categories.length * LEGEND_ROW_HEIGHT
      const available = height >= fullLegendHeight ? height : height - LEGEND_PAGER_HEIGHT
      setLegendPageSize(Math.max(1, Math.floor(available / LEGEND_ROW_HEIGHT)))
    })
    observer.observe(layout)
    return () => observer.disconnect()
  }, [categories.length])
  const sectors = useMemo(() => {
    let end = 0
    const result = categories.map((category, index) => {
      end += category.amount / total
      return { ...category, end, color: categoryColors.get(category.type) ?? COLORS[index % COLORS.length], dots: [] }
    })
    for (const dot of DONUT_DOTS) {
      const sector = result.find((item) => dot.angle < item.end) ?? result.at(-1)
      sector?.dots.push(dot)
    }
    return result
  }, [categories, categoryColors, total])
  if (!sectors.length) return jsx(EmptyChart, {})

  const legendPages = Math.ceil(sectors.length / legendPageSize)
  const page = Math.min(legendPage, legendPages - 1)
  const firstItem = page * legendPageSize
  const hovered = sectors.find((sector) => sector.type === hoveredType)
  const showCategory = (event, type) => {
    setHoveredType(type)
    setPointer(tooltipPosition(event))
  }
  const clearCategory = () => {
    setHoveredType(null)
    setPointer(null)
  }
  const changeLegendPage = (nextPage) => {
    clearCategory()
    setLegendPage(nextPage)
  }
  const showSectorAtPointer = (event) => {
    const transform = event.currentTarget.getScreenCTM()
    if (!transform) return
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse())
    const dx = point.x - DONUT_CENTER
    const dy = point.y - DONUT_CENTER
    const radius = Math.hypot(dx, dy)
    if (radius < DONUT_INNER || radius > DONUT_OUTER) {
      clearCategory()
      return
    }
    const angle = donutAngle(dx, dy)
    const sector = sectors.find((item) => angle < item.end) ?? sectors.at(-1)
    showCategory(event, sector.type)
  }

  return jsxs('div', {
    className: 'hermes-bill-donut-layout',
    ref: layoutRef,
    style: styles.donutWrap,
    'data-chart-root': true,
    children: [
      jsxs('svg', {
        viewBox: '0 0 200 200', style: styles.donut,
        role: 'img', 'aria-label': label, 'data-dot-chart': 'donut',
        onPointerMove: showSectorAtPointer, onPointerLeave: clearCategory,
        children: [
          jsx('rect', { width: 200, height: 200, fill: 'transparent' }),
          ...sectors.map(({ type, color, dots }) => jsx('g', {
            fill: color, opacity: !hovered || hovered.type === type ? 1 : 0.28,
            style: { transition: 'opacity 120ms ease' }, 'aria-hidden': true,
            children: dots.map(({ x, y, radius, opacity }) => jsx(Dot, { x, y, radius, opacity }, `${x}:${y}`)),
          }, type)),
          jsx('text', { x: DONUT_CENTER, y: 94, textAnchor: 'middle', fill: 'var(--bill-muted)', fontSize: 12, children: '支出' }),
          jsx('text', { x: DONUT_CENTER, y: 115, textAnchor: 'middle', fill: 'var(--bill-text)', fontSize: 17, fontFamily: MONO, fontWeight: 600, children: shortCurrency(total) }),
        ],
      }),
      jsxs('div', { style: styles.legend, children: [
        ...sectors.slice(firstItem, firstItem + legendPageSize).map(({ type, color, count, amount, percent: share }) => jsxs('div', {
          style: { ...styles.legendRow, background: hovered?.type === type ? 'var(--bill-inset)' : 'transparent' },
          tabIndex: 0,
          'aria-label': `${type} ${currency(amount)}，占比 ${percent(share)}`,
          onPointerEnter: (event) => showCategory(event, type),
          onPointerMove: (event) => showCategory(event, type),
          onPointerLeave: clearCategory,
          onFocus: (event) => showCategory(event, type),
          onBlur: clearCategory,
          children: [
            jsx(DotSwatch, { color }),
            jsx('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, children: `${type} · ${count} 笔` }),
            jsx('span', { style: styles.legendValue, children: percent(share) }),
          ],
        }, type)),
        legendPages > 1 && jsxs('nav', { 'aria-label': `${label}图例分页`, style: styles.legendPager, children: [
          jsx(Button, {
            className: 'hermes-bill-action hermes-bill-page-action', size: 'sm', style: styles.legendPageButton,
            'aria-label': '上一组分类', disabled: page === 0, onClick: () => changeLegendPage(page - 1), children: '‹',
          }),
          jsx('span', { role: 'status', children: `${page + 1} / ${legendPages}` }),
          jsx(Button, {
            className: 'hermes-bill-action hermes-bill-page-action', size: 'sm', style: styles.legendPageButton,
            'aria-label': '下一组分类', disabled: page === legendPages - 1, onClick: () => changeLegendPage(page + 1), children: '›',
          }),
        ] }),
      ] }),
      hovered && pointer ? jsx(ChartTooltip, {
        pointer,
        children: `${hovered.type}：${currency(hovered.amount)}（${percent(hovered.percent)}）`,
      }) : null,
    ],
  })
}

function TransactionsTable({ records }) {
  if (!records.length) {
    return jsx('p', { role: 'status', style: styles.empty, children: '本月暂无交易' })
  }
  return jsx('div', { role: 'region', 'aria-label': '月度交易列表', tabIndex: 0, style: styles.tableWrap, children: jsxs('table', {
    style: styles.table,
    children: [
      jsx('thead', { children: jsxs('tr', { style: styles.tableHeader, children: [
        jsx('th', { scope: 'col', style: styles.column, children: '时间' }),
        jsx('th', { scope: 'col', style: styles.column, children: '交易对方' }),
        jsx('th', { scope: 'col', style: styles.column, children: '分类' }),
        jsx('th', { scope: 'col', style: styles.column, children: '收支' }),
        jsx('th', { scope: 'col', style: styles.column, children: '支付方式' }),
        jsx('th', { scope: 'col', style: { ...styles.column, ...styles.amount }, children: '金额' }),
      ] }) }),
      jsx('tbody', { children: records.map((record) => jsxs('tr', { children: [
        jsx('td', { style: { ...styles.cell, whiteSpace: 'nowrap', fontFamily: MONO, color: 'var(--bill-muted)' }, children: displayTime(record.transaction_time) }),
        jsxs('td', { style: { ...styles.cell, overflowWrap: 'anywhere' }, children: [
          record.counterparty,
          record.item && record.item !== record.category && record.item !== record.counterparty
            ? jsx('div', { style: styles.hint, children: record.item }) : null,
        ] }),
        jsx('td', { style: styles.cell, children: record.category }),
        jsx('td', { style: { ...styles.cell, whiteSpace: 'nowrap' }, children: record.direction }),
        jsx('td', { style: { ...styles.cell, overflowWrap: 'anywhere' }, children: record.payment_method || '—' }),
        jsx('td', {
          style: { ...styles.cell, ...styles.amount, color: record.direction === '收入' ? 'var(--bill-income)' : 'var(--bill-text)' },
          children: `${AMOUNT_SIGNS[record.direction] ?? ''}${currency(record.amount)}`,
        }),
      ] }, record.transaction_id)) }),
    ],
  }) })
}

function pageNumbers(current, total) {
  if (total <= 8) return Array.from({ length: total }, (_, index) => index + 1)
  const start = Math.max(2, Math.min(current - 1, total - 3))
  return [1, ...(start > 2 ? ['earlier'] : []), start, start + 1, start + 2,
    ...(start + 2 < total - 1 ? ['later'] : []), total]
}

function TransactionPagination({ page, totalPages, total, pageSize, count, onChange, pending }) {
  if (!total) return null
  const first = (page - 1) * pageSize + 1
  const last = first + count - 1
  const format = (value) => value.toLocaleString('zh-CN')
  return jsxs('div', {
    className: 'hermes-bill-pagination', style: styles.pagination,
    children: [
      jsx('span', { role: 'status', children: `显示第 ${format(first)}–${format(last)} 笔，共 ${format(total)} 笔` }),
      totalPages > 1 && jsxs('nav', { 'aria-label': '交易分页', style: styles.pageControls, children: [
        jsx(Button, {
          className: 'hermes-bill-action hermes-bill-page-action', size: 'sm', variant: 'ghost', disabled: pending || page <= 1,
          onClick: () => onChange(page - 1), children: '上一页',
        }),
        jsx('span', { className: 'hermes-bill-page-status', children: `${page} / ${totalPages}` }),
        ...pageNumbers(page, totalPages).map((item) => typeof item === 'number'
          ? jsx(Button, {
            className: 'hermes-bill-action hermes-bill-page-action hermes-bill-page-number',
            style: styles.pageNumber, size: 'sm', variant: 'ghost',
            'aria-label': `第 ${item} 页`, 'aria-current': page === item ? 'page' : undefined,
            disabled: pending, onClick: () => onChange(item), children: item,
          }, item)
          : jsx('span', { className: 'hermes-bill-page-number', 'aria-hidden': true, children: '…' }, item)),
        jsx(Button, {
          className: 'hermes-bill-action hermes-bill-page-action', size: 'sm', variant: 'ghost', disabled: pending || page >= totalPages,
          onClick: () => onChange(page + 1), children: '下一页',
        }),
      ] }),
    ],
  })
}

function DashboardFrame({ header, children }) {
  return jsxs('main', {
    className: 'hermes-bill-dashboard', style: styles.root, 'aria-label': '账单',
    children: [jsx('style', { children: dashboardCss }), header, children],
  })
}

function DashboardOverview({ data, year }) {
  const { summary } = data
  const top = summary.topCategory
  const yearLabel = year === new Date().getFullYear() ? '今年' : `${year} 年`
  const categoryColors = useMemo(() => new Map(
    data.categories.map(({ type }, index) => [type, COLORS[index % COLORS.length]]),
  ), [data.categories])
  return jsxs('div', { className: 'hermes-bill-overview', style: styles.overview, children: [
    jsx('section', { className: 'hermes-bill-summary', 'aria-label': '账单摘要', children: [
      jsx(SummaryCard, { icon: 'credit-card', label: '累计净支出', value: currency(summary.totalExpense), hint: `${yearLabel}已统计 ${summary.monthsWithData || 0} 个月`, highlight: true }, 'net'),
      jsx(SummaryCard, { icon: 'graph-line', label: '月均净支出', value: currency(summary.averageMonthlyExpense), hint: summary.peakMonth ? `峰值出现在 ${summary.peakMonth.label}` : '暂无峰值月份' }, 'average'),
      jsx(SummaryCard, { icon: 'pie-chart', label: '最大分类', value: top ? `${top.type} ${percent(top.percent)}` : '--', hint: top ? `${currency(top.amount)} / ${top.count} 笔` : '暂无分类' }, 'category'),
      jsx(SummaryCard, { icon: 'list-unordered', label: '交易笔数', value: Number(summary.transactionCount || 0).toLocaleString('zh-CN'), hint: `${yearLabel}全部交易` }, 'count'),
    ] }),
    jsx('section', { className: 'hermes-bill-content', 'aria-label': '支出统计', children: [
      jsx(Section, { title: `${yearLabel}累计支出（净）`, children: jsx(AreaChart, { months: data.months || [] }) }, 'area'),
      jsx(Section, { title: '合计支出分类', children: jsx(DonutChart, { label: '年度支出分类点阵环形图', categories: data.categories || [], categoryColors, total: summary.grossExpense || 0 }) }, 'annual'),
      jsx(Section, { title: '每月支出', children: jsx(BarChart, { months: data.months || [] }) }, 'bars'),
      jsx(Section, { title: '月度支出分类', children: jsx(DonutChart, { label: '月度支出分类点阵环形图', categories: data.monthlyCategories || [], categoryColors, total: data.monthlyGrossExpense || 0 }) }, 'monthly'),
    ] }),
  ] })
}

function PeriodSelect({ label, options, value, suffix, onChange }) {
  return jsxs(Select, {
    value: value == null ? '' : String(value),
    onValueChange: (selected) => onChange(Number(selected)),
    children: [
      jsx(SelectTrigger, {
        className: 'hermes-bill-action hermes-bill-period-select', size: 'sm', 'aria-label': label,
        children: jsx(SelectValue, { placeholder: label }),
      }),
      jsx(SelectContent, {
        align: 'end',
        children: options.map((option) => jsx(SelectItem, {
          value: String(option), children: `${option} ${suffix}`,
        }, option)),
      }),
    ],
  })
}

function DashboardTabs({ id, value, onChange }) {
  function handleKey(event) {
    const index = TABS.findIndex((tab) => tab.id === value)
    const nextIndex = {
      ArrowLeft: (index + TABS.length - 1) % TABS.length,
      ArrowRight: (index + 1) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    }[event.key]
    if (nextIndex === undefined) return
    event.preventDefault()
    onChange(TABS[nextIndex].id)
    event.currentTarget.children[nextIndex].focus()
  }

  return jsx('div', {
    className: 'hermes-bill-tabs', role: 'tablist', 'aria-label': '账单视图',
    onKeyDown: handleKey,
    children: TABS.map((tab) => jsx('button', {
      type: 'button', role: 'tab', id: `${id}-${tab.id}-tab`, 'aria-controls': `${id}-${tab.id}-panel`,
      'aria-selected': value === tab.id, tabIndex: value === tab.id ? 0 : -1,
      onClick: () => onChange(tab.id), children: tab.label,
    }, tab.id)),
  })
}

function BillPanel({ query, resource, tab, year, month, setPage }) {
  if (query.error && !query.data) {
    const message = query.error instanceof Error ? query.error.message : '远程账单服务不可用'
    const hint = tab === 'transactions'
      ? '请确认远程 Hermes 已更新账单插件。'
      : '请确认远程 Agent 插件已安装并启用。'
    return jsxs('div', {
      style: styles.error, role: 'alert',
      children: [
        jsxs('div', { children: [
          jsx('div', { style: styles.errorTitle, children: tab === 'transactions' ? '无法读取交易明细' : '无法连接远程账单服务' }),
          jsx('div', { style: styles.hint, children: `${message}。${hint}` }),
        ] }),
        jsx(Button, { className: 'hermes-bill-action hermes-bill-action-primary', size: 'sm', onClick: () => query.refetch(), children: '重试' }),
      ],
    })
  }

  if (!query.data || resource !== tab) {
    return jsx('div', { role: 'status', style: styles.empty, children: '正在读取远程账单…' })
  }

  if (tab === 'transactions') {
    const { transactions: records, page, pageSize, total, totalPages } = query.data
    return jsx(Section, {
      title: `${year} 年 ${month} 月交易`,
      description: total == null ? `共 ${records.length.toLocaleString('zh-CN')} 笔 · 按交易时间倒序` : '按交易时间倒序',
      children: jsxs('div', { 'aria-busy': query.isPlaceholderData, children: [
        jsx(TransactionsTable, { records }, `${year}-${month}-${page}`),
        jsx(TransactionPagination, { page, pageSize, total, totalPages, count: records.length, onChange: setPage, pending: query.isPlaceholderData }),
      ] }),
    })
  }

  return jsx(DashboardOverview, { data: query.data, year })
}

function createDashboard(ctx) {
  return function BillDashboard() {
    const id = useId()
    const [tab, setTab] = useState('overview')
    const [year, setYear] = useState(null)
    const [month, setMonth] = useState(null)
    const [page, setPage] = useState(1)
    const [availableYears, setAvailableYears] = useState([])
    const resource = tab === 'transactions' && (!year || !month) ? 'overview' : tab
    const params = new URLSearchParams()
    if (year) params.set('year', String(year))
    if (month) params.set('month', String(month))
    const transactionPage = resource === 'transactions' ? page : null
    if (transactionPage !== null) {
      params.set('page', String(transactionPage))
      params.set('page_size', String(TRANSACTIONS_PAGE_SIZE))
    }
    const search = params.toString()
    const query = useQuery({
      queryKey: [ctx.source, resource, year, month, transactionPage],
      queryFn: () => ctx.rest(`/${resource}${search ? `?${search}` : ''}`),
      placeholderData: (previous) => resource === 'transactions' && previous?.total != null
        && previous.year === year && previous.month === month ? previous : undefined,
      refetchInterval: 30000,
      refetchOnWindowFocus: true,
      retry: 1,
    })
    const overview = resource === 'overview' ? query.data : undefined
    useEffect(() => {
      if (!overview) return
      setYear((selected) => selected ?? overview.selectedYear)
      setMonth((selected) => selected ?? overview.selectedMonth)
      setAvailableYears(overview.availableYears.length ? overview.availableYears : [overview.selectedYear])
    }, [overview])
    const returnedPage = resource === 'transactions' && !query.isPlaceholderData ? query.data?.page : undefined
    useEffect(() => {
      if (returnedPage != null) setPage(returnedPage)
    }, [returnedPage])

    const selectedYear = year ?? overview?.selectedYear
    const selectedMonth = month ?? overview?.selectedMonth
    const years = overview?.availableYears?.length ? overview.availableYears : availableYears
    return jsx(DashboardFrame, {
      header: jsx('header', { style: styles.header, children: jsxs('div', {
        className: 'hermes-bill-toolbar', style: styles.shell, children: [
          jsx(DashboardTabs, { id, value: tab, onChange: setTab }),
          jsxs('div', { style: styles.controls, role: 'group', 'aria-label': '全局年月筛选', children: [
            jsx(PeriodSelect, {
              label: '年份', options: years.length ? years : selectedYear ? [selectedYear] : [],
              value: selectedYear, suffix: '年', onChange: (value) => { setYear(value); setPage(1) },
            }),
            jsx(PeriodSelect, {
              label: '月份', options: MONTHS,
              value: selectedMonth, suffix: '月', onChange: (value) => { setMonth(value); setPage(1) },
            }),
            jsx(Button, {
              className: 'hermes-bill-action hermes-bill-action-primary', size: 'sm',
              disabled: query.isFetching, onClick: () => query.refetch(),
              children: query.isFetching ? '刷新中…' : '刷新',
            }),
          ] }),
        ],
      }) }),
      children: jsx('div', {
        className: tab === 'overview' ? 'hermes-bill-overview-shell' : undefined,
        style: { ...styles.shell, ...styles.panel }, children: TABS.map((item) => jsx('div', {
        role: 'tabpanel', id: `${id}-${item.id}-panel`, 'aria-labelledby': `${id}-${item.id}-tab`,
        hidden: item.id !== tab, tabIndex: item.id === tab ? 0 : -1,
        children: item.id === tab ? jsx(BillPanel, {
          query, resource, tab, year: selectedYear, month: selectedMonth, setPage,
        }) : null,
      }, item.id)) }),
    })
  }
}

export default {
  id: 'hermes-bill',
  name: '账单',
  defaultEnabled: true,
  register(ctx) {
    const Dashboard = createDashboard(ctx)
    const path = '/bills'

    ctx.registerMany([
      {
        id: 'page',
        area: ROUTES_AREA,
        data: { path },
        render: () => jsx(Dashboard, {}),
      },
      {
        id: 'nav',
        area: SIDEBAR_NAV_AREA,
        order: 50,
        data: { path, label: '账单', codicon: 'credit-card' },
      },
      {
        id: 'open',
        area: PALETTE_AREA,
        data: {
          id: 'hermes-bill.open',
          label: '打开账单',
          keywords: ['bill', '账单', '消费', '支出'],
          run: () => host.navigate(path),
        },
      },
    ])
  },
}
