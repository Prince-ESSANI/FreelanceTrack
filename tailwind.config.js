/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#1a2744',
          light: '#2d3f6b',
          dark: '#111c33',
        },
        success: '#0F6E56',
        danger: '#993C1D',
        warning: '#D97706',
      },
    },
  },
  plugins: [],
}
