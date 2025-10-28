// --- THIS IS THE FIX ---
// The error you are seeing is because this file uses CommonJS syntax (`module.exports`),
// but your project is an ES Module project.
//
// TO FIX THE ERROR: You MUST rename this file from `postcss.config.js` to `postcss.config.cjs`
//
// After renaming the file, please restart your Vite server (`npm run dev`).
module.exports = {
  plugins: {
    '@tailwindcss/postcss': {},
    autoprefixer: {},
  },
};

