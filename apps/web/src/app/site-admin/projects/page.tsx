import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Card, Container, Inline, Stack } from '@eds/ui';
import { listProjects } from '@eds/domain-workflow';
import { AccessDenied } from '@/components/AccessDenied';
import { runAs } from '@/lib/db.server';
import { actorFor, requireStaff } from '@/lib/session.server';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = { title: 'Projects' };

type SearchParams = { [name: string]: string | string[] | undefined };

const formatDate = (d: Date) => new Date(d).toLocaleDateString('en-NG', { dateStyle: 'medium' });

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const access = await requireStaff('production.manage');
  if (access.status !== 'ok') {
    return <AccessDenied reason="Projects are available to EDS operators and administrators." />;
  }
  const includeClosed = (await searchParams).show === 'all';
  const projects = await runAs(actorFor(access.session), (tx) => listProjects(tx, { includeClosed }));

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={5}>
          <Inline gap={4} style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div>
              <nav aria-label="Breadcrumb">
                <Link href="/">EDS Admin</Link>
              </nav>
              <h1>Projects</h1>
            </div>
            <Link href="/projects/new" className={styles.pillActive}>
              New project
            </Link>
          </Inline>

          <nav aria-label="Project filter" className={styles.pillRow}>
            <Link href="/projects" className={includeClosed ? styles.pillLink : styles.pillActive}>
              Open
            </Link>
            <Link href="/projects?show=all" className={includeClosed ? styles.pillActive : styles.pillLink}>
              All, including closed
            </Link>
          </nav>

          <Card>
            {projects.length === 0 ? (
              <p className={styles.muted}>
                No projects yet. <Link href="/projects/new">Create the first one</Link>.
              </p>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Client</th>
                    <th>Stage</th>
                    <th>Owner</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link href={`/projects/${p.id}`}>
                          <strong>{p.title}</strong>
                        </Link>
                        <div className={styles.muted}>
                          {p.reference} · {p.templateName}
                        </div>
                      </td>
                      <td>
                        {p.businessName ?? p.prospectName ?? '—'}
                        <div className={styles.muted}>{p.businessId ? 'Provisioned' : 'Not provisioned'}</div>
                      </td>
                      <td>
                        <Inline gap={2} style={{ flexWrap: 'wrap' }}>
                          <span>{p.stageName}</span>
                          {p.onHold && <Badge tone="warning">On hold</Badge>}
                          {p.closedAt ? (
                            <Badge>Closed</Badge>
                          ) : p.fundedAt ? (
                            <Badge tone="success">Funded</Badge>
                          ) : (
                            <Badge tone="info">Not funded</Badge>
                          )}
                        </Inline>
                      </td>
                      <td>{p.ownerName ?? '—'}</td>
                      <td>{formatDate(p.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </Stack>
      </Container>
    </main>
  );
}
