import { useId } from 'react';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';

export const parseKeywords = (value: string) => value.split(/[\s,]+/u).filter(Boolean);

export function validKeywords(words: string[]) {
  return words.length > 0 && words.length <= 10 && words.every((word, index) =>
    /^[\p{L}\p{N}_]{1,40}$/u.test(word) &&
    !words.slice(0, index).some(other => new RegExp(`^${word}$`, 'iu').test(other)));
}

export function CampaignKeywordsField({ value, onChange, explainPriority = false }: {
  value: string;
  onChange: (value: string) => void;
  explainPriority?: boolean;
}) {
  const id = useId();
  const invalid = Boolean(value.trim()) && !validKeywords(parseKeywords(value));
  return <div className="grid min-w-0 gap-2">
    <Label htmlFor={id}>Trigger keywords</Label>
    <Input id={id} value={value} onChange={event => onChange(event.target.value)}
      placeholder="PRICE, COST, QUOTE" aria-describedby={`${id}-help`} aria-invalid={invalid} maxLength={420} required />
    <p id={`${id}-help`} className={`m-0 text-sm ${invalid ? 'text-danger' : 'text-muted'}`}>
      {invalid ? 'Use up to 10 distinct, single-word keywords of up to 40 characters each.'
        : 'Separate keywords with commas. Any one matches as a whole word, regardless of case.'}
      {!invalid && explainPriority && ' If two campaigns match the same comment, the oldest active campaign replies.'}
    </p>
  </div>;
}
