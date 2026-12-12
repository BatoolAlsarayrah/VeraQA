import { useBack } from '@/hooks/useBack';

import { LinkButton } from '../Button';

type Props = {
  to: string;
  label: string;
};

export function BackButton(props: Props) {
  const { to, label } = useBack(props);
  return (
    <LinkButton
      to={to}
      icon="arrow-left"
      size="sm"
      aria-label={`Back to ${label}`}
      title={`Back to ${label}`}
      className="max-tablet:hidden"
    />
  );
}
