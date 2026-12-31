import { createHubEslintConfig } from "../scripts/lib/hub-eslint-config.mjs";

export default createHubEslintConfig({
  extraIgnores: ["dist-desktop/**", "electron/**", "build/**", "scripts/**"],
});
