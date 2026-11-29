import { type HostMessage, isMessage, type PreviewMessage } from '../lib/protocol';

/** Talks to the iframe showing the Storybook preview over postMessage */
export type PreviewClient = {
  attach: (frame: HTMLIFrameElement | null) => void;
  send: (message: HostMessage) => void;
  subscribe: (listener: (message: PreviewMessage) => void) => () => void;
};

export function createPreviewClient(targetOrigin: string): PreviewClient {
  let frame: HTMLIFrameElement | null = null;
  return {
    attach: (next) => {
      frame = next;
    },
    send: (message) => {
      frame?.contentWindow?.postMessage(message, targetOrigin);
    },
    subscribe: (listener) => {
      const onMessage = (event: MessageEvent) => {
        // Ignore messages that do not come from the embedded iframe
        if (!frame || event.source !== frame.contentWindow) return;
        if (isMessage<PreviewMessage>(event.data)) listener(event.data);
      };
      window.addEventListener('message', onMessage);
      return () => window.removeEventListener('message', onMessage);
    },
  };
}
