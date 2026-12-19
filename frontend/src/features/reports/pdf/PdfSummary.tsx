import { Text, View } from '@react-pdf/renderer';

import type { Report } from '@/types';

import { summaryStats } from '../stats';
import { styles } from './styles';
import { token } from './tokens';

export function PdfSummary({ report }: { report: Report }) {
  const stats = summaryStats(report);

  return (
    <View style={[styles.panel, { flexDirection: 'row', padding: 0 }]}>
      {stats.map((stat, index) => (
        <View
          key={stat.label}
          style={{
            flex: 1,
            padding: 10,
            borderLeftWidth: index ? 1 : 0,
            borderLeftColor: token('border'),
          }}
        >
          <Text style={{ fontSize: 8, fontWeight: 600, color: token('text-2') }}>{stat.label}</Text>
          <Text style={{ fontSize: 18, lineHeight: 1.3, fontWeight: 700, marginVertical: 2 }}>
            {stat.value === null ? '—' : `${String(stat.value)}${stat.unit ?? ''}`}
          </Text>
          {stat.note && <Text style={styles.note}>{stat.note}</Text>}
        </View>
      ))}
    </View>
  );
}
