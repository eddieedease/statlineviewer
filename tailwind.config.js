/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}"
  ],
  theme: {
    extend: {
      fontFamily: {
        // Gracious humanist sans-serif (Myriad Pro / Segoe UI lineage)
        display: ['"Source Sans 3"', '"Segoe UI"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Source Sans 3"', '"Segoe UI"', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['"Source Sans 3"', '"Segoe UI"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: {
          50: '#FCFBF8',
          100: '#F6F4EE',
          200: '#ECE8DD',
          300: '#DDD7C7',
        },
        ink: {
          900: '#161C26',
          700: '#2E3746',
          500: '#596375',
          400: '#7D8798',
        },
        cobalt: {
          50: '#EEF5FC',
          100: '#D8E8F8',
          500: '#0062C4',
          600: '#0052A5',
          700: '#003E7E',
        },
        ochre: {
          50: '#FDF3EC',
          100: '#F9E1D0',
          500: '#E0682B',
          600: '#C85319',
          700: '#9E3E10',
        },
        polder: {
          50: '#ECF7F5',
          100: '#D0ECE7',
          600: '#0D7A6F',
          700: '#095E55',
        }
      },
      boxShadow: {
        'sheet': '0 1px 2px rgba(20, 25, 35, 0.04), 0 8px 24px -12px rgba(20, 25, 35, 0.07)',
        'sheet-hover': '0 2px 6px rgba(20, 25, 35, 0.06), 0 14px 32px -12px rgba(20, 25, 35, 0.13)',
      }
    },
  },
  plugins: [],
};
