import { columns, h2, h3, live, ol, p, panel, table, todo, todos, ul } from './html';
import type { Form } from './model';

const form = (id: string, group: string, icon: string, name: string, text: string, title: string, html: string): Form => ({ id, group, icon, name, text, title, html, by: null });

export const FORMS: readonly Form[] = [
  form('recipe', 'Bakery', '🍞', 'Recipe', 'What goes in, how, and what can go wrong', '', p('What it is, when we bake it and how many.') + h2('What goes in') + table(['What', 'How much'], ['', ''], ['', ''], ['', '']) + h2('How') + ol('', '', '') + h2('When it goes wrong') + p('') + h2('Allergens') + p('')),
  form('machine', 'Bakery', '⚡', 'A machine that fails', 'What happens, when, and what we do until it is fixed', '', p('What it does, and since when.') + h2('What we know') + table(['When', 'What was on', 'What we saw'], ['', '', '']) + h2('What we do until then') + p('') + h2('To do') + todos(todo(''))),
  form('how-to', 'Work', '🧭', 'How to', 'Steps for something you do often', '', p('When you need this, and how long it takes.') + ol('', '', '') + panel('info', 'What to do when it does not go as planned.')),
  form('meeting', 'Work', '🗒️', 'Meeting', 'Who was there, what we decided, who does what', 'Meeting of {date}', h2('There') + p('') + h2('To talk about') + ul('', '') + h2('Decided') + panel('choice', '') + h2('To do') + todos(todo(''), todo(''))),
  form('plan', 'Work', '🗺️', 'Plan', 'What, when, what it costs and what can go wrong', '', p('What we want, in two sentences.') + h2('When') + table(['What', 'Who', 'Before', 'How it is'], ['', '', '', ''], ['', '', '', '']) + h2('What it costs') + p('') + h2('What can go wrong') + ul('')),
  form('decision', 'Work', '⚖️', 'Decision', 'What we chose between, and why', '', panel('choice', 'What we decided, in one sentence.') + h2('We could') + columns(h3('One way') + ul('For', 'Against'), h3('Another') + ul('For', 'Against')) + h2('Why') + p('')),
  form('incident', 'Work', '🧯', 'What went wrong', 'What happened, why, and what changes', '', p('What happened, for how long, and who noticed.') + table(['Time', 'What happened'], ['', ''], ['', '']) + h2('Why') + p('') + h2('What we change') + todos(todo(''))),
  form('overview', 'Pages about pages', '🗂️', 'Overview', 'An introduction with all the pages under it', '', p('What you find here.') + live('under') + h2('Changed lately') + live('latest')),
];
