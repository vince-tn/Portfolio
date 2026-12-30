# Portfolio

My portfolio website, live at [paulalcantara.site](https://www.paulalcantara.site).

Built with React and Vite. The page is one screen at a time, and the pictures form out of sand, drawn with WebGL and no animation libraries. Devices that can't run it smoothly get a still version.

Visitors can type a shape, a change to the page or a question. Shapes and common changes are handled in the browser. Everything else goes to an AI model through OpenRouter, which can only answer from the facts in `src/data` and pick from a fixed list of changes.

```
npm install
npm run dev
```

To turn on the AI, put an [OpenRouter](https://openrouter.ai) key in `.env.local`. Without it, the rest of the page still works.

```
OPENROUTER_API_KEY=your key
```

| Path | What it holds |
| --- | --- |
| `src/data` | Projects, skills, colours, shapes and the changes a visitor can make |
| `src/lib/sand.js` | The sand and how it moves |
| `src/lib/grains.js` | Turns a picture, a word or a shape into places for each grain |
| `src/lib/useDeck.js` | Moves between screens by wheel, swipe or keys |
| `src/lib/understand.js` | Reads typed changes in the browser |
| `src/lib/mail.js` | Sends the contact form |
| `api/ask.js` | Answers questions through OpenRouter |
| `resume/resume.html` | The résumé. Open it in Chrome and print to PDF, then save over `public/Paul-Alcantara-Resume.pdf` |

The font is Host Grotesk, under the SIL Open Font License. The shapes come from [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft, under the MIT License. The icons come from [Simple Icons](https://simpleicons.org), under CC0, and [Devicon](https://devicon.dev), under the MIT License.
