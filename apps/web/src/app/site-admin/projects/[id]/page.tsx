import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Alert, Badge, Button, Card, Container, Field, Input, Inline, Stack, type Tone } from '@eds/ui';
import {
  getProject,
  invitationState,
  listInvitations,
  listTasks,
  listTimeline,
  type InvitationState,
} from '@eds/domain-workflow';
import { AccessDenied } from '@/components/AccessDenied';
import { BusinessFields, DesignPicker } from '@/components/ProvisionFields';
import { runAs } from '@/lib/db.server';
import { invitationEmailConfigured } from '@/lib/invitations.server';
import { draftPreviewUrl } from '@/lib/preview.server';
import {
  createStarterWebsiteAction,
  provisionProjectAction,
  reissueInvitationAction,
  sendInvitationAction,
} from '@/lib/project-actions';
import { listIndustries, provisioningThemes, themePreviewOrigin } from '@/lib/projects.server';
import { actorFor, requireStaff } from '@/lib/session.server';
import styles from '../../../surfaces.module.css';

export const metadata: Metadata = { title: 'Project' };

type SearchParams = { [name: string]: string | string[] | undefined };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const formatDateTime = (d: Date | null) =>
  d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const INVITATION: Record<InvitationState, { tone: Tone; label: string }> = {
  recorded: { tone: 'warning', label: 'Recorded, not sent' },
  sent: { tone: 'info', label: 'Sent, waiting for the owner' },
  accepted: { tone: 'success', label: 'Accepted' },
  revoked: { tone: 'neutral', label: 'Replaced' },
  expired: { tone: 'critical', label: 'Expired' },
};

const EVENT_LABEL: Record<string, string> = {
  created: 'Project created',
  transition: 'Stage changed',
  owner_changed: 'Accountable owner changed',
  business_linked: 'Business linked',
  business_provisioned: 'Business provisioned',
  invitation_sent: 'Invitation sent',
  owner_joined: 'Owner accepted the invitation',
  funded: 'Funding recorded',
  hold: 'Put on hold',
  resume: 'Resumed',
  task_added: 'Task added',
  task_assigned: 'Task assigned',
  task_completed: 'Task completed',
  task_cancelled: 'Task cancelled',
  approval: 'Approval recorded',
};

interface BusinessSummary {
  display_name: string;
  slug: string;
  status: string;
  industry_key: string | null;
  industry_name: string | null;
}

