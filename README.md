# Portfolio

My portfolio website, live at [paulalcantara.site](https://www.paulalcantara.site).

Built with React and Vite. The pictures are made of code characters, drawn with WebGL and no animation libraries. Scrolling pulls the logo into a black hole, falls through it down a tunnel of light to an old television, then slides sideways to the projects. The drawing gets lighter on slow devices, and turns into a still picture on ones that can't run it.

Visitors can type a shape, a change to the page or a question on the line in the header. Shapes and common changes are handled in the browser. Everything else goes to an AI model through OpenRouter, which can only answer from the facts in `src/data` and pick from a fixed list of changes.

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
| `src/lib/code.js` | Draws the characters, the sky and the ships, and moves them |
| `src/lib/shaders.js` | The WebGL programs for the characters, the star and the light tunnel |
| `src/lib/gravity.js` | How light and falling stars bend around the black hole |
| `src/lib/station.js` | The turning space station |
| `src/lib/stamp.js` | Draws the characters without WebGL |
| `src/lib/maps.js` | The logo, shapes and ship, with their light and shade |
| `src/lib/places.js` | Works out where each character goes to form a picture |
| `src/lib/landing.js` | Where each section sits on the page |
| `src/lib/useScroll.js` | Keeps the menu, address and scroll position in step |
| `src/lib/tear.js` | Glitches the project screenshots |
| `src/lib/understand.js` | Reads typed changes in the browser |
| `src/lib/mail.js` | Sends the contact form |
| `api/ask.js` | Answers questions through OpenRouter |
| `resume/resume.html` | The résumé. Open it in Chrome and print to PDF, then save over `public/Paul-Alcantara-Resume.pdf` |

The fonts are Martian Mono and Host Grotesk, under the SIL Open Font License. The shapes come from [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft, under the MIT License. The armchairs, table, television and black slabs are my own 3D scenes, with leather and wood textures and the lion heads from [Poly Haven](https://polyhaven.com), under CC0. The icons come from [Simple Icons](https://simpleicons.org), under CC0, and [Devicon](https://devicon.dev), under the MIT License.
