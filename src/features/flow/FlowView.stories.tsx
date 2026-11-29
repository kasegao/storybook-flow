import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { linkTo } from '../../lib/link';
import { FlowView } from './FlowView';
import type { FlowGraph, FlowPreview, FlowScreen, FlowVariant } from './FlowViewModel';

const onSelect = fn();
const onChange = fn();
const onMount = fn();
const onResize = fn();

// Stories that only show a state navigate to the story that results from the interaction
const toDesktop = linkTo('Pages/Flow', 'Story selected');
const toMobile = linkTo('Pages/Flow', 'Story with a frame selected');

// Instead of Storybook, the iframe shows a page that marks where the preview goes
const placeholder = `data:text/html;charset=utf-8,${encodeURIComponent(
  '<!doctype html><html lang="en"><title>Preview</title><body style="margin:24px;font-family:sans-serif"><p>The selected story is rendered here.</p></body></html>',
)}`;

type Ready = Extract<FlowGraph, { type: 'ready' }>;

const variant = (
  storyId: string,
  name: string,
  state: FlowVariant['state'] = 'default',
): FlowVariant => ({ storyId, name, state });

const desktopScreens: FlowScreen[] = [
  {
    id: 'API keys',
    current: true,
    variants: [
      variant('list--ready', 'List', 'selected'),
      variant('list--no-match', 'No matches'),
      variant('list--loading', 'Loading'),
      variant('list--error', 'Load error'),
      variant('list--confirming', 'Confirm revoke', 'target'),
      variant('list--revoked', 'Revoked'),
    ],
  },
  {
    id: 'Create API key',
    current: false,
    variants: [
      variant('create--editing', 'Editing', 'target'),
      variant('create--error', 'Validation error'),
      variant('create--created', 'Created'),
    ],
  },
];

const ready = (patch: Partial<Ready> = {}): Ready => ({
  type: 'ready',
  facets: { options: ['Desktop', 'Mobile'], active: 'Desktop', onChange: toMobile },
  screens: desktopScreens,
  screenEdges: [
    { from: 'API keys', to: 'Create API key' },
    { from: 'Create API key', to: 'API keys' },
  ],
  storyEdges: [
    { from: 'list--ready', to: 'list--confirming', label: 'content.onRevoke' },
    { from: 'list--ready', to: 'create--editing', label: 'onCreate' },
  ],
  onSelect,
  ...patch,
});

const mobile = ready({
  facets: { options: ['Desktop', 'Mobile'], active: 'Mobile', onChange: toDesktop },
  screens: [
    {
      id: 'API keys',
      current: true,
      variants: [
        variant('list-sp--list', 'List', 'target'),
        variant('list-sp--detail', 'Detail', 'target'),
        variant('list-sp--confirming', 'Confirm revoke', 'selected'),
        variant('list-sp--revoked', 'Revoked', 'target'),
      ],
    },
    {
      id: 'Create API key',
      current: false,
      variants: [
        variant('create--editing-sp', 'Editing'),
        variant('create--created-sp', 'Created'),
      ],
    },
  ],
  storyEdges: [
    { from: 'list-sp--confirming', to: 'list-sp--revoked', label: 'revokeDialog.onConfirm' },
    { from: 'list-sp--confirming', to: 'list-sp--detail', label: 'revokeDialog.onCancel' },
    { from: 'list-sp--confirming', to: 'list-sp--list', label: 'screen.onBack' },
  ],
});

const onGlobalChange = fn();

const preview = (
  selection: FlowPreview['selection'] = null,
  switches: FlowPreview['switches'] = [],
): FlowPreview => ({ src: placeholder, selection, switches, onMount });

const localeSwitch = {
  key: 'locale',
  label: 'Language',
  options: [
    { value: 'ja', label: '日本語' },
    { value: 'en', label: 'English' },
  ],
  active: 'en',
  onChange: onGlobalChange,
};

const desktopSelection = {
  screen: 'API keys',
  variant: 'List',
  storybookHref: 'http://localhost:6006/?path=/story/list--ready',
  frame: null,
};

const meta = {
  title: 'Pages/Flow',
  component: FlowView,
  args: {
    graph: ready(),
    preview: preview(desktopSelection),
    pane: { graphWidth: 680, onResize },
  },
} satisfies Meta<typeof FlowView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loading: Story = {
  name: 'Loading',
  args: {
    graph: { type: 'loading', storybookUrl: 'http://localhost:6006/' },
    preview: preview(),
  },
};

export const Empty: Story = {
  name: 'No stories',
  args: { graph: { type: 'empty' }, preview: preview() },
};

export const Selected: Story = { name: 'Story selected' };

export const SelectedWithFrame: Story = {
  name: 'Story with a frame selected',
  args: {
    graph: mobile,
    preview: preview({
      screen: 'API keys',
      variant: 'Confirm revoke',
      storybookHref: 'http://localhost:6006/?path=/story/list-sp--confirming',
      frame: { width: 414, height: 896 },
    }),
  },
};

export const NoFacets: Story = {
  name: 'No facets',
  args: { graph: ready({ facets: null }) },
};

export const WithGlobalSwitch: Story = {
  name: 'With a global switch',
  args: { preview: preview(desktopSelection, [localeSwitch]) },
};

export const NoOutgoing: Story = {
  name: 'Story without outgoing links selected',
  args: {
    graph: ready({
      screens: desktopScreens.map((screen) => ({
        ...screen,
        variants: screen.variants.map((v) =>
          variant(v.storyId, v.name, v.storyId === 'list--loading' ? 'selected' : 'default'),
        ),
      })),
      storyEdges: [],
    }),
    preview: preview({ ...desktopSelection, variant: 'Loading' }),
  },
};

export const InteractSelected: Story = {
  name: 'Interact: Story selected',
  args: {
    graph: ready({ facets: { options: ['Desktop', 'Mobile'], active: 'Desktop', onChange } }),
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'List', pressed: true })).toBeVisible();
    await expect(onMount).toHaveBeenCalled();

    await userEvent.click(canvas.getByRole('button', { name: 'Validation error' }));
    await expect(onSelect).toHaveBeenCalledWith('create--error');

    await userEvent.click(canvas.getByRole('button', { name: 'Mobile' }));
    await expect(onChange).toHaveBeenCalledWith('Mobile');

    await expect(canvas.getByRole('link', { name: /Open in Storybook/ })).toHaveAttribute(
      'href',
      'http://localhost:6006/?path=/story/list--ready',
    );
  },
};

export const InteractGlobalSwitch: Story = {
  ...WithGlobalSwitch,
  name: 'Interact: With a global switch',
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'English', pressed: true })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: '日本語' }));
    await expect(onGlobalChange).toHaveBeenCalledWith('ja');
  },
};

export const InteractLoading: Story = {
  ...Loading,
  name: 'Interact: Loading',
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('http://localhost:6006/');
    await expect(canvas.queryByRole('link', { name: /Open in Storybook/ })).toBeNull();
  },
};
