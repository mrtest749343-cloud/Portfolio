// Latin-only font files (EN and FR need nothing else): smaller CSS, and the two fonts of each page can be preloaded.
// To use another font: add its latin .woff2 here, then put its family name in content/theme.yaml.
import unbounded from '@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2?url';
import instrument from '@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2?url';
import plex from '@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2?url';
import chakra500 from '@fontsource/chakra-petch/files/chakra-petch-latin-500-normal.woff2?url';
import chakra600 from '@fontsource/chakra-petch/files/chakra-petch-latin-600-normal.woff2?url';
import chakra700 from '@fontsource/chakra-petch/files/chakra-petch-latin-700-normal.woff2?url';

const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+2000-206F, U+20AC, U+2122, U+2190-2199, U+2212, U+2215';

// family -> files; the first file of a family is the one preloaded
export const FONTS = {
  'Unbounded Variable': [{ url: unbounded, weight: '200 900' }],
  'Instrument Sans Variable': [{ url: instrument, weight: '400 700' }],
  'IBM Plex Sans Variable': [{ url: plex, weight: '100 700' }],
  'Chakra Petch': [{ url: chakra600, weight: '600' }, { url: chakra500, weight: '500' }, { url: chakra700, weight: '700' }],
};

export const fontFaceCss = Object.entries(FONTS)
  .flatMap(([family, files]) => files.map(({ url, weight }) =>
    `@font-face{font-family:'${family}';font-style:normal;font-display:swap;font-weight:${weight};src:url(${url}) format('woff2');unicode-range:${LATIN}}`))
  .join('');

export const preloadFor = (families) => families.map((f) => FONTS[f]?.[0]?.url).filter(Boolean);
