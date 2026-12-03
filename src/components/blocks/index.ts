'use client';

import type { BlockType, BlockData } from '@/types';
import { HeroBlockRender } from './hero-block';
import { FeaturesBlockRender } from './features-block';
import { StatsBlockRender } from './stats-block';
import { CTABlockRender } from './cta-block';
import { GalleryBlockRender } from './gallery-block';
import { TestimonialsBlockRender } from './testimonials-block';
import { FAQBlockRender } from './faq-block';
import { MarkdownBlockRender } from './markdown-block';
import { HTMLBlockRender } from './html-block';
import { SpacerBlockRender } from './spacer-block';
import { DividerBlockRender } from './divider-block';
import { PricingBlockRender } from './pricing-block';
import { TimelineBlockRender } from './timeline-block';
import { TeamBlockRender } from './team-block';
import { ContactFormBlockRender } from './contact-form-block';
import { MapEmbedBlockRender } from './map-embed-block';
import { CounterBlockRender } from './counter-block';
import { CTAVideoBlockRender } from './cta-video-block';
import { NewsletterBlockRender } from './newsletter-block';
import { TabsBlockRender } from './tabs-block';
import { AccordionBlockRender } from './accordion-block';
import { ProgressBlockRender } from './progress-block';
import { AlertBlockRender } from './alert-block';
import { AudioBlockRender } from './audio-block';
import { TocBlockRender } from './toc-block';
import { CodePreviewBlockRender } from './code-preview-block';
import { EmbedBlockRender } from './embed-block';
import { RatingBlockRender } from './rating-block';
import { StepsBlockRender } from './steps-block';
import React from 'react';

type AnyComponent = React.ComponentType<{ content: Record<string, unknown> }>;

export const blockRenderers: Record<BlockType, AnyComponent> = {
  hero: HeroBlockRender,
  features: FeaturesBlockRender,
  stats: StatsBlockRender,
  cta: CTABlockRender,
  gallery: GalleryBlockRender,
  testimonials: TestimonialsBlockRender,
  faq: FAQBlockRender,
  markdown: MarkdownBlockRender,
  html: HTMLBlockRender,
  spacer: SpacerBlockRender,
  divider: DividerBlockRender,
  pricing: PricingBlockRender,
  timeline: TimelineBlockRender,
  team: TeamBlockRender,
  contact_form: ContactFormBlockRender,
  map_embed: MapEmbedBlockRender,
  counter: CounterBlockRender,
  cta_video: CTAVideoBlockRender,
  newsletter: NewsletterBlockRender,
  tabs: TabsBlockRender,
  accordion: AccordionBlockRender,
  progress: ProgressBlockRender,
  alert: AlertBlockRender,
  audio: AudioBlockRender,
  toc: TocBlockRender,
  code_preview: CodePreviewBlockRender,
  embed: EmbedBlockRender,
  rating: RatingBlockRender,
  steps: StepsBlockRender,
};

export function renderBlock(block: BlockData) {
  const Renderer = blockRenderers[block.type as BlockType];
  if (!Renderer) return null;
  try {
    const content = JSON.parse(block.content);
    return React.createElement(Renderer, { content, key: block.id });
  } catch {
    return null;
  }
}
