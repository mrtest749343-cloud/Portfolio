// Schema for everything in /content. A wrong field fails `npm run build` with the file name.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Text: plain string (same in every language) or { en, fr }.
const text = z.union([z.string(), z.object({ en: z.string(), fr: z.string().optional() })]);
const profiles = z.array(z.enum(['creative', 'engineering'])).min(1);
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'use #RRGGBB');
const link = z.object({ label: z.string(), url: z.url() });
const colors = z.object({ background: hex, primary: hex, accent: hex, surface: hex });

const one = (name: string, schema: any) =>
  defineCollection({ loader: glob({ pattern: `${name}.{yaml,yml,json}`, base: './content' }), schema });

const profile = one('profile', ({ image }: any) => z.object({
  name: z.string(),
  photo: image().optional(),
  location: text,
  email: z.email(),
  phone: z.string().optional(),
  links: z.array(link).default([]),
  qualities: z.array(text).default([]),
  languages: z.array(z.object({ name: text, level: text, percent: z.number().min(0).max(100) })).default([]),
  interests: z.array(text).default([]),
  versions: z.object({
    creative: z.object({ title: text, tagline: text, about: text, scene: z.literal('glass'), shape: z.enum(['blob', 'knot']).default('blob'), mascot: z.boolean().default(false) }),
    engineering: z.object({ title: text, tagline: text, about: text, scene: z.literal('circuit'), mascot: z.boolean().default(false) }),
  }),
}));

const fonts = z.object({ heading: z.string(), body: z.string() });
const theme = one('theme', z.object({
  colors,
  fonts,
  engineering: z.object({ colors: colors.partial().default({}), fonts: fonts.partial().default({}) }).optional(),
}));

const ask = (keys: string[]) => z.object(Object.fromEntries(keys.map((k) => [k, text])));
const mascot = one('mascot', z.object({
  name: z.string(), open: text, hide: text, show: text, greeting: text,
  sections: z.record(z.string(), text),
  questions: ask(['services', 'projects', 'contact', 'other']),
  answers: ask(['services', 'projects', 'contact', 'other']),
}));

const ui = one('ui', z.record(z.string(), text));

const services = defineCollection({
  loader: glob({ pattern: '*.{yaml,yml,json}', base: './content/services' }),
  schema: z.object({ order: z.number().default(99), profiles, title: text, description: text, tools: z.array(z.string()).default([]) }),
});

const experience = defineCollection({
  loader: glob({ pattern: '*.{yaml,yml,json}', base: './content/experience' }),
  schema: z.object({
    profiles, role: text, organization: text, location: z.string().optional(),
    start: z.string(), end: z.string().optional(), description: text,
  }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: '*.{yaml,yml,json}', base: './content/testimonials' }),
  schema: z.object({ profiles, author: z.string(), role: text.optional(), quote: text }),
});

const projects = defineCollection({
  // one folder per project: content/projects/<slug>/project.yaml + its media; the folder name is the URL
  loader: glob({ pattern: '*/project.{yaml,yml,json}', base: './content/projects', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) => z.object({
    order: z.number().default(99),
    icon: z.enum(['web', 'desktop', 'motion', 'plc', 'drone', 'eye', 'sensor', 'chip', 'mark']).default('mark'),
    profiles,
    title: text,
    category: text,
    context: text.optional(),
    location: z.string().optional(),
    year: z.string().optional(),
    summary: text,
    body: text.optional(),
    url: z.url().optional(),
    tags: z.array(z.string()).default([]),
    cover: image().optional(),
    gallery: z.array(image()).default([]),
  }),
});

export const collections = { profile, theme, ui, mascot, services, experience, testimonials, projects };
