import test from 'ava';
import { format } from 'prettier';
import * as SveltePlugin from '../../src';

const options = { parser: 'svelte', plugins: [SveltePlugin] };

test('a partial range leaves script and style contents intact', async (t) => {
    const input = '<script>let n=1</script>\n<p>{n}</p>\n<style>p{color:red}</style>\n';
    t.is(await format(input, { ...options, rangeEnd: 10 }), input);
    t.is(await format(input, { ...options, rangeStart: 10 }), input);
});

test('a partial range still allows preprocessed styles', async (t) => {
    const input = '<style lang="scss">$color: red;</style>\n';
    t.is(await format(input, { ...options, rangeEnd: 10 }), input);
});

test('a range covering the entire file still formats the component', async (t) => {
    const input = '<script>let n=1</script>';
    const output = await format(input, { ...options, rangeStart: 0, rangeEnd: input.length });
    t.is(output, '<script>\n  let n = 1;\n</script>\n');
});
