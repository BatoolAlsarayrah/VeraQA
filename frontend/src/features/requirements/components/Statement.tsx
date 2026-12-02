import { FlaggedText } from '@/components/domain';
import type { Requirement } from '@/types';

import { flagged } from '../words';

type Props = {
  requirement: Requirement;
  active: number | null;
  onActive: (n: number | null) => void;
};

export function Statement({ requirement, active, onActive }: Props) {
  const { text, original, findings, source } = requirement;
  const fromFile = Boolean(source.file);

  return (
    <div className="flex flex-col gap-1">
      <p className="text-caption text-text-2">
        {original
          ? 'Requirement text'
          : fromFile
            ? 'Original text, exactly as written in the SRS'
            : 'Text as typed in'}
      </p>
      <p className="text-body-lg text-pretty text-text tablet:text-statement">
        {flagged(text, findings).map((piece, index) =>
          piece.findings.length ? (
            <span
              key={index}
              onMouseEnter={() => onActive(piece.findings[0] ?? null)}
              onMouseLeave={() => onActive(null)}
            >
              <FlaggedText
                findings={piece.findings}
                active={active !== null && piece.findings.includes(active)}
              >
                {piece.text}
              </FlaggedText>
            </span>
          ) : (
            piece.text
          ),
        )}
      </p>
      {original && (
        <div className="mt-2 border-l-2 border-border pl-3">
          <p className="text-caption text-text-2">
            {fromFile ? 'Original in the SRS' : 'Original, as typed in'}
          </p>
          <p className="text-body-sm text-text-2">{original}</p>
        </div>
      )}
    </div>
  );
}
