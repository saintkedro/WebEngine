import styles from '@/app/surfaces.module.css';

/** Sits above a rendered site so nobody mistakes sample or draft content for a live website. */
export function PreviewBanner({ kind, children }: { kind: 'sample' | 'draft'; children?: React.ReactNode }) {
  return (
    <div className={styles.previewBanner} role="note">
      <strong>{kind === 'sample' ? 'Sample preview' : 'Draft preview'}</strong>
      <span>
        {kind === 'sample'
          ? 'This is example content, not a real business.'
          : 'This is a private draft. It is not published and is not visible to your customers.'}
      </span>
      {children}
    </div>
  );
}
