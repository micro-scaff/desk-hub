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
