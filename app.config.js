// Adds a base path only when EXPO_BASE_URL is set (the GitHub Pages build sets it to
// "/<repo-name>"). Local development is unaffected.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...(config.experiments || {}),
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
  },
});
