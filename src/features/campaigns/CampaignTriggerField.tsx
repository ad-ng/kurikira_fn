import { useId } from 'react';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { CampaignKeywordsField } from './CampaignKeywordsField';

export function CampaignTriggerField({ matchAnyComment, onModeChange, keywordText, onKeywordsChange }: {
  matchAnyComment: boolean;
  onModeChange: (matchAnyComment: boolean) => void;
  keywordText: string;
  onKeywordsChange: (value: string) => void;
}) {
  const id = useId();
  return <div className="grid min-w-0 gap-3">
    <div className="grid gap-2">
      <Label htmlFor={id}>When should this campaign run?</Label>
      <Select value={matchAnyComment ? 'any' : 'keywords'} onValueChange={value => onModeChange(value === 'any')}>
        <SelectTrigger id={id}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="keywords">Specific keywords</SelectItem>
          <SelectItem value="any">Any comment</SelectItem>
        </SelectContent>
      </Select>
    </div>
    {matchAnyComment
      ? <p className="text-sm text-muted">Any comment on the selected post can trigger this campaign, including emoji-only comments. Matching keyword campaigns take priority.</p>
      : <CampaignKeywordsField value={keywordText} onChange={onKeywordsChange} explainPriority />}
  </div>;
}
