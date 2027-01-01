/** @type {import('@storybook/react-vite').StorybookConfig} */
export default {
  framework: "@storybook/react-vite",
  stories: ["../stories/**/*.stories.jsx"],
  core: {
    disableTelemetry: true,
    disableWhatsNewNotifications: true,
    disableProjectJson: true,
  },
  // The examples use a hook. There is no component API to document.
  features: {
    componentsManifest: false,
    docgenServer: false,
    controls: false,
    actions: false,
    interactions: false,
  },
  typescript: { reactDocgen: false },
  viteFinal(config, { configType }) {
    if (configType === "PRODUCTION") {
      config.base = "./";
      config.build.sourcemap = false;
    }
    return config;
  },
};
