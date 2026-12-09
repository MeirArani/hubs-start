import { defineConfig } from 'oxlint';

export default defineConfig({
  plugins: ['import'],
  rules: {
    'import/namespace': 'allow',
  },
});
