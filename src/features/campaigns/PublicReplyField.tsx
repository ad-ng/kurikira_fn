import { useId, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Textarea } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Switch } from '../../components/ui/switch';

const defaultReply = 'Just sent you a message! Check your inbox.';

export function PublicReplyField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [enabled, setEnabled] = useState(Boolean(value));
  const id = useId();
  const titleId = id + '-title';
  const textId = id + '-text';

  return (
    <section className={'public-reply-section' + (enabled ? ' enabled' : '')} aria-labelledby={titleId}>
      <div className="public-reply-heading">
        <div className="public-reply-icon"><MessageCircle size={20} aria-hidden="true" /></div>
        <div>
          <h3 id={titleId}>Public comment reply</h3>
          <p>Reply to the original comment after the Instagram DM is sent.</p>
        </div>
        <Switch checked={enabled} aria-label="Enable public comment reply" onCheckedChange={checked => {
          setEnabled(checked);
          onChange(checked ? value || defaultReply : '');
        }} />
      </div>
      {enabled && <div className="public-reply-body">
        <div className="grid gap-2">
          <Label htmlFor={textId}>Public reply text</Label>
          <Textarea id={textId} className="min-h-24" rows={3} maxLength={800} value={value} required
            placeholder={defaultReply} onChange={event => onChange(event.target.value)} />
          <small className="text-sm text-muted">{value.length}/800 characters · Visible to everyone in the post’s comments.</small>
        </div>
      </div>}
    </section>
  );
}
