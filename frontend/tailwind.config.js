/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        ag: {
          bg: 'var(--ag-bg)',
          sidebar: 'var(--ag-sidebar)',
          surface: 'var(--ag-surface)',
          'surface-hover': 'var(--ag-surface-hover)',
          'surface-active': 'var(--ag-surface-active)',
          border: 'var(--ag-border)',
          text: 'var(--ag-text)',
          'text-muted': 'var(--ag-text-muted)',
          'text-disabled': 'var(--ag-text-disabled)',
          primary: 'var(--ag-primary)',
          'primary-hover': 'var(--ag-primary-hover)',
          'primary-soft': 'var(--ag-primary-soft)',
          focus: 'var(--ag-focus)',
          success: 'var(--ag-success)',
          warning: 'var(--ag-warning)',
          danger: 'var(--ag-danger)',
          info: 'var(--ag-info)',
          'success-soft': 'var(--ag-success-soft)',
          'warning-soft': 'var(--ag-warning-soft)',
          'danger-soft': 'var(--ag-danger-soft)',
          'info-soft': 'var(--ag-info-soft)',
        },
      },
    },
  },
  plugins: [],
};
