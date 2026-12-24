import { pdf } from '@react-pdf/renderer';

import { saveFile } from '@/lib';

import { type Props, ReportPdf } from './ReportPdf';

export async function savePdf(name: string, props: Props) {
  const blob = await pdf(<ReportPdf {...props} />).toBlob();
  saveFile(blob, name);
}
