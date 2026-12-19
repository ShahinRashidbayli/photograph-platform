'use client';

// PROTOTYPE — throwaway. Lives on the prototype/landing-premium-redesign branch only.
//
// Question: what does the "FOTOLIO — PREMIUM WEBSITE REDESIGN" prompt turn the
// landing page into? Three views of `/`, switchable via `?variant=`:
//   current  — today's page, untouched, for comparison
//   swiss    — the prompt read literally: Swiss editorial grid, numbered chapters,
//              alternating compositions, comparison-table pricing
//   chapters — the same brief, structured differently: the five workflow steps
//              as a sticky horizontal index driving the whole product story,
//              plan columns for pricing. Two hero layouts to compare:
//              `chapters` (centred) and `chapters-split`; `chapters-dots` is
//              the split one with the dot grid over the whole page, and
//              `chapters-gray` the same on a warm grey ground.

import { Suspense } from 'react';
import LandingPage from '../../LandingPage';
import { PrototypeSwitcher } from '@/components/PrototypeSwitcher';
import { VariantChapters } from './VariantChapters';
import { VariantSwiss } from './VariantSwiss';
import './premium.css';

const VARIANTS = [
  { key: 'current', name: 'Today' },
  { key: 'swiss', name: 'Swiss editorial' },
  { key: 'chapters', name: 'Chapters · centred hero' },
  { key: 'chapters-split', name: 'Chapters · split hero' },
  { key: 'chapters-dots', name: 'Chapters · split hero · dotted page' },
  { key: 'chapters-gray', name: 'Chapters · dotted page · grey ground' },
];

export function LandingPrototype({ variant }: { variant?: string }) {
  const v = VARIANTS.some((x) => x.key === variant) ? variant : 'current';
  return (
    <>
      {v === 'current' && <LandingPage />}
      {v === 'swiss' && <VariantSwiss />}
      {v === 'chapters' && <VariantChapters hero="centered" />}
      {v === 'chapters-split' && <VariantChapters hero="split" />}
      {v === 'chapters-dots' && <VariantChapters hero="split" dots="page" />}
      {v === 'chapters-gray' && <VariantChapters hero="split" dots="page" ground="gray" />}
      <Suspense>
        <PrototypeSwitcher variants={VARIANTS} />
      </Suspense>
    </>
  );
}
