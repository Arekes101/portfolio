# Portfolio

My personal site, live at **[portfolio-beta-neon-51.vercel.app](https://portfolio-beta-neon-51.vercel.app)**.

![Four scenes of the site: my name, a crowd around one seat, a brick game made of skills, and a year of LeetCode practice](docs/home.png)

A red dot drops out of my name and leads through the page. In each scene it is something else: one of 100 people who want the same seat, a question, 500 rupees that must not be paid twice, the ball in a game, a day of LeetCode practice, and at the end a full stop. The scenes are small models of my projects, and you can use them: book a seat, search the documents, move the market, play the game.

## Built with

React, Vite, GSAP and plain CSS.

## How it works

- **The scroll position is the clock.** Each scene has its own time, counted in screens, and plays a GSAP timeline against it. See [`conductor.js`](src/story/conductor.js).
- **The dot is one element.** Anything with a `data-dot="start end"` attribute is a stop. The dot takes its exact place, size, corners and colour, and flies between stops. See [`Dot.jsx`](src/story/Dot.jsx).
- **There is a still version.** With reduced motion switched on, or in a low window, the scenes are ordinary sections with the same content.
- **LeetCode numbers refresh themselves.** Browsers cannot ask LeetCode directly, so [`api/leetcode.js`](api/leetcode.js) does it on Vercel and keeps the answer for six hours. The copy in [`leetcode.json`](src/data/leetcode.json) is shown until then.
- **The search is real.** It ranks lines like the word search in [KnowledgeHub](https://github.com/Arekes101/knowledgehub-rag), and a test compares its answers with the original.

## Run locally

Needs Node.js 22.12 or later.

```bash
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the tests |
| `npm run leetcode` | Save the latest LeetCode numbers in the project |

With Docker:

```bash
docker build -t portfolio .
docker run -p 8080:80 portfolio
```

## Edit the content

Text, projects, skills and links are in [`src/content.js`](src/content.js). Each scene has its own folder in [`src/scenes`](src/scenes).

## License

The code is under the [MIT](LICENSE) license. The text about me is not.
