import { useState } from 'react';
import { useNavigate } from 'react-router';

import { GenerateProgress, WhatAiDoes } from '@/components/domain';
import { PageHeader } from '@/components/layout';
import { Button, useToast } from '@/components/ui';
import { cancelJob, counted, errorMessage, paths } from '@/lib';

import type { ScenarioGeneration } from '../api';

const steps = [
  'Reads each approved requirement and the AI flags you resolved.',
  'Drafts distinct scenarios for the stated behavior without inventing failure paths.',
  'Links every scenario to the requirement it came from.',
  'Saves them as AI drafts. Nothing is approved until a person reviews it.',
];

type Props = {
  projectId: string;
  job: ScenarioGeneration;
};

export function Generating({ projectId, job }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const isArabic = job.items.some((item) => /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/.test(item.title));
  const copy = isArabic
    ? {
        title: 'جارٍ إنشاء سيناريوهات الاختبار',
        lede: `جارٍ قراءة ${job.items.length} متطلب معتمد. يمكنك مغادرة الصفحة؛ سنُعلمك عند جاهزية المسودات.`,
        cancel: 'إلغاء', noun: 'متطلب', finished: 'تمت قراءتها',
        drafting: 'جارٍ إعداد السيناريوهات…', unit: 'سيناريو', empty: 'لا توجد سيناريوهات',
      }
    : {
        title: 'Generating test scenarios',
        lede: `Reading ${counted(job.items.length, 'approved requirement')}. You can leave this page; we’ll notify you when the drafts are ready.`,
        cancel: 'Cancel', noun: 'requirement', finished: 'read',
        drafting: 'Drafting scenarios…', unit: 'scenario', empty: 'No scenarios',
      };

  async function cancel() {
    setBusy(true);
    try {
      await cancelJob(job.id);
      void navigate(paths.requirements(projectId));
    } catch (error) {
      toast(errorMessage(error));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={copy.title}
        lede={copy.lede}
        actions={
          <Button loading={busy} onClick={() => void cancel()}>
            {copy.cancel}
          </Button>
        }
      />
      <div className="grid items-start gap-5 desktop:grid-cols-[minmax(0,1fr)_minmax(15rem,20rem)]">
        <GenerateProgress
          items={job.items}
          noun={copy.noun}
          finished={copy.finished}
          drafting={copy.drafting}
          unit={copy.unit}
          empty={copy.empty}
          progress={job.progress}
          startedAt={job.startedAt}
        />
        <WhatAiDoes steps={steps} />
      </div>
    </>
  );
}
