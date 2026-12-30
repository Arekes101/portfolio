# Portfolio

My personal site, live at **[portfolio-beta-neon-51.vercel.app](https://portfolio-beta-neon-51.vercel.app)**.

![Six scenes of the site: my name cut out of thick board, a payment on a marble run, a brick game made of skills, a lens over a newspaper, a study plan folded into a paper plane, and a year of LeetCode practice as a round city](docs/home.png)

A red dot drops out of my name and leads through the page. In each scene it is something else: one of 100 people who want the same seat, a question, 500 rupees that must not be paid twice, a marble on its way through a bank, the ball in a game, a lens, a topic that is done, a day of LeetCode practice, and at the end a full stop.

The scenes are small models of my projects, and you can use them. Book a seat, search the documents, send 100 payments down the marble run, move the market, play the game, tell the newspaper what you like, download a study plan, turn a year of practice around, or throw the full stop at the last words.

## Built with

React, Vite, GSAP, three.js and plain CSS.

## How it works

- **The scroll position is the clock.** Each scene has its own time, counted in screens, and plays a GSAP timeline against it. See [`conductor.js`](src/story/conductor.js).
- **The dot is one element.** Anything with a `data-dot="start end"` attribute is a stop. The dot takes its exact place, size, corners and colour, and flies between stops. See [`Dot.jsx`](src/story/Dot.jsx).
- **Every transition is a thing from the story.** The page falls over and is the stage of a theatre, a ticket unfolds into the next page, a paper plane pulls the next scene behind it. Scenes can lie on top of each other for this. See [`Scene.jsx`](src/story/Scene.jsx).
- **The letters are solid.** My name and the last words are cut out of thick board, with sides, light and shadows. That is a small renderer on a 2D canvas. See [`src/solid`](src/solid).
- **The marble run and the city are 3D models.** They are built from code, without any model files, and three.js is only fetched when you come near them. Without WebGL these scenes show a flat picture. See [`src/world`](src/world).
- **There is a still version.** With reduced motion switched on, or in a very small window, the scenes are ordinary sections with the same content.
- **LeetCode numbers refresh themselves.** Browsers cannot ask LeetCode directly, so [`api/leetcode.js`](api/leetcode.js) does it on Vercel and keeps the answer for six hours. The copy in [`leetcode.json`](src/data/leetcode.json) is shown until then.
- **The search and the newspaper are real.** They rank lines like the word search in [KnowledgeHub](https://github.com/Arekes101/knowledgehub-rag) and stories like [NewsLens](https://github.com/Arekes101/newslens). Tests compare their answers with the originals.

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
| `npm run letters` | Save the outlines of the solid letters, after a change of the typeface or the name |

With Docker:

```bash
docker build -t portfolio .
docker run -p 8080:80 portfolio
```

## Edit the content

Text, projects, skills and links are in [`src/content.js`](src/content.js). Each scene has its own folder in [`src/scenes`](src/scenes).

## License

The code is under the [MIT](LICENSE) license. The text about me is not.
