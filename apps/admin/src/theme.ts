import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';

const config = defineConfig({
  globalCss: {
    'html, body': {
      bg: '#F7F7F5',
      color: 'navy.700',
    },
  },
  theme: {
    tokens: {
      fonts: {
        heading: { value: 'var(--font-sans), -apple-system, sans-serif' },
        body: { value: 'var(--font-sans), -apple-system, sans-serif' },
      },
      colors: {
        brand: {
          50: { value: '#F4F4F5' },
          100: { value: '#E7E7EA' },
          200: { value: '#6B6B73' },
          300: { value: '#6B6B73' },
          400: { value: '#6B6B73' },
          500: { value: '#111113' },
          600: { value: '#333338' },
          700: { value: '#29292D' },
          800: { value: '#202024' },
          900: { value: '#111113' },
        },
        navy: {
          50: { value: '#F4F4F6' },
          100: { value: '#EEEef1' },
          200: { value: '#DCDCE1' },
          300: { value: '#A0A0A7' },
          400: { value: '#777780' },
          500: { value: '#55555D' },
          600: { value: '#333338' },
          700: { value: '#111113' },
          800: { value: '#111113' },
          900: { value: '#111113' },
        },
        textSecondary: { value: '#55555D' },
      },
      radii: {
        card: { value: '12px' },
        field: { value: '10px' },
        button: { value: '10px' },
      },
      shadows: {
        card: { value: '0 1px 5px rgba(17, 17, 19, 0.04), 0 0 0 1px #EAEAEF' },
        cardSm: { value: '0 0 0 1px #EAEAEF' },
        raised: { value: '0 8px 24px rgba(17, 17, 19, 0.08)' },
      },
      gradients: {
        feature: { value: 'linear-gradient(81.62deg, #333338 2.25%, #111113 79.87%)' },
        brand: { value: 'linear-gradient(135deg, #6B6B73 0%, #111113 100%)' },
      },
    },
    semanticTokens: {
      colors: {
        brand: {
          solid: { value: '{colors.brand.400}' },
          contrast: { value: 'white' },
          fg: { value: '{colors.brand.500}' },
          muted: { value: '{colors.brand.100}' },
          subtle: { value: '{colors.brand.50}' },
          emphasized: { value: '{colors.brand.300}' },
          focusRing: { value: '{colors.brand.400}' },
        },
      },
    },
  },
});

export const system = createSystem(defaultConfig, config);
