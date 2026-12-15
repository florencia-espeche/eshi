/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        dior: {
          black: '#1a1a1a',
          white: '#ffffff',
          cream: '#f8f5f0',
          gray: {
            50: '#fafafa',
            100: '#f5f5f5',
            200: '#e8e8e8',
            300: '#d4d4d4',
            400: '#a8a8a8',
            500: '#737373',
            600: '#525252',
            700: '#404040',
            800: '#262626',
            900: '#171717',
          },
          gold: '#b8975a',
          beige: '#e8ddd0',
        },
      },
      fontFamily: {
        // Dior uses its own proprietary typeface based on Didot/Bodoni
        // We use Cormorant Garamond as the closest free alternative for display
        // and Didact Gothic / Letter Gothic for UI elements
        display: ['var(--font-cormorant)', 'Georgia', 'serif'],
        body: ['var(--font-jost)', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['Letter Gothic Std', 'Courier New', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '1rem', letterSpacing: '0.15em' }],
        xs: ['0.75rem', { lineHeight: '1.25rem', letterSpacing: '0.1em' }],
        sm: ['0.8125rem', { lineHeight: '1.5rem', letterSpacing: '0.08em' }],
        base: ['0.9375rem', { lineHeight: '1.6rem', letterSpacing: '0.04em' }],
        lg: ['1.0625rem', { lineHeight: '1.6rem', letterSpacing: '0.02em' }],
        xl: ['1.25rem', { lineHeight: '1.6rem', letterSpacing: '0.02em' }],
        // Las alturas de linea de 2xl a 7xl son PROPORCIONES (sin unidad). Con 'rem' quedaban mas
        // bajas que la propia letra y los titulos de dos lineas se pisaban o se cortaban.
        '2xl': ['1.5rem', { lineHeight: '1.4', letterSpacing: '0.01em' }],
        '3xl': ['2rem', { lineHeight: '1.3', letterSpacing: '0.01em' }],
        '4xl': ['2.5rem', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
        '5xl': ['3.25rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        '6xl': ['4.5rem', { lineHeight: '1', letterSpacing: '-0.02em' }],
        '7xl': ['6rem', { lineHeight: '0.95', letterSpacing: '-0.03em' }],
      },
      letterSpacing: {
        widest: '0.25em',
        wider: '0.15em',
        wide: '0.08em',
        dior: '0.3em',
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '30': '7.5rem',
        '34': '8.5rem',
        '38': '9.5rem',
        '42': '10.5rem',
        '100': '25rem',
        '120': '30rem',
        '140': '35rem',
        '160': '40rem',
        '180': '45rem',
        '200': '50rem',
      },
      screens: {
        xs: '375px',
        '3xl': '1920px',
      },
      transitionDuration: {
        400: '400ms',
        600: '600ms',
        800: '800ms',
      },
      transitionTimingFunction: {
        luxury: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
        silk: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'slide-up': 'slideUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-down': 'slideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'marquee': 'marquee 30s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      aspectRatio: {
        'product': '3 / 4',
        'hero': '16 / 9',
        'editorial': '2 / 3',
      },
      maxWidth: {
        '8xl': '88rem',
        '9xl': '96rem',
      },
    },
  },
  plugins: [],
}
