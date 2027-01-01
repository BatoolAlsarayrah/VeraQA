import { Document, Page, Text, View } from '@react-pdf/renderer';
import type { ReactNode } from 'react';

import type { Report } from '@/types';

import type { ReportContext } from '../report-context';
import { styles } from './styles';
import { token } from './tokens';

export type Props = {
  report: Report;
  project: string;
  context: ReportContext;
};

function formatReportDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value || 'Not specified';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(year, month - 1, day),
  );
}

const recommendations: Record<ReportContext['recommendation'], string> = {
  pending: 'Not decided',
  go: 'Go',
  'go-with-risks': 'Go with risks',
  'no-go': 'No-Go',
};

const severityLevels = [
  ['critical', 'Critical'],
  ['high', 'High'],
  ['medium', 'Medium'],
  ['low', 'Low'],
] as const;

const splitLines = (value: string) => value.split('\n').map((line) => line.trim()).filter(Boolean);

function BulletList({ value, empty }: { value: string; empty: string }) {
  const lines = splitLines(value);
  if (lines.length === 0) return <Text style={styles.note}>{empty}</Text>;
  return (
    <View>
      {lines.map((line, index) => (
        <Text key={`${String(index)}-${line}`} style={{ fontSize: 8.5, lineHeight: 1.35, marginTop: 3 }}>
          {`•  ${line}`}
        </Text>
      ))}
    </View>
  );
}

function Section({ title, children, style }: { title?: string; children: ReactNode; style?: { flex?: number } }) {
  return (
    <View style={[styles.panel, { marginBottom: 8, padding: 10 }, style]}>
      {title && <Text style={[styles.title, { marginBottom: 5 }]}>{title}</Text>}
      {children}
    </View>
  );
}

