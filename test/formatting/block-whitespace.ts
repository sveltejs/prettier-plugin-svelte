import test from 'ava';
import { format } from 'prettier';
import * as SveltePlugin from '../../src';

const samples = [
    {
        name: 'closing if after an element',
        input: '{#if true}\n    <p>asdf</p>{/if}',
        ignored: '{#if true}\n    <p>asdf</p>\n{/if}\n',
    },
    {
        name: 'if branches',
        input: '{#if ok}yes{:else if other}maybe{:else}no{/if}',
        ignored: '{#if ok}\n    yes\n{:else if other}\n    maybe\n{:else}\n    no\n{/if}\n',
    },
    {
        name: 'each fallback',
        input: '{#each items as item}item{:else}empty{/each}',
        ignored: '{#each items as item}\n    item\n{:else}\n    empty\n{/each}\n',
    },
    {
        name: 'await branches',
        input: '{#await promise}pending{:then value}value{:catch error}error{/await}',
        ignored:
            '{#await promise}\n    pending\n{:then value}\n    value\n{:catch error}\n    error\n{/await}\n',
    },
    {
        name: 'await then shorthand',
        input: '{#await promise then value}value{/await}',
        ignored: '{#await promise then value}\n    value\n{/await}\n',
    },
    {
        name: 'await catch shorthand',
        input: '{#await promise catch error}error{/await}',
        ignored: '{#await promise catch error}\n    error\n{/await}\n',
    },
    {
        name: 'key',
        input: '{#key value}value{/key}',
        ignored: '{#key value}\n    value\n{/key}\n',
    },
    {
        name: 'snippet',
        input: '{#snippet card()}content{/snippet}',
        ignored: '{#snippet card()}\n    content\n{/snippet}\n',
    },
];

for (const { name, input, ignored } of samples) {
    for (const htmlWhitespaceSensitivity of ['css', 'strict', 'ignore'] as const) {
        test(`block whitespace: ${name}, ${htmlWhitespaceSensitivity}`, async (t) => {
            const options = {
                parser: 'svelte',
                plugins: [SveltePlugin],
                tabWidth: 4,
                htmlWhitespaceSensitivity,
            };
            const output = await format(input, options);

            t.is(output, htmlWhitespaceSensitivity === 'ignore' ? ignored : input + '\n');
            t.is(await format(output, options), output);
        });
    }
}

for (const [input, strict] of [
    ['{#if ok}{/if}', '{#if ok}{/if}\n'],
    ['<pre>{#if ok}yes{/if}</pre>', '<pre\n    >{#if ok}yes{/if}</pre\n>\n'],
]) {
    for (const htmlWhitespaceSensitivity of ['css', 'strict', 'ignore'] as const) {
        test(`block whitespace: preserve ${input}, ${htmlWhitespaceSensitivity}`, async (t) => {
            const options = {
                parser: 'svelte',
                plugins: [SveltePlugin],
                tabWidth: 4,
                htmlWhitespaceSensitivity,
            };
            const output = await format(input, options);

            t.is(output, htmlWhitespaceSensitivity === 'strict' ? strict : input + '\n');
            t.is(await format(output, options), output);
        });
    }
}
