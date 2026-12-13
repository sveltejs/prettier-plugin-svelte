import { ParserOptions } from '../options';
import { Node } from '../print/nodes';
import { hasSnippedContent, unsnipContent } from './snipTagContent';

export function getText(node: Node, options: ParserOptions, unsnip = false) {
    const leadingComments: Node[] = (node as any).leadingComments;
    const end = getEndWithTrailingComments(node, options);
    const text =
        options.originalText.slice(
            options.locStart(
                // if there are comments before the node they are not included
                // in the `start` of the node itself
                (leadingComments && leadingComments[0]) || node,
            ),
            end,
        ) + getClosingParens(end, leadingComments, node, options);

    if (!unsnip || !hasSnippedContent(text)) {
        return text;
    }

    return unsnipContent(text);
}

// Block comments right after the node, like the one in `{#if a /* b */}`, are not
// included in its `end`. Return the end of the last of them, so they are kept.
// Only comments separated from the node by whitespace are taken: a comment after a `)`
// would leave that `)` unbalanced, and a `//` comment would be moved out of the braces.
function getEndWithTrailingComments(node: Node, options: ParserOptions) {
    const trailingComments: Node[] = (node as any).trailingComments ?? [];
    let end: number = options.locEnd(node);
    for (const comment of trailingComments) {
        const gap = options.originalText.slice(end, options.locStart(comment));
        if ((comment as any).type !== 'Block' || gap.trim() !== '') break;
        end = options.locEnd(comment);
    }
    return end;
}

/**
 * When a leading comment comes before a `(` of the expression, the text from the comment
 * to the end of the node and its trailing comments has the `(` but not its `)`.
 * Return the missing `)`, looking for it from `end` onwards.
 */
function getClosingParens(
    end: number,
    leadingComments: Node[] | undefined,
    node: Node,
    options: ParserOptions,
) {
    if (!leadingComments || leadingComments.length === 0) {
        return '';
    }

    const text = options.originalText;
    let openParens = 0;
    for (let i = 0; i < leadingComments.length; i++) {
        const gap = text.slice(
            options.locEnd(leadingComments[i]),
            i + 1 < leadingComments.length
                ? options.locStart(leadingComments[i + 1])
                : options.locStart(node),
        );
        for (const char of gap) {
            if (char === '(') openParens++;
        }
    }

    let closingParens = '';
    let index = end;
    while (openParens > 0) {
        index = skipWhitespaceAndComments(text, index);
        if (text[index] !== ')') break;
        index++;
        closingParens += ')';
        openParens--;
    }
    return closingParens;
}

function skipWhitespaceAndComments(text: string, index: number) {
    while (index < text.length) {
        if (/\s/.test(text[index])) {
            index++;
        } else if (text.startsWith('/*', index)) {
            const commentEnd = text.indexOf('*/', index + 2);
            if (commentEnd === -1) return index;
            index = commentEnd + 2;
        } else if (text.startsWith('//', index)) {
            const lineEnd = text.slice(index).search(/[\n\r\u2028\u2029]/);
            if (lineEnd === -1) return index;
            index += lineEnd;
        } else {
            break;
        }
    }
    return index;
}
