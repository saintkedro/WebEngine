import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert, Button, Card, Container, Field, Input, Stack } from '@eds/ui';
import { AccessDenied } from '@/components/AccessDenied';
import { BusinessFields, DesignPicker } from '@/components/ProvisionFields';
import { runAs } from '@/lib/db.server';
import { invitationEmailConfigured } from '@/lib/invitations.server';
import { createProjectAction } from '@/lib/project-actions';
import { listIndustries, provisioningThemes, themePreviewOrigin } from '@/lib/projects.server';
import { actorFor, requireStaff } from '@/lib/session.server';
import styles from '../../../surfaces.module.css';

export const metadata: Metadata = { title: 'New project' };

type SearchParams = { [name: string]: string | string[] | undefined };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const access = await requireStaff('production.manage');
  if (access.status !== 'ok') {
    return <AccessDenied reason="Creating projects is available to EDS operators and administrators." />;
  }
  const query = await searchParams;
  const actor = actorFor(access.session);
  const industries = await runAs(actor, listIndustries);
  const industry = industries.find((i) => i.key === first(query.industry));
  const themes = industry ? await runAs(actor, (tx) => provisioningThemes(tx, industry.key)) : [];
  const error = first(query.error);

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={5}>
          <header>
            <nav aria-label="Breadcrumb">
              <Link href="/projects">Projects</Link>
            </nav>
            <h1>New project</h1>
            <p className={styles.muted}>
              Create the project and, when you are ready, provision the client: their business, a starter website in
              the theme you choose, and an invitation for the owner. Provisioning before payment is allowed and
              recorded; building and publishing still wait for verified funding.
            </p>
          </header>

          {error && (
            <Alert tone="critical" title="Not created">
              {error}
            </Alert>
          )}

          <Card title="1. Industry">
            <nav aria-label="Industry" className={styles.pillRow}>
              {industries.map((i) => (
                <Link
                  key={i.key}
                  href={`/projects/new?industry=${i.key}`}
                  className={i.key === industry?.key ? styles.pillActive : styles.pillLink}
                  aria-current={i.key === industry?.key ? 'page' : undefined}
                >
                  {i.name}
                </Link>
              ))}
            </nav>
            {industries.length === 0 && (
              <p className={styles.muted}>No industries are set up. Run the database seed first.</p>
            )}
          </Card>

          {industry && (
            <form action={createProjectAction}>
              <Stack gap={5}>
                <Card title="2. Project">
                  <Stack gap={4}>
                    <fieldset className={styles.optionGroup}>
                      <legend>Type of project</legend>
                      <label className={styles.option}>
                        <input type="radio" name="templateKey" value="launch_package" defaultChecked />
                        Business Launch Package
                      </label>
                      <label className={styles.option}>
                        <input type="radio" name="templateKey" value="custom_website" />
                        Custom website
                      </label>
                    </fieldset>
                    <Field label="Project title" hint="Optional. Defaults to “<business name> website”.">
                      {(c) => <Input {...c} name="title" maxLength={160} />}
                    </Field>
                  </Stack>
                </Card>

                <Card title={`3. Client business (${industry.name})`}>
                  <BusinessFields industryKey={industry.key} />
                </Card>

                <Card title="4. Starter website design">
                  <DesignPicker themes={themes} previewOrigin={themePreviewOrigin()} />
                </Card>

                <Card title="5. Provision">
                  <Stack gap={3}>
                    <label className={styles.option}>
                      <input type="checkbox" name="provisionNow" defaultChecked />
                      Provision now: create the business, the starter website and the owner invitation
                    </label>
                    {!invitationEmailConfigured() && (
                      <Alert tone="warning" title="Invitation email is not configured">
                        The invitation will be recorded but not sent until the Supabase service role key is set on the
                        server. You can send it later from the project.
                      </Alert>
                    )}
                    <div>
                      <Button type="submit">Create project</Button>
                    </div>
                  </Stack>
                </Card>
              </Stack>
            </form>
          )}
        </Stack>
      </Container>
    </main>
  );
}
