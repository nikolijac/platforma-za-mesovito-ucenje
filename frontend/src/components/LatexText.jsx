import React from 'react';
import PropTypes from 'prop-types';
import { BlockMath, InlineMath } from 'react-katex';

// Matches block ($$...$$) and inline ($...$) LaTeX segments.
const MATH_PATTERN = /(\$\$[\s\S]+?\$\$|\$[^$]+\$)/g;

const renderPlainSegment = (segment, keyPrefix) => {
  if (!segment) {
    return null;
  }

  const lines = segment.split(/\n/);
  return lines.map((line, index) => (
    <React.Fragment key={`${keyPrefix}-line-${index}`}>
      {line}
      {index < lines.length - 1 && <br />}
    </React.Fragment>
  ));
};

const LatexText = ({ text, as: Component = 'span', className }) => {
  if (text === null || text === undefined) {
    return null;
  }

  const value = typeof text === 'string' ? text : String(text);
  const parts = [];
  let lastIndex = 0;
  let match;

  MATH_PATTERN.lastIndex = 0;

  while ((match = MATH_PATTERN.exec(value)) !== null) {
    const { index } = match;

    if (index > lastIndex) {
      parts.push({ type: 'text', content: value.slice(lastIndex, index) });
    }

    const token = match[0];
    if (token.startsWith('$$')) {
      parts.push({ type: 'block', content: token.slice(2, -2).trim() });
    } else {
      parts.push({ type: 'inline', content: token.slice(1, -1).trim() });
    }

    lastIndex = index + token.length;
  }

  if (lastIndex < value.length) {
    parts.push({ type: 'text', content: value.slice(lastIndex) });
  }

  return (
    <Component className={className}>
      {parts.map((part, index) => {
        if (part.type === 'text') {
          return (
            <React.Fragment key={`text-${index}`}>
              {renderPlainSegment(part.content, `text-${index}`)}
            </React.Fragment>
          );
        }

        if (part.type === 'block') {
          return <BlockMath key={`block-${index}`}>{part.content}</BlockMath>;
        }

        return <InlineMath key={`inline-${index}`}>{part.content}</InlineMath>;
      })}
    </Component>
  );
};

LatexText.propTypes = {
  text: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  as: PropTypes.elementType,
  className: PropTypes.string,
};

export default LatexText;
