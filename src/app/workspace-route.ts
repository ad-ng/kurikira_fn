export type View =
  | "overview"
  | "campaigns"
  | "activity"
  | "users"
  | "analytics"
  | "leads"
  | "profile"
  | "notifications"
  | "billing"
  | "admin-billing"
  | "affiliates"
  | "admin-affiliates";
export type WorkspaceRoute = {
  view: View;
  campaignId?: string;
  leadId?: string;
  creating?: boolean;
  templates?: boolean;
  templateId?: string;
};

export function readWorkspaceRoute(): WorkspaceRoute {
  const query = new URLSearchParams(window.location.search);
  const view = query.get("view");
  return {
    view:
      view === "campaigns" ||
      view === "activity" ||
      view === "users" ||
      view === "analytics" ||
      view === "leads" ||
      view === "profile" ||
      view === "notifications" ||
      view === "billing" ||
      view === "admin-billing" ||
      view === "affiliates" ||
      view === "admin-affiliates"
        ? view
        : "overview",
    campaignId: query.get("campaign") || undefined,
    leadId: query.get("lead") || undefined,
    creating: query.get("create") === "1",
    templates: query.get("tab") === "templates",
    templateId: view === "campaigns" ? query.get("template") || undefined : undefined,
  };
}

export function workspaceUrl({
  view,
  campaignId,
  leadId,
  creating,
  templates,
  templateId,
}: WorkspaceRoute) {
  const query = new URLSearchParams();
  query.set("view", view);
  if (["campaigns", "analytics", "leads"].includes(view) && campaignId)
    query.set("campaign", campaignId);
  if (view === "leads" && leadId) query.set("lead", leadId);
  if (view === "campaigns" && creating) query.set("create", "1");
  if (view === "campaigns" && templates) query.set("tab", "templates");
  if (view === "campaigns" && templateId) query.set("template", templateId);
  return `${window.location.pathname}?${query}`;
}
