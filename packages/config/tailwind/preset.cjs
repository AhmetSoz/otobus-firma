/**
 * Ortak Tailwind preset — apps/web ve apps/admin tarafından kullanılır.
 * Renk paleti placeholder; firmanın logosu gelince marka renkleri netleşecek.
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
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.5rem',
      },
    },
  },
  plugins: [],
};
