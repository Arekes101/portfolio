# Portfolio

My personal site, live at **[portfolio-beta-neon-51.vercel.app](https://portfolio-beta-neon-51.vercel.app)**.

![Portfolio home page](docs/home.png)

It opens with a scroll-driven colour wipe, then shows selected projects, background and contact links.

## Built with

React, Vite, Tailwind CSS, GSAP ScrollTrigger for the intro, and React Three Fiber for the portrait that turns toward the pointer.

- The 3D portrait loads separately, and only on devices with a mouse and WebGL. Others get a plain image.
- The intro is skipped when the system asks for reduced motion.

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

With Docker:

```bash
docker build -t portfolio .
docker run -p 8080:80 portfolio
```

## Edit the content

All text, projects and links are in [`src/content.js`](src/content.js).

## License

The code is under the [MIT](LICENSE) license. The portrait and the text about me are not.
