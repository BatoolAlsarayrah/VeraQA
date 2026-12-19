import { Text, View } from '@react-pdf/renderer';

import { roleLabels } from '@/lib';
import type { Report } from '@/types';

import { styles } from './styles';
import { token } from './tokens';

export function PdfWorkload({ rows }: { rows: Report['workload'] }) {
  const busy = rows.filter((row) => row.total > 0 || row.done > 0);

  return (
    <View style={styles.panel} wrap={false}>
      <Text style={[styles.title, { marginBottom: 4 }]}>Team workload</Text>
      {busy.length === 0 ? (
        <Text style={styles.note}>Nobody has work assigned yet.</Text>
      ) : (
        busy.map((row, index) => (
          <View
            key={row.person.id}
            style={[
              styles.row,
              {
                justifyContent: 'space-between',
                paddingVertical: 4,
                borderTopWidth: index ? 1 : 0,
                borderTopColor: token('border'),
              },
            ]}
          >
            <Text>
              <Text style={{ fontWeight: 600 }}>{row.person.name}</Text>
              <Text style={styles.note}>{`  ${roleLabels[row.role]}`}</Text>
            </Text>
            <Text>{`${String(row.done)} of ${String(row.total)} done`}</Text>
          </View>
        ))
      )}
    </View>
  );
}
