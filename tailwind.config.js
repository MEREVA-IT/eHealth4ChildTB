export default {
  content: [
    "./index.html",
    "./about.html",
    "./terms.html",
    "./src/**/*.{js,ts}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: "#1868FE",
          red: "#EE133C",
          sky: "#02ADEF",
          yellow: "#FFD02F",
        },
      },
    },
  },
  // No DaisyUI: the site uses its own component classes (src/style.css),
  // and DaisyUI's .label / .hero / .steps / .stack would clash with them.
  plugins: [],
};
