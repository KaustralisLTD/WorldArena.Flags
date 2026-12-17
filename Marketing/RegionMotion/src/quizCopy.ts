export type QuizProps = {
  lang: 'en' | 'ru' | 'uk' | 'es';
  kind: 'pair' | 'error' | 'form' | 'code';
};

type Question = {
  title: string;
  hint: string;
  choices: string[];
  correct: number;
  answer: string;
  explain: string;
  label: string;
};

type Copy = {pick: string; answer: string; cta: string} &
  Partial<Record<QuizProps['kind'], Question>>;

// Individual campaigns only ship the languages and questions they use.
export function quizCopy(
  words: Partial<Record<QuizProps['lang'], Copy>>,
  lang: QuizProps['lang'],
  kind: QuizProps['kind'],
) {
  const w = words[lang];
  const c = w?.[kind];
  if (!w || !c) throw new Error(`Missing quiz copy for ${lang}/${kind}`);
  return {w, c};
}
