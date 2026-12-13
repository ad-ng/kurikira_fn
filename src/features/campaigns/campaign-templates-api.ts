import { request } from '../../shared/http';
import type { Campaign } from "./campaigns-api";
import type { QualificationFlow } from '../qualification/qualification-api';

export type TemplateFields = {
  name: string;
  keywords: string[];
  replyText: string;
  publicReplyText: string | null;
  demoLink: string;
  qualificationFlow: QualificationFlow | null;
};

export type CampaignTemplate = TemplateFields & {
  id: string;
  revision: number;
};

export type ReviewedSettings = Omit<TemplateFields, 'name'>;
export type LinkedCampaignReview = {
  reviewToken: string;
  after: ReviewedSettings;
  entries: (Pick<Campaign, 'id' | 'mediaId' | 'mediaPreview' | 'accountId' | 'active'> & {
    before: ReviewedSettings;
    changed: boolean;
  })[];
};

const path = '/api/campaign-templates';
const templatePath = (id: string) => `${path}/${encodeURIComponent(id)}`;

export const campaignTemplatesApi = {
  list: () => request<CampaignTemplate[]>(path),
  save: (fields: TemplateFields, template?: CampaignTemplate) => template
    ? request<CampaignTemplate>(templatePath(template.id), {
        method: 'PATCH',
        body: JSON.stringify({ ...fields, revision: template.revision }),
      })
    : request<CampaignTemplate>(path, { method: 'POST', body: JSON.stringify(fields) }),
  apply: (template: CampaignTemplate, accountId: string, mediaIds: string[], active: boolean) =>
    request<{ count: number }>(`${templatePath(template.id)}/apply`, {
      method: 'POST',
      body: JSON.stringify({ revision: template.revision, accountId, mediaIds, active }),
    }),
  reviewLinked: (template: CampaignTemplate, campaignIds: string[]) =>
    request<LinkedCampaignReview>(`${templatePath(template.id)}/review-linked`, {
      method: 'POST',
      body: JSON.stringify({ revision: template.revision, campaignIds }),
    }),
  updateLinked: (template: CampaignTemplate, campaignIds: string[], reviewToken: string) =>
    request<{ count: number }>(`${templatePath(template.id)}/update-linked`, {
      method: 'POST',
      body: JSON.stringify({ revision: template.revision, campaignIds, reviewToken }),
    }),
  remove: (id: string) => request<void>(templatePath(id), { method: 'DELETE' }),
};
