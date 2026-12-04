import React from 'react';
import ReactDOM from 'react-dom/client';
import WorkspaceApp from './app/WorkspaceApp';
import { Landing } from './site/Landing';
import './app/styles.css';
import './site/site.css';

// Preserve existing Meta OAuth returns that may still target the former root dashboard.
if (window.location.pathname === '/' && new URLSearchParams(window.location.search).has('instagram')) {
  window.history.replaceState({}, '', `/app${window.location.search}`);
}
const path = window.location.pathname.replace(/\/$/, '') || '/';
const Page = path === '/app' ? <WorkspaceApp /> : <Landing />;
document.title = path === '/app' ? 'Workspace — Kurikira' : 'Kurikira — Instagram comment to private reply';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{Page}</React.StrictMode>
);
