import React, { memo, useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import './tex.css'

// Only locally authored formulae are accepted. KaTeX emits accessible MathML
// alongside its visible HTML; the scroll wrapper keeps wide equations readable.
export const Tex = memo(function Tex({ children, block = false }) {
  const source = String(children ?? '')
  const html = useMemo(
    () =>
      katex.renderToString(source, {
        displayMode: block,
        output: 'htmlAndMathml',
        trust: false,
        strict: 'ignore',
        throwOnError: false,
      }),
    [source, block],
  )
  return (
    <span className={'tex-view' + (block ? ' tex-block' : '')} dangerouslySetInnerHTML={{ __html: html }} />
  )
})
