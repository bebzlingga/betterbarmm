import { ArrowFatUpIcon, EyeIcon, PaperPlaneTiltIcon, PencilSimpleLineIcon } from '@phosphor-icons/react/ssr'

/** The road a grievance travels, as the board, the form and How it works tell it. */
export const STEPS = [
	{ icon: PencilSimpleLineIcon, title: 'You write it down', note: 'What is wrong, where, and since when. Name the office if you know it. No account needed.' },
	{ icon: EyeIcon, title: 'An editor reads it', note: 'Usually within a few days. Names of private people and phone numbers come out before it goes up.' },
	{ icon: ArrowFatUpIcon, title: 'Others say “me too”', note: 'People with the same problem find it and stand behind it, and can add their town, so it shows how many it affects and how widely.' },
	{ icon: PaperPlaneTiltIcon, title: 'We sum it up and send it', note: 'Editors put together what people said and forward it to the office responsible. Acting on it is up to that office; if it replies, the reply goes on the page.' },
]
