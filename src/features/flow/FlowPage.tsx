import type { RuntimeConfig } from '../../api/runtimeConfig';
import { FlowView } from './FlowView';
import { useFlow } from './useFlow';

const STORY_PARAM = 'story';

export function FlowPage({ config, storybookUrl }: RuntimeConfig) {
  const viewModel = useFlow({
    config,
    storybookUrl,
    initialStoryId: new URLSearchParams(window.location.search).get(STORY_PARAM),
    initialGraphWidth: Math.round(window.innerWidth * 0.42),
    // Keep the selected story in the URL so that sharing the URL opens the same story
    onSelect: (storyId) => {
      const url = new URL(window.location.href);
      url.searchParams.set(STORY_PARAM, storyId);
      window.history.replaceState(null, '', url);
    },
  });
  return <FlowView {...viewModel} />;
}
