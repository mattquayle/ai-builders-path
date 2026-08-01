// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// https://astro.build/config
export default defineConfig({
	integrations: [
		starlight({
			title: "AI Builder's Path",
			description: 'A beginner-first AI development learning site.',
		}),
	],
});
