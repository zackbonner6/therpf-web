export interface Level {
  title: string;
  shortTitle: string;
  description: string;
  preview: string;
  initialMessage: string;
}

/** Honesty level copy, keyed by whole level 1-5. */
export const LEVELS: Record<number, Level> = {
  1: {
    title: 'The Gentle Mirror',
    shortTitle: 'Gentle Mirror',
    description: 'A warm, validating, and supportive space for when you need comfort and understanding.',
    preview: "It's good to see you. Feel free to share whatever is on your mind.",
    initialMessage: "It's good to see you. Feel free to share whatever is on your mind.",
  },
  2: {
    title: 'The Gentle Guide',
    shortTitle: 'Gentle Guide',
    description: 'Supportive questions to help you explore your thoughts and feelings at your own pace.',
    preview: "That's an interesting way to put it. Why do you think that is?",
    initialMessage: "Welcome. I'm here to listen and help you explore your thoughts.",
  },
  3: {
    title: 'The Clear Reflection',
    shortTitle: 'Clear Reflection',
    description: 'A balanced, grounded, and neutral perspective to help you see situations clearly.',
    preview: "Let's break that down. What's the core assumption you're making?",
    initialMessage: 'Session started. Please state the topic you wish to discuss.',
  },
  4: {
    title: 'The Sharp Inquirer',
    shortTitle: 'Sharp Inquirer',
    description: 'Direct, pointed questions designed to challenge your core beliefs and uncover blind spots.',
    preview: "You seem to be avoiding the core issue. What is it you're not saying?",
    initialMessage: "Ready. Let's begin by identifying the primary challenge.",
  },
  5: {
    title: 'The Surgical Lens',
    shortTitle: 'Surgical Lens',
    description:
      'Warning: This mode is intensely personal and confrontational. It offers a sterile, surgical analysis of your deepest patterns and blind spots, bypassing comfort for the sake of profound clarity.',
    preview: 'That is a cognitive distortion. Your feeling is not proof of fact.',
    initialMessage: 'System ready. Input your primary cognitive challenge.',
  },
};

export const LEVEL_IDS = [1, 2, 3, 4, 5];

/** Slider allows half steps (backend accepts 1.0-5.0 in 0.5 steps); copy/theme tables are keyed by whole levels. */
export const roundLevel = (level: number): number => Math.min(5, Math.max(1, Math.round(level)));
