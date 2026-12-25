import type { IconSet } from 'optimus-ext/icon-picker';

/** What a page can have before its title, with the words you find it by. */
const WORDS: Readonly<Record<string, string>> = {
  '📄': 'page paper', '📝': 'note write', '📋': 'list clipboard', '📌': 'pin important', '📎': 'attachment clip', '📚': 'books learn', '📖': 'book guide read', '🗂️': 'folder archive', '🗓️': 'calendar plan date', '📅': 'date day', '📈': 'growth chart up', '📊': 'numbers report chart', '✅': 'done check', '☑️': 'task tick', '⏰': 'alarm time early', '⏱️': 'timer how long',
  '🎯': 'goal target', '🚀': 'launch start', '💡': 'idea lamp', '🧭': 'direction plan compass', '🏁': 'finish', '🏆': 'win best', '⭐': 'star favourite', '🔥': 'fire oven hot', '⚠️': 'warning careful', '🚨': 'alarm outage emergency', '❓': 'question help', '💬': 'talk meeting comment', '📣': 'news announce', '👋': 'welcome hello', '🤝': 'agreement together', '👥': 'team people', '🧑‍🍳': 'baker cook', '🧑‍💻': 'computer developer', '🎓': 'course school', '🎉': 'party celebrate',
  '🥖': 'baguette bread', '🍞': 'loaf bread', '🥐': 'croissant', '🥨': 'pretzel', '🥯': 'bagel', '🧁': 'cupcake', '🍰': 'cake', '🍪': 'cookie', '🌾': 'grain flour', '🥜': 'nuts allergens', '🥛': 'milk', '🧈': 'butter', '🥚': 'egg', '🧂': 'salt', '🫙': 'jar starter', '🧪': 'test try', '☕': 'coffee break', '🍓': 'fruit summer', '🎄': 'christmas', '🌱': 'plant new vegan', '🌙': 'night', '☀️': 'day sun', '❄️': 'cold fridge winter', '🌧️': 'rain weather',
  '🏪': 'shop', '🏠': 'house home', '🏗️': 'build', '🚚': 'delivery van', '🚲': 'bike', '🛒': 'order buy', '💶': 'money price', '🧾': 'receipt bill', '🧹': 'clean', '🧼': 'soap wash', '🧯': 'fire safety', '🩹': 'first aid', '🔧': 'repair tool', '⚙️': 'settings machine', '🔌': 'power', '🔒': 'closed secret', '🔑': 'key access', '🌐': 'web site', '📱': 'phone app', '🖨️': 'printer', '🗑️': 'waste bin', '♻️': 'recycle', '❤️': 'love', '🎨': 'design colour',
};
const NAMES = Object.keys(WORDS);
export const EMOJIS: IconSet = {
  id: 'emoji',
  label: 'Emoji',
  loadNames: () => Promise.resolve(NAMES),
  suggestions: NAMES.slice(0, 16),
  search: (names, query) => names.filter((own) => query.toLowerCase().split(/\s+/).every((word) => WORDS[own].split(' ').some((known) => known.startsWith(word)))),
  tileSize: 22,
};
