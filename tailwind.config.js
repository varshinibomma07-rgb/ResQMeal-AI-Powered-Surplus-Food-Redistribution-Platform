/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#0a0f1d',       // Deep space dark
          card: 'rgba(17, 24, 39, 0.7)', // Translucent card background
          border: 'rgba(255, 255, 255, 0.08)',
          emerald: '#059669',  // ResQ food green
          indigo: '#4f46e5',   // Navigation and action indigo
          violet: '#7c3aed',   // Secondary visual violet
          amber: '#d97706',    // Urgent food expiration amber
          rose: '#e11d48'      // Warning/Alert red
        }
      },
      backdropBlur: {
        xs: '2px',
        md: '12px'
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif']
      }
    },
  },
  plugins: [],
}