interface WebsiteSummary {
  theme_key: string;
  theme_name: string;
  semver: string;
  palette_key: string | null;
  pages: number;
}

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const access = await requireStaff('production.manage');
  if (access.status !== 'ok') {
    return <AccessDenied reason="Projects are available to EDS operators and administrators." />;
  }
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const query = await searchParams;
  const actor = actorFor(access.session);

  const data = await runAs(actor, async (tx) => {
    const project = await getProject(tx, id);
    if (!project) return null;
    const [timeline, tasks] = await Promise.all([listTimeline(tx, id), listTasks(tx, id)]);
    if (!project.businessId) return { project, timeline, tasks, business: null, website: null, invitations: [] };
    const business = (
      await tx.query<BusinessSummary>(
        `select b.display_name, b.slug::text as slug, b.status, i.key as industry_key, i.name as industry_name
           from public.businesses b left join public.industries i on i.id = b.industry_id where b.id = $1`,
        [project.businessId],
      )
    ).rows[0] ?? null;
    const website = (
      await tx.query<WebsiteSummary>(
        `select t.key as theme_key, t.name as theme_name, tv.semver, w.brand_settings ->> 'paletteKey' as palette_key,
                (select count(*)::int from public.website_pages p where p.website_id = w.id) as pages
           from public.websites w
           join public.theme_versions tv on tv.id = w.theme_version_id
           join public.themes t on t.id = tv.theme_id
          where w.business_id = $1`,
        [project.businessId],
      )
    ).rows[0] ?? null;
    const invitations = await listInvitations(tx, project.businessId);
    return { project, timeline, tasks, business, website, invitations };
  });
  if (!data) notFound();
  const { project, timeline, tasks, business, website, invitations } = data;

  const provisionIndustry = first(query.industry);
  const needsDesign = !project.businessId || !website;
  const designIndustry = business?.industry_key ?? provisionIndustry;
  const industries = !project.businessId ? await runAs(actor, listIndustries) : [];
  const themes =
    needsDesign && designIndustry ? await runAs(actor, (tx) => provisioningThemes(tx, designIndustry)) : [];
  const open = invitations.find((i) => i.status === 'recorded' || i.status === 'sent');
  const ownerJoined = invitations.some((i) => i.status === 'accepted');
  const emailConfigured = invitationEmailConfigured();
  const preview = project.businessId && website ? draftPreviewUrl(project.businessId) : null;
  const notice = first(query.notice);
  const error = first(query.error);
  const openTasks = tasks.filter((task) => task.status === 'open');

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={5}>
          <header>
            <nav aria-label="Breadcrumb">
              <Link href="/projects">Projects</Link>
            </nav>
            <h1>{project.title}</h1>
            <Inline gap={2} style={{ flexWrap: 'wrap' }}>
              <span className={styles.muted}>
                {project.reference} · {project.templateKey === 'launch_package' ? 'Business Launch Package' : 'Custom website'}{' '}
                v{project.templateVersion}
              </span>
              <Badge tone="info">{project.stageName}</Badge>
              {project.onHold && <Badge tone="warning">On hold</Badge>}
              {project.closedAt ? (
                <Badge>Closed</Badge>
              ) : project.fundedAt ? (
                <Badge tone="success">Funded ({project.fundingMode === 'prototype_manual' ? 'prototype' : 'verified'})</Badge>
              ) : (
                <Badge tone="neutral">Not funded</Badge>
              )}
            </Inline>
          </header>

          {notice && (
            <Alert tone="success" title="Done">
              {notice}
            </Alert>
          )}
          {error && (
            <Alert tone="critical" title="Needs attention">
              {error}
            </Alert>
          )}

          {!project.businessId ? (
            <Card title="Provision the client">
              <Stack gap={4}>
                <p className={styles.muted}>
                  Creates the business, a starter website in the theme you choose, and the owner invitation.
                  {!project.fundedAt && ' This project is not funded yet: provisioning early is allowed and recorded.'}
                </p>
                <nav aria-label="Industry" className={styles.pillRow}>
                  {industries.map((i) => (
                    <Link
                      key={i.key}
                      href={`/projects/${project.id}?industry=${i.key}`}
                      className={i.key === provisionIndustry ? styles.pillActive : styles.pillLink}
                      aria-current={i.key === provisionIndustry ? 'page' : undefined}
                    >
                      {i.name}
                    </Link>
                  ))}
                </nav>
                {provisionIndustry && industries.some((i) => i.key === provisionIndustry) && !project.closedAt && (
                  <form action={provisionProjectAction}>
                    <Stack gap={4}>
                      <input type="hidden" name="projectId" value={project.id} />
                      <BusinessFields
                        industryKey={provisionIndustry}
                        defaults={{
                          displayName: project.prospectName,
                          ownerEmail: project.prospectEmail,
                          contactPhone: project.prospectPhone,
                        }}
                      />
                      <DesignPicker themes={themes} previewOrigin={themePreviewOrigin()} />
                      <div>
                        <Button type="submit">Provision</Button>
                      </div>
                    </Stack>
                  </form>
                )}
              </Stack>
            </Card>
          ) : (
            <>
              <Card title="Client business">
                <dl className={styles.summaryList}>
                  <dt>Business</dt>
                  <dd>{business?.display_name ?? '—'}</dd>
                  <dt>Web name</dt>
                  <dd>{business?.slug ?? '—'}</dd>
                  <dt>Industry</dt>
                  <dd>{business?.industry_name ?? '—'}</dd>
                  <dt>Status</dt>
                  <dd>{business?.status ?? '—'}</dd>
                </dl>
              </Card>

              <Card title="Starter website">
                {website ? (
                  <Stack gap={3}>
                    <dl className={styles.summaryList}>
                      <dt>Theme</dt>
                      <dd>
                        {website.theme_name} v{website.semver}
                      </dd>
                      <dt>Palette</dt>
                      <dd>{website.palette_key ?? 'Theme default'}</dd>
                      <dt>Pages</dt>
                      <dd>{website.pages}</dd>
                    </dl>
                    <p className={styles.muted}>
                      Draft only. Every section starts unapproved, so nothing can be published by accident.
                    </p>
                    {preview ? (
                      <a href={preview} target="_blank" rel="noopener noreferrer">
                        Open the draft preview (opens in a new tab)
                      </a>
                    ) : (
                      <span className={styles.muted}>Draft previews are not switched on in this environment.</span>
                    )}
                  </Stack>
                ) : (
                  <form action={createStarterWebsiteAction}>
                    <Stack gap={4}>
                      <p>No starter website yet. Choose the design to create it.</p>
                      <input type="hidden" name="projectId" value={project.id} />
                      <DesignPicker themes={themes} previewOrigin={themePreviewOrigin()} />
                      <div>
                        <Button type="submit">Create starter website</Button>
                      </div>
                    </Stack>
                  </form>
                )}
              </Card>

              <Card title="Owner invitation">
                <Stack gap={4}>
                  {invitations.length === 0 ? (
                    <p className={styles.muted}>No invitation recorded.</p>
                  ) : (
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Email</th>
                          <th>Status</th>
                          <th>Last attempt</th>
                          <th>Expires</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invitations.map((i) => {
                          const state = INVITATION[invitationState(i)];
                          return (
                            <tr key={i.id}>
                              <td>{i.email}</td>
                              <td>
                                <Badge tone={state.tone}>{state.label}</Badge>
                                {i.sendCount > 0 && <div className={styles.muted}>Sent {i.sendCount}×</div>}
                              </td>
                              <td>
                                {formatDateTime(i.lastSentAt)}
                                {i.lastDeliveryDetail && <div className={styles.muted}>{i.lastDeliveryDetail}</div>}
                              </td>
                              <td>{i.status === 'accepted' ? formatDateTime(i.acceptedAt) : formatDateTime(i.expiresAt)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}

                  {!emailConfigured && !ownerJoined && (
                    <Alert tone="warning" title="Invitation email is not configured">
                      Invitations are recorded but not sent until the Supabase service role key is set on the server.
                    </Alert>
                  )}

                  {open && emailConfigured && (
                    <form action={sendInvitationAction}>
                      <input type="hidden" name="projectId" value={project.id} />
                      <input type="hidden" name="businessId" value={project.businessId} />
                      <Button type="submit" variant="secondary">
                        {open.status === 'sent' ? 'Resend invitation' : 'Send invitation'}
                      </Button>
                    </form>
                  )}

                  {!ownerJoined && (
                    <details>
                      <summary>Invite a different address</summary>
                      <form action={reissueInvitationAction}>
                        <Stack gap={3}>
                          <input type="hidden" name="projectId" value={project.id} />
                          <input type="hidden" name="businessId" value={project.businessId} />
                          <Field label="Owner’s email address" required>
                            {(c) => <Input {...c} name="email" type="email" maxLength={254} />}
                          </Field>
                          <Field label="Reason" hint="For example: typo in the address." required>
                            {(c) => <Input {...c} name="reason" minLength={5} maxLength={300} />}
                          </Field>
                          <div>
                            <Button type="submit" variant="secondary">
                              Replace the invitation
                            </Button>
                          </div>
                        </Stack>
                      </form>
                    </details>
                  )}
                </Stack>
              </Card>
            </>
          )}

          <Card title={`Open tasks (${openTasks.length})`}>
            {openTasks.length === 0 ? (
              <p className={styles.muted}>No open tasks at this stage.</p>
            ) : (
              <ul className={styles.list}>
                {openTasks.map((task) => (
                  <li key={task.id}>
                    {task.title}
                    {task.blocksExit && <span className={styles.muted}> · required before the next stage</span>}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Timeline">
            <ol className={styles.timeline}>
              {timeline.map((event) => (
                <li key={event.eventId}>
                  <span className={styles.muted}>{formatDateTime(event.createdAt)}</span>
                  <span>
                    {EVENT_LABEL[event.kind] ?? event.kind}
                    {event.kind === 'transition' && event.toLabel ? `: ${event.fromLabel ?? '—'} → ${event.toLabel}` : ''}
                    {event.reason ? ` (${event.reason})` : ''}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </Stack>
      </Container>
    </main>
  );
}
