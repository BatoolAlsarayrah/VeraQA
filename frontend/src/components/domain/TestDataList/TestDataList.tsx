import type { TestDataItem } from '@/types';

type Props = {
  items: TestDataItem[];
};

export function TestDataList({ items }: Props) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-body-strong text-text">Test data</h3>
      <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-6 gap-y-1.5 text-body-sm tablet:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]">
        {items.map((item) => (
          <div key={item.label} className="col-span-full grid grid-cols-subgrid">
            <dt className="text-text-2">{item.label}</dt>
            <dd className="font-medium break-words text-text">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
