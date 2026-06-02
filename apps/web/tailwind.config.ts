import type { Config } from 'tailwindcss';
// @ts-ignore
import sharedPreset from '@otobus/config/tailwind';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  presets: [sharedPreset],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
