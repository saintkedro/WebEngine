import js from '@eslint/js';
import tseslint from 'typescript-eslint';

// Lint configuration for the shared packages. apps/web has its own config based
// on eslint-config-next.
export default tseslint.config(
  {
    ignores: ['**/node_modules/**', '**/.next/**', '**/.turbo/**', '**/coverage/**', 'apps/web/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mjs}'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        crypto: 'readonly',
        URL: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSEnumDeclaration',
          message: 'Use a const array and a union type; enums are not erasable syntax.',
        },
      ],
    },
  },
);
