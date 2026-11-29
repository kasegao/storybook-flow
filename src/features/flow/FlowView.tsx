import { Link } from '@kasegao/dads-ui';
import { css } from '@kasegao/dads-ui/css';
import type { PointerEvent } from 'react';
import { FlowGraphView } from './FlowGraphParts';
import type { FlowFacets, FlowGraph, FlowPreview, FlowViewModel } from './FlowViewModel';

const root = css({ display: 'flex', height: '[100dvh]', color: 'solid-gray.800' });
const graphPane = css({ display: 'flex', flexDirection: 'column', flex: 'none', minWidth: '0' });
const previewPane = css({ display: 'flex', flexDirection: 'column', flex: '1', minWidth: '0' });
const bar = css({
  display: 'flex',
  flex: 'none',
  alignItems: 'center',
  gap: '12',
  height: '48',
  paddingInline: '16',
  borderBottomWidth: '1',
  borderColor: 'solid-gray.420',
  backgroundColor: 'white',
});
const title = css({ textStyle: 'dns-16B-130' });
const trailingGroup = css({
  display: 'flex',
  flex: 'none',
  alignItems: 'center',
  gap: '16',
  marginInlineStart: 'auto',
});
const scrollArea = css({
  flex: '1',
  minHeight: '0',
  overflow: 'auto',
  backgroundColor: 'solid-gray.50',
});
const status = css({ margin: '24', textStyle: 'dns-14N-130', color: 'solid-gray.700' });

const facetGroup = css({
  display: 'flex',
  marginInlineStart: 'auto',
  overflow: 'hidden',
  borderWidth: '1',
  borderColor: 'solid-gray.420',
  borderRadius: '6',
});
const switchGroup = css({
  display: 'flex',
  overflow: 'hidden',
  borderWidth: '1',
  borderColor: 'solid-gray.420',
  borderRadius: '6',
});
const facetButton = css({
  paddingBlock: '4',
  paddingInline: '12',
  textStyle: 'dns-14N-130',
  color: 'solid-gray.700',
  backgroundColor: 'white',
  cursor: 'pointer',
  _pressed: { color: 'white', backgroundColor: 'blue.900' },
});

// Cancel the default height and top border of hr so it stretches to the pane height
const splitter = css({
  flex: 'none',
  width: '[5px]',
  height: 'auto',
  borderTopWidth: '[0px]',
  borderInlineWidth: '1',
  borderColor: 'solid-gray.420',
  backgroundColor: 'solid-gray.50',
  cursor: 'col-resize',
  touchAction: 'none',
});

const crumb = css({
  overflow: 'hidden',
  textStyle: 'dns-14N-130',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});
const crumbCurrent = css({ fontWeight: '700' });
const muted = css({ flex: 'none', textStyle: 'dns-14N-130', color: 'solid-gray.700' });
const stageFramed = css({
  flex: '1',
  minHeight: '0',
  overflow: 'auto',
  padding: '24',
  backgroundColor: 'solid-gray.50',
});
const frameFill = css({
  display: 'block',
  width: 'full',
  height: 'full',
  backgroundColor: 'white',
});
const frameFixed = css({
  display: 'block',
  marginInline: 'auto',
  borderWidth: '1',
  borderColor: 'solid-gray.420',
  borderRadius: '8',
  backgroundColor: 'white',
});

export function FlowView({ graph, preview, pane }: FlowViewModel) {
  const startResize = (event: PointerEvent<HTMLHRElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const resize = (event: PointerEvent<HTMLHRElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) pane.onResize(event.clientX);
  };

  return (
    <div className={root}>
      <section
        className={graphPane}
        style={{ width: pane.graphWidth }}
        aria-label='Screen flow graph'
      >
        <header className={bar}>
          <h1 className={title}>Storybook Flow</h1>
          {graph.type === 'ready' && graph.facets && <Facets facets={graph.facets} />}
        </header>
        <div className={scrollArea}>
          <GraphContent graph={graph} />
        </div>
      </section>

      <hr
        className={splitter}
        aria-orientation='vertical'
        onPointerDown={startResize}
        onPointerMove={resize}
      />

      <section className={previewPane} aria-label='Preview'>
        <PreviewHeader selection={preview.selection} switches={preview.switches} />
        <PreviewFrame preview={preview} />
      </section>
    </div>
  );
}

function Facets({ facets }: { facets: FlowFacets }) {
  return (
    <Segmented
      className={facetGroup}
      label='Facet'
      options={facets.options.map((name) => ({ value: name, label: name }))}
      active={facets.active}
      onChange={facets.onChange}
    />
  );
}

function Segmented({
  className,
  label,
  options,
  active,
  onChange,
}: {
  className: string;
  label: string;
  options: { value: string; label: string }[];
  active: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className={className} aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type='button'
          className={facetButton}
          aria-pressed={option.value === active}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  );
}

function GraphContent({ graph }: { graph: FlowGraph }) {
  switch (graph.type) {
    case 'loading':
      return (
        <p className={status} role='status'>
          Loading stories from Storybook ({graph.storybookUrl})
        </p>
      );
    case 'empty':
      return <p className={status}>No stories to show</p>;
    case 'ready':
      return <FlowGraphView graph={graph} />;
  }
}

function PreviewHeader({ selection, switches }: Pick<FlowPreview, 'selection' | 'switches'>) {
  return (
    <header className={bar}>
      {selection && (
        <>
          <p className={crumb}>
            {selection.screen} / <span className={crumbCurrent}>{selection.variant}</span>
          </p>
          {selection.frame && (
            <p className={muted}>
              {selection.frame.width} × {selection.frame.height}
            </p>
          )}
          <div className={trailingGroup}>
            {switches.map((item) => (
              <Segmented
                key={item.key}
                className={switchGroup}
                label={item.label}
                options={item.options}
                active={item.active}
                onChange={item.onChange}
              />
            ))}
            <Link href={selection.storybookHref} target='_blank' rel='noreferrer'>
              Open in Storybook
            </Link>
          </div>
        </>
      )}
    </header>
  );
}

function PreviewFrame({ preview }: { preview: FlowPreview }) {
  const frame = preview.selection?.frame;
  // Recreating the element when the frame appears or disappears would reload the iframe, so keep the same element in the same position
  return (
    // The stage scrolls when the frame is larger than the pane, so make it reachable by keyboard
    <div className={frame ? stageFramed : scrollArea} tabIndex={frame ? 0 : undefined}>
      <iframe
        ref={preview.onMount}
        title='Selected story'
        src={preview.src}
        className={frame ? frameFixed : frameFill}
        style={frame ? { width: frame.width, height: frame.height } : undefined}
      />
    </div>
  );
}
