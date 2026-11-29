import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loadRuntimeConfig } from './api/runtimeConfig';
import './app/global.css';
import { FlowPage } from './features/flow/FlowPage';

const root = document.getElementById('root');
if (!root) throw new Error('#root is missing');

const runtimeConfig = await loadRuntimeConfig();

createRoot(root).render(
  <StrictMode>
    <FlowPage {...runtimeConfig} />
  </StrictMode>,
);
