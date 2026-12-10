import type { ExpressionId } from '../types/schema';

/**
 * Feelings used to drive body language. The narration line that plays at a
 * given frame picks the feeling, so the character always reacts to what the
 * narrator is saying.
 */
export type Emotion = 'neutral' | 'happy' | 'laugh' | 'shock' | 'panic' | 'angry' | 'sad';

const RULES: Array<[Emotion, string[]]> = [
  [
    'panic',
    ['ran', 'run ', 'runs', 'scared', 'terrified', 'trembl', 'froze', 'frozen', 'cornered', 'runs away', 'sprinting', 'chased', 'gasped', 'grabbed', 'rockets', 'sentenced', 'locked', 'climbed', 'fever'],
  ],
  [
    'shock',
    ['shocked', 'suddenly', 'crack', 'cracked', 'glitch', 'glitched', 'turned red', 'stopped', 'freeze', 'waited', 'silence', 'realised', 'realized', 'sneezed', 'announced', 'drifted'],
  ],
  ['angry', ['shout', 'shouted', 'yell', 'yelled', 'scream', 'angry', 'bully', 'snapped', 'demanded', 'growled', 'fist', 'searched']],
  ['sad', ['cried', 'cry', 'crying', 'tears', 'sad', 'never speak', 'sorry', 'grief', 'sighed', 'alone']],
  ['laugh', ['laughed', 'laugh', 'laughing', 'giggled', 'joked', 'mocked', 'sneered', 'cheered']],
  ['happy', ['smiled', 'smile', 'happy', 'won', 'safe', 'thanked', 'proud', 'hugged', 'cheered', 'celebrated', 'safe']],
];

/** Pick the feeling of one narration line from its words. */
export function emotionForText(text: string | undefined): Emotion {
  const t = (text || '').toLowerCase();
  if (!t) return 'neutral';
  for (const [emotion, keys] of RULES) {
    for (const k of keys) if (t.includes(k)) return emotion;
  }
  return 'neutral';
}

/** Fallback: a keyframe expression also carries a feeling. */
export function emotionForExpression(expression: ExpressionId | undefined): Emotion {
  switch (expression) {
    case 'shocked':
      return 'shock';
    case 'panic':
      return 'panic';
    case 'angry':
      return 'angry';
    case 'laugh':
      return 'laugh';
    case 'smile':
      return 'happy';
    case 'deadpan':
      return 'sad';
    default:
      return 'neutral';
  }
}
