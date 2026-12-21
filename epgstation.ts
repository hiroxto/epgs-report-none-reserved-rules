interface EPGStationRulesResponse {
    rules: EPGStationRuleResponse[];
    total: number;
}

interface EPGStationRuleResponse {
    reserveOption: ReserveOption;
    searchOption: SearchOption;
    id: number;
    reservesCnt: number;
}

interface ReserveOption {
    enable: boolean;
}

interface SearchOption {
    keyword?: string;
    ignoreKeyword?: string;
}

export interface Rule {
    id: number;
    reservesCount: number;
    enable: boolean;
    keyword?: string;
    ignoreKeyword?: string;
}

/**
 * 予約ルールを全件取得する
 */
export const fetchAllRules = async (baseUrl: string): Promise<Rule[]> => {
    // 合計件数を取得する
    const fetchURL = new URL(`${baseUrl}/api/rules`);
    fetchURL.searchParams.set('limit', '1');
    fetchURL.searchParams.set('type', 'normal');
    fetchURL.searchParams.set('isHalfWidth', 'false');
    const preFetchResponse = await fetch(fetchURL).then(res => res.json() as Promise<EPGStationRulesResponse>);

    // 全件取得する
    fetchURL.searchParams.set('limit', String(preFetchResponse.total));
    const rawRules = await fetch(fetchURL).then(res => res.json() as Promise<EPGStationRulesResponse>);

    // 扱いやすい形に変換する
    return rawRules.rules.map<Rule>(rawRule => ({
        id: rawRule.id,
        reservesCount: rawRule.reservesCnt,
        enable: rawRule.reserveOption.enable,
        keyword: rawRule.searchOption.keyword,
        ignoreKeyword: rawRule.searchOption.ignoreKeyword,
    }));
};
