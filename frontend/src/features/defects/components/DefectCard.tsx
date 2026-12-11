import * as m from 'motion/react-m';
import { Link } from 'react-router';

import { cn, paths } from '@/lib';
import type { DefectSummary } from '@/types';

import { useBoard } from '../board';
import { CardFace } from './CardFace';
import { MoveMenu } from './MoveMenu';

type Props = {
  projectId: string;
  defect: DefectSummary;
};

const card =
  'group relative flex flex-col gap-2 rounded-sm border border-border bg-surface p-3 shadow-card outline-offset-2 outline-primary transition-[box-shadow,translate] duration-200 ease-standard has-focus-visible:outline-2';

export function DefectCard({ projectId, defect }: Props) {
  const { id, title } = defect;
  const { movesFor, pick, useDrag } = useBoard();
  const moves = movesFor(defect);
  const { node, listeners, dragging } = useDrag(defect);

  return (
    <m.li
      ref={node}
      {...listeners}
      data-defect={id}
      layout="position"
      layoutId={`defect-${id}`}
      transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        card,
        dragging
          ? 'border-dashed border-border-2 shadow-none *:opacity-40'
          : 'hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:hover:translate-y-0',
        listeners && moves.length > 0 && 'cursor-grab',
      )}
    >
      <CardFace
        defect={defect}
        title={
          <Link
            to={paths.defect(projectId, id)}
            draggable={false}
            className="line-clamp-2 text-body font-medium text-pretty text-text no-underline outline-none after:absolute after:inset-0 after:rounded-sm"
          >
            {title}
          </Link>
        }
        menu={
          moves.length > 0 && (
            <div className="-my-1 transition-opacity pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100">
              <MoveMenu id={id} moves={moves} onPick={(move) => pick(defect, move)} />
            </div>
          )
        }
      />
    </m.li>
  );
}
