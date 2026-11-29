import type { RuntimeConfig } from '../../api/runtimeConfig';
import { FlowView } from './FlowView';
import { formatGlobals, parseGlobals } from './flow.logic';
import { useFlow } from './useFlow';

const STORY_PARAM = 'story';
// Same name and format as Storybook's own URL parameter
const GLOBALS_PARAM = 'globals';

function setParam(name: string, value: string) {
  const url = new URL(window.location.href);
  url.searchParams.set(name, value);
  window.history.replaceState(null, '', url);
}

export function FlowPage({ config, storybookUrl }: RuntimeConfig) {
  const params = new URLSearchParams(window.location.search);
  const viewModel = useFlow({
    config,
    storybookUrl,
    initialStoryId: params.get(STORY_PARAM),
    initialGlobals: parseGlobals(params.get(GLOBALS_PARAM), config.globals ?? []),
    initialGraphWidth: Math.round(window.innerWidth * 0.42),
    // Keep the selection in the URL so that sharing the URL opens the same story
    onSelect: (storyId) => setParam(STORY_PARAM, storyId),
    onGlobalsChange: (globals) => setParam(GLOBALS_PARAM, formatGlobals(globals)),
  });
  return <FlowView {...viewModel} />;
}
