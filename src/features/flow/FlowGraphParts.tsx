import { css } from '@kasegao/dads-ui/css';
import { useEffect, useRef } from 'react';
import type { FlowGraph, FlowScreen, FlowScreenEdge, FlowVariant } from './FlowViewModel';

type ReadyGraph = Extract<FlowGraph, { type: 'ready' }>;

// Card dimensions. They mirror the styles so that arrow coordinates can be computed
const CARD_WIDTH = 232;
const HEADER_HEIGHT = 40;
const ROW_HEIGHT = 32;
const CARD_PADDING = 8;
const COLUMN_GAP = 136;
const ROW_GAP = 40;
const MARGIN = 32;
const LOOP_BULGE = 56;
const LABEL_HEIGHT = 14;

type Box = { x: number; y: number; width: number; height: number };
type Point = { x: number; y: number };

/**
 * Picks a column by the number of transitions from the first screen, and stacks screens in the same column.
 * Coordinates are never stored; they are computed from the graph every time.
 */
function layoutScreens(screens: FlowScreen[], edges: FlowScreenEdge[]) {
  const depth = new Map<string, number>();
  for (const root of screens) {
    if (depth.has(root.id)) continue;
    depth.set(root.id, 0);
    const queue = [root.id];
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      for (const edge of edges) {
        if (edge.from !== id || depth.has(edge.to)) continue;
        depth.set(edge.to, (depth.get(id) ?? 0) + 1);
        queue.push(edge.to);
      }
    }
  }

  const boxes = new Map<string, Box>();
  const nextY = new Map<number, number>();
  let width = 0;
  let height = 0;
  for (const screen of screens) {
    const column = depth.get(screen.id) ?? 0;
    const box: Box = {
      x: MARGIN + column * (CARD_WIDTH + COLUMN_GAP),
      y: nextY.get(column) ?? MARGIN,
      width: CARD_WIDTH,
      height: HEADER_HEIGHT + screen.variants.length * ROW_HEIGHT + CARD_PADDING,
    };
    boxes.set(screen.id, box);
    nextY.set(column, box.y + box.height + ROW_GAP);
    width = Math.max(width, box.x + box.width);
    height = Math.max(height, box.y + box.height);
  }
  // Leave room for in-screen arrows and labels that leave the rightmost screen
  return { boxes, width: width + MARGIN + 160, height: height + MARGIN };
}

/** A curve from the `from` box to the `to` box. The sides it leaves and enters depend on their horizontal order */
function connect(from: Box, fromY: number, to: Box, toY: number) {
  let start: Point;
  let end: Point;
  let c1: Point;
  let c2: Point;
  const loop = to.x === from.x;
  if (loop) {
    // Within a column, connect with a line that bulges to the right
    start = { x: from.x + from.width, y: fromY };
    end = { x: to.x + to.width, y: toY };
    c1 = { x: start.x + LOOP_BULGE, y: fromY };
    c2 = { x: end.x + LOOP_BULGE, y: toY };
  } else {
    const forward = to.x > from.x;
    start = { x: forward ? from.x + from.width : from.x, y: fromY };
    end = { x: forward ? to.x : to.x + to.width, y: toY };
    const reach = Math.max(48, Math.abs(end.x - start.x) / 2) * (forward ? 1 : -1);
    c1 = { x: start.x + reach, y: fromY };
    c2 = { x: end.x - reach, y: toY };
  }
  return {
    d: `M${start.x},${start.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${end.x},${end.y}`,
    middle: {
      x: (start.x + 3 * c1.x + 3 * c2.x + end.x) / 8,
      y: (start.y + 3 * c1.y + 3 * c2.y + end.y) / 8,
    },
    loop,
  };
}

type Label = { text: string; anchor: 'start' | 'middle'; x: number; y: number; width: number };

/** When labels overlap, push the lower one further down */
function separateLabels(labels: Label[]) {
  const left = (label: Label) => (label.anchor === 'start' ? label.x : label.x - label.width / 2);
  const placed: Label[] = [];
  for (const label of [...labels].sort((a, b) => a.y - b.y)) {
    for (const other of placed) {
      const overlapsX =
        left(label) < left(other) + other.width && left(other) < left(label) + label.width;
      if (overlapsX && label.y < other.y + LABEL_HEIGHT) label.y = other.y + LABEL_HEIGHT;
    }
    placed.push(label);
  }
}

const graphRoot = css({ position: 'relative' });
// Drawn in front of the cards so that arrow labels stay readable over a neighboring card
const edgeLayer = css({ position: 'absolute', inset: '0', pointerEvents: 'none' });
const screenEdge = css({ fill: '[none]', stroke: 'solid-gray.536', strokeWidth: '[1.5px]' });
const storyEdge = css({ fill: '[none]', stroke: 'blue.900', strokeWidth: '[2px]' });
const screenArrow = css({ fill: 'solid-gray.536' });
const storyArrow = css({ fill: 'blue.900' });
const edgeLabel = css({
  fill: 'blue.900',
  fontSize: '[11px]',
  paintOrder: 'stroke',
  stroke: 'solid-gray.50',
  strokeWidth: '[4px]',
});

