import { Text, View } from '@react-pdf/renderer';

import type { Report } from '@/types';

import { percent } from '../share';
import { styles } from './styles';
import { token } from './tokens';

type Run = Report['runs'][number];

const results = [
  { key: 'passed', label: 'Passed', color: 'ok-fill' },
  { key: 'failed', label: 'Failed', color: 'bad-fill' },
  { key: 'blocked', label: 'Blocked', color: 'warn-fill' },
  { key: 'notRun', label: 'Not run', color: 'neutral-bg' },
] as const;

function rate(run: Run) {
  const value = percent(run.passed, run.passed + run.failed + run.blocked);
  return value === null ? '—' : `${String(value)}%`;
}

export function PdfRuns({ runs }: { runs: Run[] }) {
  return (
    <View style={styles.panel} wrap={false}>
      <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
        <View>
          <Text style={styles.title}>Test results by run</Text>
          <Text style={styles.note}>Pass rate counts only tests that were run.</Text>
        </View>
        <View style={[styles.row, { gap: 8 }]}>
          {results.map((result) => (
            <View key={result.key} style={[styles.row, { gap: 3 }]}>
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: token(result.color),
                }}
              />
              <Text style={styles.note}>{result.label}</Text>
            </View>
          ))}
        </View>
      </View>
      {runs.length === 0 ? (
        <Text style={styles.note}>No runs in this period.</Text>
      ) : (
        runs.map((run) => {
          const total = results.reduce((sum, result) => sum + run[result.key], 0);
          return (
            <View key={run.number} style={[styles.row, { gap: 8, marginTop: 5 }]}>
              <Text style={[styles.id, { width: 36 }]}>{`Run ${String(run.number)}`}</Text>
              <View style={{ flex: 1, flexDirection: 'row', gap: 1.5, height: 9 }}>
                {results
                  .filter((result) => run[result.key] > 0)
                  .map((result) => (
                    <View
                      key={result.key}
                      style={{
                        flexGrow: run[result.key] / total,
                        backgroundColor: token(result.color),
                      }}
                    />
                  ))}
              </View>
              <Text style={{ width: 28, textAlign: 'right', fontWeight: 600 }}>{rate(run)}</Text>
            </View>
          );
        })
      )}
    </View>
  );
}
