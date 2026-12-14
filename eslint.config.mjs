import tseslint from 'typescript-eslint'
// Resolve relative paths too, so changing a path alias cannot bypass the module boundary.
import { dirname, relative, resolve } from 'node:path'
const boundaries = {
  create(context) {
    const from = relative(resolve('src'), context.filename).split(/[\\/]/)
    function check(node) {
      const specifier = node.source?.value
      if (!specifier || !/^(?:@\/|\.)/.test(specifier)) return
      const path = specifier.startsWith('@/')
        ? resolve('src', specifier.slice(2))
        : resolve(dirname(context.filename), specifier)
      const [layer, name] = relative(resolve('src'), path).split(/[\\/]/)
      if (from[0] === 'app') return
      if (layer === 'app' || (layer === 'modules' && (from[0] !== 'modules' || from[1] !== name))) {
        context.report({ node, message: '模块间操作由 app 组合，公共层不能反向依赖具体工具或应用。' })
      }
    }
    return { ImportDeclaration: check, ImportExpression: check, ExportNamedDeclaration: check, ExportAllDeclaration: check }
  }
}

export default [
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { deskhub: { rules: { boundaries } } },
    rules: { 'deskhub/boundaries': 'error' }
  }
]
