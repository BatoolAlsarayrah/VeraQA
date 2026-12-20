import plex400 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff?url';
import plex600 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff?url';
import plex700 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-700-normal.woff?url';
import arabic400 from '@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff?url';
import arabic600 from '@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff?url';
import mono400 from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff?url';
import { Font } from '@react-pdf/renderer';

// The PDF renderer reads WOFF but not WOFF2. Arabic is a fallback family, so project names and
// titles written in Arabic still join and read right to left.
Font.register({
  family: 'Plex',
  fonts: [
    { src: plex400, fontWeight: 400 },
    { src: plex600, fontWeight: 600 },
    { src: plex700, fontWeight: 700 },
  ],
});
Font.register({
  family: 'PlexArabic',
  fonts: [
    { src: arabic400, fontWeight: 400 },
    { src: arabic600, fontWeight: 600 },
    { src: arabic600, fontWeight: 700 },
  ],
});
Font.register({ family: 'Mono', src: mono400 });
Font.registerHyphenationCallback((word) => [word]);

export const sans = ['Plex', 'PlexArabic'];
export const mono = ['Mono', 'PlexArabic'];
