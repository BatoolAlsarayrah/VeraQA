import { Text, View } from '@react-pdf/renderer';

import type { Priority, Report } from '@/types';

import { styles } from './styles';
import { token } from './tokens';

// The Severity Rule: Critical clay, High clay at 45%, Medium ochre, Low quiet text.
const levels: {
  level: Priority;
  label: string;
  fill: string;
  opacity: number;
  badge: [string, string];
}[] = [
  {
    level: 'critical',
    label: 'Critical',
    fill: 'bad-fill',
    opacity: 1,
    badge: ['bad-fill', 'on-bad'],
  },
  { level: 'high', label: 'High', fill: 'bad-fill', opacity: 0.45, badge: ['bad-bg', 'bad'] },
  { level: 'medium', label: 'Medium', fill: 'warn-fill', opacity: 1, badge: ['warn-bg', 'warn'] },
  { level: 'low', label: 'Low', fill: 'text-3', opacity: 1, badge: ['neutral-bg', 'text-2'] },
];

function Severity({ report }: { report: Report }) {
  const counts = report.openDefects;
  const top = Math.max(1, ...levels.map(({ level }) => counts[level]));
  return (
    <View style={[styles.panel, { flex: 1 }]}>
      <Text style={[styles.title, { marginBottom: 8 }]}>Open defects by severity</Text>
      {levels.map(({ level, label, fill, opacity, badge: [bg, ink] }) => (
        <View key={level} style={[styles.row, { gap: 8, marginTop: 4 }]}>
          <View style={{ width: 44 }}>
            <Text
              style={{
                alignSelf: 'flex-start',
                paddingHorizontal: 4,
                paddingVertical: 1,
                borderRadius: 3,
                fontSize: 7.5,
                fontWeight: 600,
                backgroundColor: token(bg),
                color: token(ink),
              }}
            >
              {label}
            </Text>
          </View>
          <View
            style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: token('neutral-bg') }}
          >
            <View
              style={{
                width: `${String((counts[level] / top) * 100)}%`,
                height: 5,
                borderRadius: 3,
                opacity,
                backgroundColor: token(fill),
              }}
            />
          </View>
          <Text style={{ width: 14, textAlign: 'right', fontWeight: 600 }}>{counts[level]}</Text>
        </View>
      ))}
      <Text style={[styles.title, { marginTop: 12, marginBottom: 4 }]}>Defects by status</Text>
      {[
        ['Open or reopened', report.defectStatuses.open],
        ['In progress', report.defectStatuses.inProgress],
        ['Fixed / ready for retest', report.defectStatuses.readyForRetest],
        ['Closed', report.defectStatuses.closed],
        ['Invalid', report.defectStatuses.invalid],
      ].map(([label, value]) => (
        <View key={label} style={[styles.row, { justifyContent: 'space-between', marginTop: 3 }]}>
          <Text style={styles.note}>{label}</Text>
          <Text style={{ fontSize: 8, fontWeight: 600 }}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

function Ai({ counts }: { counts: Report['ai'] }) {
  const parts = [
    { label: 'Accepted as is', value: counts.accepted, color: 'ai' },
    { label: 'Edited first', value: counts.edited, color: 'ai-border' },
    { label: 'Rejected', value: counts.rejected, color: 'text-3' },
  ];
  const total = counts.accepted + counts.edited + counts.rejected;
  return (
    <View style={[styles.panel, { flex: 1 }]}>
      <Text style={styles.title}>AI suggestions</Text>
      <Text style={[styles.note, { marginBottom: 8 }]}>
        What reviewers did with what the AI drafted.
      </Text>
      {total === 0 ? (
        <Text style={styles.note}>Nothing the AI drafted has been reviewed yet.</Text>
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: 1.5, height: 8 }}>
            {parts
              .filter((part) => part.value > 0)
              .map((part) => (
                <View
                  key={part.label}
                  style={{ flexGrow: part.value / total, backgroundColor: token(part.color) }}
                />
              ))}
          </View>
          <View style={[styles.row, { gap: 16, marginTop: 8 }]}>
            {parts.map((part) => (
              <View key={part.label}>
                <Text style={{ fontSize: 12, fontWeight: 600 }}>{part.value}</Text>
                <Text style={styles.note}>{part.label}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

export function PdfBreakdown({ report }: { report: Report }) {
  return (
    <View style={[styles.row, { gap: 12, alignItems: 'stretch' }]} wrap={false}>
      <Severity report={report} />
      <Ai counts={report.ai} />
    </View>
  );
}
