import { useEffect, useState } from 'react';

import { cn } from '@/lib';

const imageUpdated = 'veraqa:project-image-updated';
type Props = { projectId: string; name: string; size?: 32 | 40 | 48; className?: string };
const sizes = { 32: 'size-8 text-body-sm', 40: 'size-10 text-title', 48: 'size-12 text-title' };

export function ProjectAvatar(props: Props) {
  return <ProjectAvatarImage key={props.projectId} {...props} />;
}

function ProjectAvatarImage({ projectId, name, size = 40, className }: Props) {
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const update = (event: Event) => {
      const detail = (event as CustomEvent<{ projectId: string }>).detail;
      if (detail?.projectId === projectId) {
        setFailed(false);
        setVersion((current) => current + 1);
      }
    };
    window.addEventListener(imageUpdated, update);
    return () => window.removeEventListener(imageUpdated, update);
  }, [projectId]);

  const apiBase = (import.meta.env.VITE_API_BASE_URL || window.location.origin).replace(/\/+$/, '');
  const image = `${apiBase}/api/projects/${encodeURIComponent(projectId)}/image?v=${String(version)}`;

  return (
    <span aria-hidden="true" className={cn('relative inline-grid shrink-0 place-items-center overflow-hidden rounded-xl bg-primary-soft font-semibold text-primary', sizes[size], className)}>
      {(name.trim()[0] ?? '?').toLocaleUpperCase()}
      {!failed && <img src={image} alt="" className="absolute inset-0 size-full object-cover" onError={() => setFailed(true)} />}
    </span>
  );
}
