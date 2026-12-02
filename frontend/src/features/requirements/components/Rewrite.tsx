import { AiSuggestion } from '@/components/domain';

import { diff } from '../words';

type Props = {
  text: string;
  rewrite: string;
};

export function Rewrite({ text, rewrite }: Props) {
  const changes = diff(text, rewrite);

  return (
    <AiSuggestion>
      {changes.map((piece, index) => {
        if (piece.change === 'removed') {
          return (
            <span key={index}>
              <del>
                <span className="sr-only">Remove: </span>
                {piece.text}
              </del>
            </span>
          );
        }
        if (piece.change === 'added') {
          return (
            <ins key={index}>
              <span className="sr-only">Add: </span>
              {piece.text}
            </ins>
          );
        }
        return <span key={index}>{piece.text}</span>;
      })}
    </AiSuggestion>
  );
}
