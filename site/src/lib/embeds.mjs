import { visit } from 'unist-util-visit';

// The embeds content can use, and the form each one takes:
//   text  :amzn[Label]{asin="..."}   inside a sentence
//   leaf  ::soundcloud{track="..."}  on its own line
const EMBEDS = {
  ali: 'textDirective',
  amzn: 'textDirective',
  cta: 'leafDirective',
  figure: 'leafDirective',
  instagram: 'leafDirective',
  soundcloud: 'leafDirective',
};

// Marks each embed with data-embed. The real markup for them is issue #137.
export default function embeds() {
  return (tree, file) => {
    const source = String(file.value);

    visit(tree, ['textDirective', 'leafDirective', 'containerDirective'], (node, index, parent) => {
      if (EMBEDS[node.name] === node.type) {
        node.data = {
          hName: node.type === 'textDirective' ? 'span' : 'div',
          hProperties: { 'data-embed': node.name },
        };
        return;
      }

      // ":92" in "8:92" parses as a directive. Put ordinary text back the way it was written.
      if (node.type === 'textDirective' && !(node.name in EMBEDS)) {
        const { start, end } = node.position;
        parent.children[index] = { type: 'text', value: source.slice(start.offset, end.offset) };
        return;
      }

      // "::name" on its own line is never prose, so this is a typo. Don't publish it as text.
      file.fail(`Unknown embed "${node.name}", or the wrong number of colons`, node);
    });
  };
}
