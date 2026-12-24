import { StyleSheet } from '@react-pdf/renderer';

import { mono, sans } from './fonts';
import { token } from './tokens';

export const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 56,
    paddingHorizontal: 40,
    fontFamily: sans,
    fontSize: 9,
    color: token('text'),
    backgroundColor: token('surface'),
  },
  panel: {
    borderWidth: 1,
    borderColor: token('border'),
    borderRadius: 6,
    padding: 12,
    marginBottom: 12,
  },
  title: { fontSize: 11, fontWeight: 600, marginBottom: 2 },
  note: { fontSize: 8, color: token('text-2') },
  id: { fontFamily: mono, fontSize: 8, color: token('text-2') },
  row: { flexDirection: 'row', alignItems: 'center' },
  footer: { position: 'absolute', bottom: 24, fontSize: 8, color: token('text-3') },
});
