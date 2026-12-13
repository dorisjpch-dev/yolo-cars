const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const eslintConfigPrettier = require("eslint-config-prettier");

module.exports = defineConfig([
  expoConfig,
  eslintConfigPrettier,
  {
    settings: {
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          project: [
            "apps/yolo-drive/tsconfig.json",
            "apps/yolo-smart/tsconfig.json",
            "apps/yolo-go/tsconfig.json",
            "packages/tokens/tsconfig.json",
            "packages/ui/tsconfig.json",
            "packages/mock-client/tsconfig.json",
          ],
        },
        node: true,
      },
    },
    rules: {
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    ignores: [
      "node_modules/**",
      "**/android/**",
      "**/ios/**",
      "**/.expo/**",
      "dist/**",
      "web-build/**",
      "coverage/**",
    ],
  },
]);
