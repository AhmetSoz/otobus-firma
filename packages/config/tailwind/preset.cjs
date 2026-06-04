/**
 * Ortak Tailwind preset — apps/web ve apps/admin tarafından kullanılır.
 * Kurumsal mavi (brand) + geleneksel sıcak kiremit (terracotta) aksan.
 * Fontlar next/font CSS değişkenleriyle gelir (web'de yüklenir; admin'de sistem fontuna düşer).
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eaf1ff',
          100: '#d6e4ff',
          200: '#adc8ff',
          300: '#84abff',
          400: '#5b8eff',
          500: '#3271ff',
          600: '#0b5fff',
          700: '#094bcc',
          800: '#073999',
          900: '#052866',
          950: '#031a44',
        },
        kiremit: {
          50: '#fdf3ee',
          100: '#fbe3d6',
          200: '#f6c3a8',
          300: '#ef9d76',
          400: '#e57647',
          500: '#d75a2b',
          600: '#c2410c',
          700: '#9a3412',
          800: '#7c2d12',
          900: '#652210',
          950: '#451308',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        display: ['var(--font-jakarta)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.5rem',
      },
      boxShadow: {
        soft: '0 4px 24px -8px rgba(15, 23, 42, 0.12)',
        card: '0 10px 36px -14px rgba(15, 23, 42, 0.18)',
      },
    },
  },
  plugins: [],
};
