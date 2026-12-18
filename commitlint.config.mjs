const commitlintConfig = {
  extends: ["@commitlint/config-conventional"],
  rules: { "scope-empty": [2, "never"] },
};

export default commitlintConfig;
