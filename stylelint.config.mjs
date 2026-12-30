/**
 * 沿用 React 样式规范，并允许 CSS Modules 使用局部和全局选择器。
 */
export default {
  extends: [
    "@mt-kit/stylelint-config/react"
  ],
  overrides: [
    {
      files: [
        "**/*.module.css"
      ],
      rules: {
        "selector-pseudo-class-no-unknown": [
          true,
          {
            ignorePseudoClasses: [
              "global",
              "local"
            ]
          }
        ]
      }
    }
  ]
};
