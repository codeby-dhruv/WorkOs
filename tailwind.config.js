/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        chat: {
          teal: '#075e54',
          mint: '#25d366',
          soft: '#dcf8c6',
          ink: '#0b141a'
        }
      },
      boxShadow: {
        soft: '0 18px 60px rgba(8, 35, 31, 0.12)'
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
