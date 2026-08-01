import { defineCollection } from 'astro:content';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { z } from 'astro/zod';

export const collections = {
	docs: defineCollection({
		loader: docsLoader(),
		schema: docsSchema({
			extend: z.object({
				kind: z.enum(['lesson', 'glossary']).optional(),
				duration: z.string().optional(),
				goals: z.array(z.string()).optional(),
				prerequisites: z.array(z.string()).optional(),
				term: z.string().optional(),
				definition: z.string().optional(),
				aliases: z.array(z.string()).optional(),
				relatedTerms: z.array(z.string()).optional(),
			}),
		}),
	}),
};