const cardBase = {
  position: 'absolute',
  display: 'flex',
  flexDirection: 'column',
  paddingInline: '6',
  borderWidth: '1',
  borderRadius: '8',
  backgroundColor: 'white',
} as const;
const card = css({ ...cardBase, borderColor: 'solid-gray.420' });
const currentCard = css({ ...cardBase, borderColor: 'blue.900' });
const cardTitle = css({
  flex: 'none',
  height: '40',
  paddingInline: '6',
  overflow: 'hidden',
  textStyle: 'dns-14B-130',
  lineHeight: '[40px]',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

const variantBase = {
  flex: 'none',
  height: '28',
  marginBlock: '2',
  paddingInline: '8',
  overflow: 'hidden',
  borderWidth: '1',
  borderRadius: '6',
  textStyle: 'dns-14N-130',
  textAlign: 'left',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
} as const;
// This mapping only affects appearance, so it lives in the View
const variantClass: Record<FlowVariant['state'], string> = {
  default: css({
    ...variantBase,
    borderColor: 'transparent',
    _hover: { backgroundColor: 'solid-gray.50' },
  }),
  target: css({
    ...variantBase,
    borderColor: 'blue.900',
    _hover: { backgroundColor: 'solid-gray.50' },
  }),
  selected: css({
    ...variantBase,
    borderColor: 'transparent',
    backgroundColor: 'blue.100',
    color: 'blue.1000',
    fontWeight: '700',
  }),
};

export function FlowGraphView({ graph }: { graph: ReadyGraph }) {
  const selectedRef = useRef<HTMLButtonElement>(null);
  const selectedId = graph.screens
    .flatMap((screen) => screen.variants)
    .find((variant) => variant.state === 'selected')?.storyId;
  useEffect(() => {
    if (selectedId === undefined) return;
    selectedRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selectedId]);

  const layout = layoutScreens(graph.screens, graph.screenEdges);

  const rowOf = (storyId: string) => {
    for (const screen of graph.screens) {
      const index = screen.variants.findIndex((variant) => variant.storyId === storyId);
      const box = layout.boxes.get(screen.id);
      if (index >= 0 && box) {
        return { box, y: box.y + HEADER_HEIGHT + index * ROW_HEIGHT + ROW_HEIGHT / 2 };
      }
    }
    return undefined;
  };

  // Shift the returning arrow down so the two directions do not overlap
  const screenCurves = graph.screenEdges.flatMap((edge) => {
    const from = layout.boxes.get(edge.from);
    const to = layout.boxes.get(edge.to);
    if (!from || !to) return [];
    const offset = to.x > from.x ? -6 : 6;
    const y = (box: Box) => box.y + HEADER_HEIGHT / 2 + offset;
    return [{ key: `${edge.from}\n${edge.to}`, d: connect(from, y(from), to, y(to)).d }];
  });

  const storyCurves = graph.storyEdges.flatMap((edge) => {
    const from = rowOf(edge.from);
    const to = rowOf(edge.to);
    if (!from || !to) return [];
    const curve = connect(from.box, from.y, to.box, to.y);
    const label: Label = {
      text: edge.label,
      anchor: curve.loop ? 'start' : 'middle',
      x: curve.middle.x + (curve.loop ? 6 : 0),
      y: curve.middle.y + (curve.loop ? 4 : -6),
      // Approximate width, used for the overlap check
      width: edge.label.length * 6.5,
    };
    return [{ key: edge.to, d: curve.d, label }];
  });
  separateLabels(storyCurves.map((curve) => curve.label));

  return (
    <div className={graphRoot} style={{ width: layout.width, height: layout.height }}>
      {graph.screens.map((screen) => {
        const box = layout.boxes.get(screen.id);
        if (!box) return null;
        return (
          <section
            key={screen.id}
            aria-label={screen.id}
            className={screen.current ? currentCard : card}
            style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
          >
            <h2 className={cardTitle} title={screen.id}>
              {screen.id}
            </h2>
            {screen.variants.map((variant) => (
              <button
                key={variant.storyId}
                ref={variant.state === 'selected' ? selectedRef : undefined}
                type='button'
                className={variantClass[variant.state]}
                aria-pressed={variant.state === 'selected'}
                title={variant.name}
                onClick={() => graph.onSelect(variant.storyId)}
              >
                {variant.name}
              </button>
            ))}
          </section>
        );
      })}

      <svg className={edgeLayer} width={layout.width} height={layout.height} aria-hidden='true'>
        <defs>
          <marker
            id='flow-arrow-screen'
            viewBox='0 0 10 10'
            refX='9'
            refY='5'
            markerWidth='7'
            markerHeight='7'
            orient='auto'
          >
            <path className={screenArrow} d='M0,0 L10,5 L0,10 z' />
          </marker>
          <marker
            id='flow-arrow-story'
            viewBox='0 0 10 10'
            refX='9'
            refY='5'
            markerWidth='7'
            markerHeight='7'
            orient='auto'
          >
            <path className={storyArrow} d='M0,0 L10,5 L0,10 z' />
          </marker>
        </defs>
        {screenCurves.map(({ key, d }) => (
          <path key={key} className={screenEdge} d={d} markerEnd='url(#flow-arrow-screen)' />
        ))}
        {storyCurves.map(({ key, d, label }) => (
          <g key={key}>
            <path className={storyEdge} d={d} markerEnd='url(#flow-arrow-story)' />
            <text className={edgeLabel} x={label.x} y={label.y} textAnchor={label.anchor}>
              {label.text}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
