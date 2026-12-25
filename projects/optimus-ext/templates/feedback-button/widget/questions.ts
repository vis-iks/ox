import type { Answer, Answers, Kind, KindId, Question } from './model';

/** What each kind asks. Change a question here, and the form, the check and the page of the team change with it. */
export const KINDS: Readonly<Record<KindId, Kind>> = {
  problem: {
    id: 'problem', name: 'A problem', text: 'Something does not work', icon: 'pi pi-exclamation-circle', title: 'What goes wrong?', names: 'happened',
    questions: [
      { id: 'happened', type: 'text', label: 'What happened?', placeholder: 'I pressed Export and nothing came', needed: true },
      { id: 'expected', type: 'line', label: 'What did you expect?', placeholder: 'A file with the bookings of today' },
      { id: 'part', type: 'part', label: 'Where is it?' },
      { id: 'pictures', type: 'pictures', label: 'Show it' },
      { id: 'bad', type: 'choice', label: 'How bad is it?', needed: true, choices: [{ id: 'stuck', name: 'I am stuck' }, { id: 'around', name: 'There is a way around' }, { id: 'small', name: 'A small thing' }] },
      { id: 'phone', type: 'line', label: 'Where can we call you?', placeholder: 'Phone number', when: { id: 'bad', is: ['stuck'] } },
      { id: 'often', type: 'choice', label: 'How often?', choices: [{ id: 'always', name: 'Every time' }, { id: 'times', name: 'Now and then' }, { id: 'once', name: 'Once' }] },
      { id: 'steps', type: 'steps', label: 'What do you do to see it?', when: { id: 'often', is: ['always', 'times'] } },
    ],
  },
  idea: {
    id: 'idea', name: 'An idea', text: 'Something new, or better', icon: 'pi pi-lightbulb', title: 'What would help you?', names: 'want', offers: 'ideas',
    questions: [
      { id: 'want', type: 'text', label: 'What would you like to do?', placeholder: 'See the weather next to the bookings', needed: true },
      { id: 'why', type: 'text', label: 'What do you do now?', placeholder: 'I keep the weather open on my phone' },
      { id: 'much', type: 'choice', label: 'How much would it help?', choices: [{ id: 'day', name: 'Every day' }, { id: 'week', name: 'Now and then' }, { id: 'nice', name: 'It would be nice' }] },
      { id: 'pictures', type: 'pictures', label: 'Show it' },
      { id: 'talk', type: 'yes', label: 'You may ask me more about this', text: 'A call of ten minutes at most' },
    ],
  },
  question: {
    id: 'question', name: 'A question', text: 'How something works', icon: 'pi pi-question-circle', title: 'What would you like to know?', names: 'ask', offers: 'help',
    questions: [
      { id: 'ask', type: 'text', label: 'Your question', placeholder: 'How do I move a booking to another boat?', needed: true },
      { id: 'part', type: 'part', label: 'Is it about something on this page?' },
      { id: 'pictures', type: 'pictures', label: 'Show it' },
    ],
  },
  praise: {
    id: 'praise', name: 'A compliment', text: 'Something you like', icon: 'pi pi-heart', title: 'What do you like?', names: 'like',
    questions: [
      { id: 'like', type: 'text', label: 'Tell us', placeholder: 'The new calendar saves me an hour a week', needed: true },
      { id: 'quote', type: 'yes', label: 'You may use my words', text: 'With my first name, on your website' },
    ],
  },
};

const empty = (answer: Answer | undefined): boolean => answer === undefined || answer === false || (typeof answer === 'string' ? !answer.trim() : Array.isArray(answer) && !answer.some((own: string) => own.trim()));
/** The questions that count now: some are asked only after a certain answer. */
export const asked = (kind: Kind, answers: Answers): readonly Question[] => kind.questions.filter(({ when }) => !when || when.is.includes(String(answers[when.id] ?? '')));
/** The questions that have to be answered and are not yet. */
export const missing = (kind: Kind, answers: Answers): readonly Question[] => asked(kind, answers).filter(({ id, needed }) => needed && empty(answers[id]));
/** An answer in words, or nothing. */
export function inWords(question: Question, answers: Answers): string {
  const answer = answers[question.id];
  if (empty(answer)) return '';
  if (question.type === 'choice') return question.choices.find(({ id }) => id === answer)?.name ?? '';
  if (question.type === 'yes') return 'Yes';
  return typeof answer === 'string' ? answer.trim() : (answer as readonly string[]).filter((own) => own.trim()).map((own, at) => `${at + 1}. ${own.trim()}`).join('\n');
}
/** The first sentence of the first answer, short enough for a list. */
export function titleOf(kind: Kind, answers: Answers): string {
  const text = String(answers[kind.names] ?? '').trim().split(/\n|(?<=[.!?])\s/)[0];
  return text.length > 80 ? `${text.slice(0, text.lastIndexOf(' ', 78))}…` : text.replace(/\.$/, '');
}
/** Leaves out what was typed for a question that is not asked any more. */
export const kept = (kind: Kind, answers: Answers): Answers => Object.fromEntries(asked(kind, answers).filter(({ id }) => !empty(answers[id])).map(({ id }) => [id, answers[id]]));
