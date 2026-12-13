import { useState, type ComponentProps, type ReactNode } from 'react';
import { Button } from '../../components/ui/button';
import { InstagramDmPreview } from '../qualification/InstagramDmPreview';
import { QuestionFlowBuilder } from '../qualification/QuestionFlowBuilder';
import { PublicReplyField } from './PublicReplyField';

export type CampaignMessagePreview = ComponentProps<typeof InstagramDmPreview>;

export function CampaignMessageWorkspace({ children, preview, publicReply, embedded = false }: {
  children: ReactNode;
  preview: CampaignMessagePreview;
  publicReply: string;
  embedded?: boolean;
}) {
  const [pane, setPane] = useState<'editor' | 'preview'>('editor');

  return (
    <div className={embedded ? 'campaign-message-workspace campaign-message-workspace-embedded' : 'campaign-message-workspace'} data-pane={pane}>
      <div className="campaign-message-pane-switch" role="group" aria-label="Campaign editor view">
        <Button type="button" size="sm" variant={pane === 'editor' ? 'secondary' : 'ghost'}
          aria-pressed={pane === 'editor'} onClick={() => setPane('editor')}>Options</Button>
        <Button type="button" size="sm" variant={pane === 'preview' ? 'secondary' : 'ghost'}
          aria-pressed={pane === 'preview'} onClick={() => setPane('preview')}>Phone preview</Button>
      </div>
      <div className="campaign-message-layout">
        <div className="campaign-message-editor">
          <div className="campaign-message-fields">{children}</div>
        </div>
        <aside className="campaign-message-preview-pane" aria-label="Campaign message previews">
          <div className="campaign-message-preview-stack">
            <div className="campaign-message-preview-phone">
              <InstagramDmPreview {...preview} />
            </div>
            {publicReply.trim() && <section className="public-reply-preview" aria-label="Public comment preview">
              <span>Public comment preview</span>
              <p>{publicReply}</p>
            </section>}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function CampaignReplyOptions({ questionnaire, publicReply }: {
  questionnaire: ComponentProps<typeof QuestionFlowBuilder>;
  publicReply: ComponentProps<typeof PublicReplyField>;
}) {
  return (
    <div className="campaign-reply-options">
      <QuestionFlowBuilder {...questionnaire} />
      <PublicReplyField {...publicReply} />
    </div>
  );
}
