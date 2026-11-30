import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { registerWorkspaceTemplates } from './templates/registry';
import './index.css';

// Register this workspace's templates with the shared registry before the
// first render, so the registry is populated for anything that reads it.
registerWorkspaceTemplates();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
