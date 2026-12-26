import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          ignoreRestSiblings: false,
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^(_|ignore)',
        },
      ],
    },
  },
  {
    rules: {
      // React Compiler advice from react-hooks v7. The site doesn't use the compiler; these spots
      // read localStorage / browser support after mount on purpose, so keep them as warnings.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  {
    // These <a> tags go to API routes (preview exit, Google sign-in) or leave the Payload admin for
    // the public site, which need a full page load, so next/link would be wrong here.
    files: [
      'src/app/(frontend)/layout.tsx',
      'src/components/admin/DemoBanner.tsx',
      'src/components/admin/LoginExtras.tsx',
    ],
    rules: { '@next/next/no-html-link-for-pages': 'off' },
  },
  globalIgnores([
    '.next/**',
    'node_modules/**',
    'next-env.d.ts',
    'src/payload-types.ts',
    'src/payload-generated-schema.ts',
    'src/app/(payload)/admin/importMap.js',
  ]),
])
