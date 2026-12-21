import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';
import { fetchAllRules } from './epgstation';

const rawRules = [
    { id: 1, reservesCnt: 3, reserveOption: { enable: true }, searchOption: { keyword: 'アニメ', ignoreKeyword: '再放送' } },
    { id: 2, reservesCnt: 0, reserveOption: { enable: false }, searchOption: {} },
];

describe('fetchAllRules', () => {
    afterEach(() => {
        mock.restore();
    });

    test('合計件数を取得してから全件を取得し、扱いやすい形に変換する', async () => {
        // fetch に渡した URL オブジェクトは呼び出し後に書き換えられるため、呼び出し時点の URL を記録する
        const requestedUrls: string[] = [];
        // limit=1 では 1 件だけ返し、全件の取得に total を使うことを確かめる
        spyOn(globalThis, 'fetch').mockImplementation((async (input: string | URL | Request) => {
            const url = new URL(input instanceof Request ? input.url : input);
            requestedUrls.push(url.toString());
            const limit = url.searchParams.get('limit');
            return Response.json({ rules: limit === '1' ? rawRules.slice(0, 1) : rawRules, total: 2 });
        }) as typeof fetch);

        const rules = await fetchAllRules('http://localhost:8888');

        expect(requestedUrls).toEqual([
            'http://localhost:8888/api/rules?limit=1&type=normal&isHalfWidth=false',
            'http://localhost:8888/api/rules?limit=2&type=normal&isHalfWidth=false',
        ]);
        expect(rules).toEqual([
            { id: 1, reservesCount: 3, enable: true, keyword: 'アニメ', ignoreKeyword: '再放送' },
            { id: 2, reservesCount: 0, enable: false, keyword: undefined, ignoreKeyword: undefined },
        ]);
    });
});
