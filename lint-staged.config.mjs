const config = {
  "*.{ts,tsx}": ["eslint --fix --no-warn-ignored", "prettier --write"],
  "*.{json,md,css,mjs}": "prettier --write",
};

export default config;
