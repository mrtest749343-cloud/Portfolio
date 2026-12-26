// Loads /content once per page.
import { getCollection, getEntry } from 'astro:content';

// Empty folders are normal (e.g. no testimonials yet): skip them to avoid Astro's "empty collection" warning.
const has = { testimonials: Object.keys(import.meta.glob('/content/testimonials/*.{yaml,yml,json}')).length > 0 };

export async function loadSite() {
  const [profile, theme, ui, mascot, services, experience, testimonials, projects] = await Promise.all([
    getEntry('profile', 'profile'),
    getEntry('theme', 'theme'),
    getEntry('ui', 'ui'),
    getEntry('mascot', 'mascot'),
    getCollection('services'),
    getCollection('experience'),
    has.testimonials ? getCollection('testimonials') : [],
    getCollection('projects'),
  ]);
  if (!profile || !theme || !ui) throw new Error('content/profile.yaml, theme.yaml and ui.yaml are required');
  return { profile: profile.data, theme: theme.data, ui: ui.data, mascot: mascot?.data, services, experience, testimonials, projects };
}