function ExecutionSummary({ report }: { report: Report }) {
  const execution = report.runs.reduce(
    (sum, run) => ({
      passed: sum.passed + run.passed,
      failed: sum.failed + run.failed,
      blocked: sum.blocked + run.blocked,
    }),
    { passed: 0, failed: 0, blocked: 0 },
  );
  const failed = execution.failed;
  const total = execution.passed + failed + execution.blocked;
  const items = [
    { label: 'Total executed', value: total, note: total ? '100% of executed cases' : 'No cases executed', color: 'border-2' },
    { label: 'Passed', value: execution.passed, note: `${total ? Math.round((execution.passed / total) * 100) : 0}% pass rate`, color: 'ok-fill' },
    { label: 'Failed', value: failed, note: `${total ? Math.round((failed / total) * 100) : 0}% fail rate`, color: 'bad-fill' },
    { label: 'Blocked', value: execution.blocked, note: `${total ? Math.round((execution.blocked / total) * 100) : 0}% blocked`, color: 'warn-fill' },
  ];
  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={[styles.title, { marginBottom: 5 }]}>Execution Summary</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {items.map((item) => (
          <View
            key={item.label}
            style={{
              flex: 1,
              padding: 9,
              borderWidth: 1,
              borderColor: token('border'),
              borderTopWidth: 3,
              borderTopColor: token(item.color),
              borderRadius: 5,
              backgroundColor: token('surface'),
            }}
          >
            <Text style={{ fontSize: 8, fontWeight: 600 }}>{item.label}</Text>
            <Text style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>{item.value}</Text>
            <Text style={[styles.note, { marginTop: 2 }]}>{item.note}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function DefectTable({ report }: { report: Report }) {
  const totals = severityLevels.reduce(
    (sum, [key]) => ({
      open: sum.open + report.defectBreakdown[key].open,
      retest: sum.retest + report.defectBreakdown[key].retest,
      closed: sum.closed + report.defectBreakdown[key].closed,
      total: sum.total + report.defectBreakdown[key].total,
    }),
    { open: 0, retest: 0, closed: 0, total: 0 },
  );
  const columns = [
    { key: 'open', label: 'Open' },
    { key: 'retest', label: 'Retest' },
    { key: 'closed', label: 'Closed' },
    { key: 'total', label: 'Total' },
  ] as const;
  return (
    <View>
      <Text style={{ fontSize: 8, fontWeight: 600, marginBottom: 4 }}>Defects by severity</Text>
      <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: token('border'), paddingBottom: 4 }]}>
        <Text style={{ flex: 1, fontSize: 7.5, fontWeight: 600 }}>Severity</Text>
        {columns.map((column) => (
          <Text key={column.key} style={{ width: 38, textAlign: 'right', fontSize: 7.5, fontWeight: 600 }}>
            {column.label}
          </Text>
        ))}
      </View>
      {severityLevels.map(([key, label]) => (
        <View key={key} style={[styles.row, { borderBottomWidth: 1, borderBottomColor: token('border'), paddingVertical: 4 }]}>
          <Text style={{ flex: 1, fontSize: 8 }}>{label}</Text>
          {columns.map((column) => (
            <Text key={column.key} style={{ width: 38, textAlign: 'right', fontSize: 8 }}>
              {report.defectBreakdown[key][column.key]}
            </Text>
          ))}
        </View>
      ))}
      <View style={[styles.row, { paddingTop: 4 }]}>
        <Text style={{ flex: 1, fontSize: 8, fontWeight: 700 }}>Total</Text>
        {columns.map((column) => (
          <Text key={column.key} style={{ width: 38, textAlign: 'right', fontSize: 8, fontWeight: 700 }}>
            {totals[column.key]}
          </Text>
        ))}
      </View>
    </View>
  );
}

function TopBugs({ report }: { report: Report }) {
  return (
    <View>
      <Text style={{ fontSize: 8, fontWeight: 600, marginBottom: 4 }}>Top open bugs</Text>
      {report.topOpenDefects.length ? (
        report.topOpenDefects.slice(0, 3).map((defect) => (
          <Text key={defect.id} style={{ fontSize: 8, lineHeight: 1.35, marginTop: 3 }}>
            {`•  ${defect.id} [${defect.severity.charAt(0).toUpperCase()}${defect.severity.slice(1)}] — ${defect.title}`}
          </Text>
        ))
      ) : (
        <Text style={styles.note}>No open bugs.</Text>
      )}
    </View>
  );
}

export function ReportPdf({ report, project, context }: Props) {
  const recommendation = recommendations[context.recommendation];
  const recommendationColor = context.recommendation === 'go'
    ? token('ok-bg')
    : context.recommendation === 'no-go'
      ? token('bad-bg')
      : context.recommendation === 'go-with-risks'
        ? token('warn-bg')
        : token('neutral-bg');

  return (
    <Document title={`${project} test summary report`} author="VeraQA" creator="VeraQA" producer="VeraQA">
      <Page size="A4" style={[styles.page, { paddingTop: 30, paddingBottom: 42, paddingHorizontal: 34 }]}>
        <Text fixed style={[styles.footer, { left: 34 }]}>Confidential | Software QA Department</Text>
        <Text
          fixed
          style={[styles.footer, { left: 34, right: 34, textAlign: 'right' }]}
          render={({ pageNumber, totalPages }) => `Page ${String(pageNumber)} of ${String(totalPages)}`}
        />
        <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'flex-start', borderBottomWidth: 1, borderBottomColor: token('border'), paddingBottom: 10, marginBottom: 9 }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={{ fontSize: 19, fontWeight: 700 }}>TEST SUMMARY REPORT</Text>
            <Text style={[styles.note, { marginTop: 4 }]}>
              {`${project}  |  Release: ${context.release}  |  Environment: ${context.environment}  |  Period: ${context.period}  |  Prepared by: ${context.preparedBy}`}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 8, color: token('text-2') }}>
              Report date: {formatReportDate(context.reportDate)}
            </Text>
            <View style={{ backgroundColor: recommendationColor, borderRadius: 5, paddingHorizontal: 9, paddingVertical: 5, marginTop: 6 }}>
              <Text style={{ fontSize: 8, fontWeight: 700 }}>{recommendation.toUpperCase()}</Text>
            </View>
          </View>
        </View>

        <Text style={[styles.title, { marginBottom: 5 }]}>Scope</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          <Section title="IN-SCOPE" style={{ flex: 1 }}>
            <BulletList value={context.inScope} empty="No in-scope details provided." />
          </Section>
          <Section title="OUT-OF-SCOPE" style={{ flex: 1 }}>
            <BulletList value={context.outOfScope} empty="No out-of-scope details provided." />
          </Section>
        </View>

        <ExecutionSummary report={report} />

        <Text style={[styles.title, { marginBottom: 5 }]}>Defects & Critical Issues</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          <Section style={{ flex: 1 }}>
            <DefectTable report={report} />
          </Section>
          <Section style={{ flex: 1 }}>
            <TopBugs report={report} />
          </Section>
        </View>

        <Text style={[styles.title, { marginBottom: 5 }]}>Risks & Recommendation</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Section title="Risks & blockers" style={{ flex: 1 }}>
            <BulletList value={context.risksAndBlockers} empty="No risks or blockers reported." />
          </Section>
          <Section title="QA recommendation & sign-off" style={{ flex: 1 }}>
            <Text style={{ fontSize: 8, lineHeight: 1.35, marginTop: 2 }}>
              {`Recommendation: ${recommendation}. ${context.recommendationDetails || ''}`}
            </Text>
            {context.nextSteps && (
              <View style={{ marginTop: 5 }}>
                <Text style={{ fontSize: 8, fontWeight: 600 }}>Next steps</Text>
                <BulletList value={context.nextSteps} empty="" />
              </View>
            )}
            <Text style={[styles.note, { marginTop: 6 }]}>
              {`Signed off by: ${context.signedOffBy || 'Not specified'}`}
            </Text>
          </Section>
        </View>
      </Page>
    </Document>
  );
}
