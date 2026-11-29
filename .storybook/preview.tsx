import type { Preview } from '@storybook/react-vite';
import '../src/app/global.css';
// Lets the viewer open this repository's own stories too
import '../src/lib/preview';

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' },
  },
};

export default preview;
