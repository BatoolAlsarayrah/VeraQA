import { Field, Select } from '@/components/ui';
import type { TraceRequirement } from '@/types';

type Props = {
  requirements: TraceRequirement[];
  value: string;
  onPick: (id: string) => void;
};

export function RequirementPicker({ requirements, value, onPick }: Props) {
  return (
    <Field label="Requirement" className="w-full tablet:w-85">
      <Select value={value} onChange={(event) => onPick(event.target.value)}>
        <option value="all">All requirements</option>
        {requirements.map((requirement) => (
          <option key={requirement.id} value={requirement.id}>
            {`${requirement.id} ${requirement.title}`}
          </option>
        ))}
      </Select>
    </Field>
  );
}
