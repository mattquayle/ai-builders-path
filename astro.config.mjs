// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// https://astro.build/config
export default defineConfig({
	site: 'https://mattquayle.github.io',
	base: '/ai-builders-path',
	integrations: [
		starlight({
			title: "AI Builder's Path",
			description: 'A beginner-first AI development learning site.',
			customCss: ['/src/styles/guided-welcome.css'],
			components: {
				Header: './src/components/site/Header.astro',
				Footer: './src/components/site/Footer.astro',
			},
			sidebar: [
				{
					label: 'Begin here',
					items: [{ label: 'Start Here', link: '/start-here/' }],
				},
				{
					label: 'Build locally on your DGX Spark',
					items: [
						{ label: 'Check that your DGX Spark is ready', link: '/dgx-spark/check-that-your-spark-is-ready/' },
						{ label: 'Run your first local AI model', link: '/dgx-spark/run-your-first-local-ai-model/' },
						{ label: 'Build a local chatbot with conversation history', link: '/dgx-spark/build-a-local-chatbot-with-conversation-history/' },
						{ label: 'Save and resume a conversation', link: '/dgx-spark/save-and-resume-a-conversation/' },
						{ label: 'Stream a local chatbot reply', link: '/dgx-spark/stream-a-local-chatbot-reply/' },
					],
				},
				{
					label: 'Glossary',
					items: [
						{ label: 'Glossary overview', link: '/glossary/' },
						{ autogenerate: { directory: 'glossary' } },
					],
				},
			],
		}),
	],
});
