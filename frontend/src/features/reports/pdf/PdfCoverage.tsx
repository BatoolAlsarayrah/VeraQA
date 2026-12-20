import { Text, View } from '@react-pdf/renderer';

import type { Report } from '@/types';

import { styles } from './styles';
import { token } from './tokens';

const counts = [
  { key: 'scenarios', label: 'Scenarios' },
  { key: 'testCases', label: 'Test cases' },
  { key: 'passed', label: 'Passed' },
  { key: 'openDefects', label: 'Open defects' },
] as const;

const number = { width: 56, textAlign: 'right' as const };
const line = { borderTopWidth: 1, borderTopColor: token('border') };

export function PdfCoverage({ rows }: { rows: Report['coverage'] }) {
  return (
    <View style={styles.panel}>
      <View minPresenceAhead={60}>
        <Text style={styles.title}>Requirement coverage</Text>
        <Text style={[styles.note, { marginBottom: 6 }]}>
          Approved requirements and how far each one has been tested.
        </Text>
      </View>
      {rows.length === 0 ? (
        <Text style={styles.note}>No approved requirements yet.</Text>
      ) : (
        <>
          {/* Fixed inside the table, so the header row repeats on every page the table runs onto. */}
          <View
            fixed
            style={[
              styles.row,
              { paddingVertical: 4, fontSize: 8, fontWeight: 700, color: token('text-2') },
            ]}
          >
            <Text style={{ flex: 1 }}>Requirement</Text>
            {counts.map((count) => (
              <Text key={count.key} style={number}>
                {count.label}
              </Text>
            ))}
          </View>
          {rows.map((row) => (
            <View
              key={row.requirement.id}
              wrap={false}
              style={[styles.row, line, { paddingVertical: 4 }]}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.id}>{row.requirement.id}</Text>
                <Text>{row.requirement.title}</Text>
              </View>
              {counts.map((count) => (
                <Text key={count.key} style={number}>
                  {row[count.key]}
                </Text>
              ))}
            </View>
          ))}
        </>
      )}
    </View>
  );
}
