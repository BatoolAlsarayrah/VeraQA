import { Document, Page, Text, View } from '@react-pdf/renderer';

import type { Report } from '@/types';

import { PdfBreakdown } from './PdfBreakdown';
import { PdfCoverage } from './PdfCoverage';
import { PdfRuns } from './PdfRuns';
import { PdfSummary } from './PdfSummary';
import { PdfWorkload } from './PdfWorkload';
import { styles } from './styles';
import { token } from './tokens';

export type Props = { report: Report; project: string; period: string; made: string };

export function ReportPdf({ report, project, period, made }: Props) {
  return (
    <Document title={`${project} report`} author="VeraQA" creator="VeraQA" producer="VeraQA">
      <Page size="A4" style={styles.page}>
        <Text fixed style={[styles.footer, { left: 40 }]}>{`${project} · ${period}`}</Text>
        <Text
          fixed
          style={[styles.footer, { left: 40, right: 40, textAlign: 'right' }]}
          render={({ pageNumber, totalPages }) =>
            `Page ${String(pageNumber)} of ${String(totalPages)}`
          }
        />
        <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 16 }]}>
          <View>
            <Text style={{ fontSize: 9, fontWeight: 700, color: token('primary') }}>VeraQA</Text>
            <Text style={{ fontSize: 18, fontWeight: 700 }}>{`${project} report`}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.note}>{period}</Text>
            <Text style={styles.note}>{`Made ${made}`}</Text>
          </View>
        </View>
        <PdfSummary report={report} />
        <PdfRuns runs={report.runs} />
        <PdfBreakdown report={report} />
        <PdfWorkload rows={report.workload} />
        <PdfCoverage rows={report.coverage} />
      </Page>
    </Document>
  );
}
