import { linkTo as storybookLinkTo } from '@storybook/addon-links';
import { LINK, type LinkTarget, type PreviewMessage, SOURCE } from './protocol.ts';

/**
 * Used like `linkTo` from `@storybook/addon-links`, but returns a function that carries its target.
 * The target cannot be read from the function the plain `linkTo` returns, so the viewer could not draw arrows from it.
 */
export function linkTo(titleOrId: string, name?: string): (...args: unknown[]) => void {
  // `linkTo` treats a string containing `--` with no story name as a story id
  const target: LinkTarget =
    name === undefined && titleOrId.includes('--')
      ? { storyId: titleOrId }
      : name === undefined
        ? { title: titleOrId }
        : { title: titleOrId, name };
  const navigate = storybookLinkTo(titleOrId, name);

  const link = (...args: unknown[]) => {
    navigate(...args);
    // Inside the viewer there is no Storybook manager, so the viewer handles the navigation
    if (window.parent !== window) {
      const message: PreviewMessage = { source: SOURCE, type: 'navigate', target };
      window.parent.postMessage(message, '*');
    }
  };
  return Object.assign(link, { [LINK]: target });
}
