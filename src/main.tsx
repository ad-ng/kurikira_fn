import React from 'react';
import ReactDOM from 'react-dom/client';
import WorkspaceApp from './app/WorkspaceApp';
import { saveReferralCodeFromUrl } from './features/auth/referral-code';
import { Landing } from './site/Landing';
import { AffiliateLanding } from './site/AffiliateLanding';
import './app/styles.css';
import './site/site.css';
import './app/workspace-polish.css';

saveReferralCodeFromUrl();

if (window.location.pathname === '/' && new URLSearchParams(window.location.search).has('instagram')) {
  window.history.replaceState({}, '', `/app${window.location.search}`);
}
const path = window.location.pathname.replace(/\/$/, '') || '/';
const Page = path === '/app' ? <WorkspaceApp /> : path === '/affiliates' ? <AffiliateLanding /> : <Landing />;
document.title = path === '/app' ? 'Workspace | Kurikira' : path === '/affiliates' ? 'Affiliate Program | Kurikira' : 'Kurikira | Instagram comment to private reply';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{Page}</React.StrictMode>
);
