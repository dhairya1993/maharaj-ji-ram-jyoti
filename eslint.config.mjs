import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      // eslint-plugin-react-hooks@7 (bundled with eslint-config-next@16) flags mount-time
      // localStorage hydration and effect resets in existing Phase 4-9 components; keep as
      // warnings so Phase 1-10 hydration behavior stays intact without disabling visibility.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
];

export default eslintConfig;
