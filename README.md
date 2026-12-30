# Portfolio

My portfolio website, live at [paulalcantara.site](https://www.paulalcantara.site).

Built with React and Vite. The artwork is drawn live with one WebGL shader and no animation libraries. Devices that can't run it smoothly get still images instead.

```
npm install
npm run dev
```

| Path | What it holds |
| --- | --- |
| `src/data` | Projects, skills and the look of each artwork |
| `src/lib/ink.js` | The shader and how it follows the cursor and the scroll |
| `src/lib/mail.js` | Sends the contact form |
| `public/art` | The artwork the shader reads, and the still versions |
| `resume/resume.html` | The résumé. Open it in Chrome and print to PDF, then save over `public/Paul-Alcantara-Resume.pdf` |

The font is Host Grotesk, under the SIL Open Font License. The car and payphone models are from [Poly Haven](https://polyhaven.com), under CC0.
