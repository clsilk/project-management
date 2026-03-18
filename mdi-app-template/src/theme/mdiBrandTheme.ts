import {
  createLightTheme,
  createDarkTheme,
  type BrandVariants,
  type Theme,
} from '@fluentui/react-components';

/**
 * MDI brand color palette derived from logo green #7db341.
 * Generated as a 16-step ramp from dark (shade 10) to light (shade 160).
 * This palette is shared across ALL MDI applications.
 */
const mdiBrand: BrandVariants = {
  10:  '#0a1a04',
  20:  '#142e0a',
  30:  '#1d4210',
  40:  '#275618',
  50:  '#316a20',
  60:  '#3b7e28',
  70:  '#469231',
  80:  '#52a53b',
  90:  '#5fb345',
  100: '#7db341',
  110: '#8dbe55',
  120: '#9cc96a',
  130: '#abd380',
  140: '#bbdd96',
  150: '#cbE7AD',
  160: '#dcf1c5',
};

export const mdiLightTheme: Theme = {
  ...createLightTheme(mdiBrand),
};

export const mdiDarkTheme: Theme = {
  ...createDarkTheme(mdiBrand),
  // In dark mode, override the brand background to be a deeper green
  // for better readability (Fluent's default dark brand can look washed out)
  colorBrandBackground: '#3b7e28',
  colorBrandBackgroundHover: '#469231',
  colorBrandBackgroundPressed: '#316a20',
};
