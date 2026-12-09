import { TextWithIds } from '@/components/domain';
import { Panel } from '@/components/ui';
import { when } from '@/lib';
import type { DefectNote } from '@/types';

const said = { fix: 'wrote a fix note', invalid: 'gave a reason for marking it invalid' };

export function DeveloperNotes({ notes }: { notes: DefectNote[] }) {
  if (notes.length === 0) return null;

  return (
    <Panel title="Developer notes">
      <ul className="flex flex-col gap-4">
        {notes.map((note) => (
          <li key={`${note.at}-${note.kind}`} className="flex animate-settle flex-col gap-0.5">
            <p className="text-body-sm text-text">
              <span className="font-semibold">{note.author.name}</span> {said[note.kind]}
            </p>
            <p className="text-body text-text">
              <TextWithIds>{note.text}</TextWithIds>
            </p>
            <p className="text-caption text-text-2">{when(note.at)}</p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
