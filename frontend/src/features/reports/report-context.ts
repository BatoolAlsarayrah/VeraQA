import type { ReportPeriod } from '@/types';

export type ReportRecommendation = 'pending' | 'go' | 'go-with-risks' | 'no-go';

export type ReportContext = {
  reportDate: string;
  release: string;
  environment: string;
  period: string;
  preparedBy: string;
  inScope: string;
  outOfScope: string;
  risksAndBlockers: string;
  recommendation: ReportRecommendation;
  recommendationDetails: string;
  nextSteps: string;
  signedOffBy: string;
};

function todayDate() {
  const now = new Date();
  return `${String(now.getFullYear())}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export const emptyReportContext: ReportContext = {
  reportDate: todayDate(),
  release: '',
  environment: '',
  period: '',
  preparedBy: '',
  inScope: '',
  outOfScope: '',
  risksAndBlockers: '',
  recommendation: 'pending',
  recommendationDetails: '',
  nextSteps: '',
  signedOffBy: '',
};

function storageKey(projectId: string, period: ReportPeriod) {
  return `veraqa:test-summary-report:v2:${projectId}:${period}`;
}

export function loadReportContext(projectId: string, period: ReportPeriod): ReportContext {
  try {
    const saved = window.localStorage.getItem(storageKey(projectId, period));
    if (!saved) return emptyReportContext;
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object') return emptyReportContext;
    const value = parsed as Partial<ReportContext>;
    return {
      reportDate: typeof value.reportDate === 'string' ? value.reportDate : emptyReportContext.reportDate,
      release: typeof value.release === 'string' ? value.release : '',
      environment: typeof value.environment === 'string' ? value.environment : '',
      period: typeof value.period === 'string' ? value.period : '',
      preparedBy: typeof value.preparedBy === 'string' ? value.preparedBy : '',
      inScope: typeof value.inScope === 'string' ? value.inScope : '',
      outOfScope: typeof value.outOfScope === 'string' ? value.outOfScope : '',
      risksAndBlockers: typeof value.risksAndBlockers === 'string' ? value.risksAndBlockers : '',
      recommendation:
        value.recommendation === 'go' ||
        value.recommendation === 'go-with-risks' ||
        value.recommendation === 'no-go'
          ? value.recommendation
          : 'pending',
      recommendationDetails:
        typeof value.recommendationDetails === 'string' ? value.recommendationDetails : '',
      nextSteps: typeof value.nextSteps === 'string' ? value.nextSteps : '',
      signedOffBy: typeof value.signedOffBy === 'string' ? value.signedOffBy : '',
    };
  } catch {
    return emptyReportContext;
  }
}

export function saveReportContext(
  projectId: string,
  period: ReportPeriod,
  context: ReportContext,
) {
  try {
    window.localStorage.setItem(storageKey(projectId, period), JSON.stringify(context));
  } catch {
    // The on-screen report remains usable when browser storage is unavailable.
  }
}
