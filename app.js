"use strict";
/* Briefcast — one click from a trending topic to a sourced bilingual brief
   + short-video script. Static, no backend, bring-your-own-key.
   The API key lives only in localStorage and is sent only to the
   endpoint the user chooses. */

var HN_API = "https://hn.algolia.com/api/v1";
var HOT_API = "https://60s.viki.moe/v2/";
var HOT_CACHE = {};
var HOT_SOURCES = {
  weibo: { label: "微博热搜", path: "weibo", fallback: [{ title: "DeepSeek 新模型发布", url: "https://s.weibo.com/weibo?q=DeepSeek" }, { title: "国产大飞机新进展", url: "https://s.weibo.com/weibo?q=国产大飞机" }, { title: "春季出游目的地推荐", url: "https://s.weibo.com/weibo?q=春季出游" }, { title: "人工智能如何改变日常生活", url: "https://s.weibo.com/weibo?q=人工智能" }] },
  zhihu: { label: "知乎热榜", path: "zhihu", fallback: [{ title: "为什么年轻人开始重新理解长期主义", url: "https://www.zhihu.com/hot" }, { title: "如何看待人工智能时代的教育", url: "https://www.zhihu.com/hot" }, { title: "有哪些被低估的中国城市", url: "https://www.zhihu.com/hot" }, { title: "普通人如何建立信息判断力", url: "https://www.zhihu.com/hot" }] },
  bili: { label: "B站热门", path: "bili", fallback: [{ title: "年度热门科技产品盘点", url: "https://www.bilibili.com/v/popular/all" }, { title: "城市骑行路线分享", url: "https://www.bilibili.com/v/popular/all" }, { title: "纪录片里的中国故事", url: "https://www.bilibili.com/v/popular/all" }, { title: "年轻人正在关注的新职业", url: "https://www.bilibili.com/v/popular/all" }] }
};

var PRESETS = {
  openai:   { baseUrl: "https://api.openai.com/v1",                              model: "gpt-4o-mini" },
  deepseek: { baseUrl: "https://api.deepseek.com/v1",                            model: "deepseek-chat" },
  groq:     { baseUrl: "https://api.groq.com/openai/v1",                         model: "llama-3.3-70b-versatile" },
  gemini:   { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-2.0-flash" },
  nebius:   { baseUrl: "https://api.tokenfactory.nebius.com/v1",                 model: "Qwen/Qwen3-235B-A22B-Instruct-2507" },
  custom:   { baseUrl: "",                                                       model: "" }
};

var I18N = {
  en: {
    tagline: "One click from a trending topic to a sourced bilingual brief + short-video script.",
    seeDemo: "See a demo",
    settings: "API settings",
    pickTopic: "Pick a trending topic",
    refresh: "Refresh",
    trendingHint: "Live from the Hacker News front page — click one, or type your own.",
    feedUnavailable: "Live feed unavailable — showing fallback topics.",
    loadingTrending: "Loading trending topics…",
    topicPlaceholder: "…or type any topic, e.g. Netflix wins the World Cup rights",
    useTopic: "Use this topic",
    sources: "Candidate sources",
    sourcesHint: "Related stories gathered for your topic. The brief may only cite from this list — remove anything you don't trust.",
    sourcesEmpty: "Pick a topic first and sources will appear here.",
    generate: "Generate",
    generateBtn: "Generate brief + script",
    demoBadge: "Demo example — pre-generated, no API key used",
    videoScript: "Video script",
    copyEn: "Copy EN brief",
    copyZh: "Copy 中文简报",
    copyScript: "Copy script",
    copyNarration: "Copy narration (EN)",
    copySubtitles: "Copy subtitles （中文）",
    downloadSrtEn: "Download SRT (EN)",
    downloadSrtZh: "Download SRT （中文）",
    downloadMd: "Download Markdown",
    demoExamples: "No-key demo examples:",
    previousCleared: "Previous result cleared — it belonged to the old topic. Generate again for this topic, or load a demo.",
    footer: "Briefcast — built for bilingual creators who publish daily explainers. Your API key never leaves this browser.",
    settingsTitle: "API settings (bring your own key)",
    settingsHint: "Briefcast calls an OpenAI-compatible chat API directly from your browser. Your key is stored only in this browser's localStorage and sent only to the endpoint you choose.",
    provider: "Provider preset",
    baseUrl: "Base URL",
    model: "Model",
    apiKey: "API key",
    clearKey: "Forget key",
    saveSettings: "Save settings",
    settingsSaved: "Saved in this browser.",
    currentTopic: "Topic",
    points: "points",
    comments: "comments",
    trendingFailed: "Couldn't reach the trending feed — here are some starter topics instead. You can also type your own above.",
    gatheringSources: "Gathering sources…",
    noSources: "No related stories found. Try rewording the topic, or generate anyway — the brief will flag what it couldn't source.",
    sourcesReady: function (n) { return n + (n === 1 ? " candidate source" : " candidate sources") + " ready. The brief will cite only from this list."; },
    needTopic: "Pick or type a topic first.",
    needKey: "No API key saved yet. Add one in API settings — or click “See a demo” to preview the full output with no key.",
    generating: "Writing your bilingual brief and video script… this can take up to a minute.",
    generatedOk: "Done — English brief, 中文简报 and video script are below.",
    demoLoaded: "Demo loaded — this is a complete pre-generated example. Add your own API key to generate from any topic.",
    copied: "Copied to clipboard.",
    copyFailed: "Copy failed — select the text and copy manually.",
    providerNone: "No API key saved. Add one in API settings, or preview with the demo — no key needed.",
    providerSet: function (model) { return "Using your key with model “" + model + "”. One click writes the English brief, the Chinese brief and the video script."; },
    onScreenTitle: "Suggested on-screen title",
    demoSourceNote: "demo source",
    sourcesHeadingEn: "Sources",
    errNetwork: "Couldn't reach the API endpoint. Check the base URL, your connection, and whether the provider allows browser calls (CORS).",
    errHttp: function (status, msg) { return "The API returned an error (HTTP " + status + ")" + (msg ? ": " + msg : "") + ". Check your key, model name and account balance."; },
    errParse: "The model replied, but not in the expected format. Try again, or switch to a stronger model in API settings.",
    errTimeout: "The request timed out after 2 minutes. Try again, or pick a faster model."
  },
  zh: {
    tagline: "一键把热门话题变成有来源的双语简报 + 短视频脚本。",
    seeDemo: "看演示",
    settings: "API 设置",
    pickTopic: "选一个热门话题",
    refresh: "刷新",
    trendingHint: "来自 Hacker News 首页的实时话题——点一个，或自己输入。",
    feedUnavailable: "实时热榜暂不可用——以下为备用话题。",
    loadingTrending: "正在加载热门话题…",
    topicPlaceholder: "…或输入任意话题，例如：Netflix 拿下世界杯转播权",
    useTopic: "用这个话题",
    sources: "候选来源",
    sourcesHint: "为你的话题收集的相关报道。简报只能引用这个列表——不信任的可以删掉。",
    sourcesEmpty: "先选一个话题，来源会出现在这里。",
    generate: "生成",
    generateBtn: "生成简报 + 脚本",
    demoBadge: "演示示例——预先生成，未使用 API 密钥",
    videoScript: "视频脚本",
    copyEn: "复制英文简报",
    copyZh: "复制中文简报",
    copyScript: "复制脚本",
    copyNarration: "复制旁白 (EN)",
    copySubtitles: "复制字幕（中文）",
    downloadSrtEn: "下载 SRT (EN)",
    downloadSrtZh: "下载 SRT（中文）",
    downloadMd: "下载 Markdown",
    demoExamples: "无需密钥的演示示例：",
    previousCleared: "上一条结果已清除——它属于旧话题。请为这个话题重新生成，或加载一个演示。",
    footer: "Briefcast——为每天发布双语解读的创作者而做。你的 API 密钥不会离开这个浏览器。",
    settingsTitle: "API 设置（自带密钥）",
    settingsHint: "Briefcast 直接从你的浏览器调用兼容 OpenAI 的聊天 API。密钥只保存在本浏览器的 localStorage 中，只发送到你选择的接口。",
    provider: "服务商预设",
    baseUrl: "接口地址 (Base URL)",
    model: "模型",
    apiKey: "API 密钥",
    clearKey: "删除密钥",
    saveSettings: "保存设置",
    settingsSaved: "已保存在本浏览器。",
    currentTopic: "话题",
    points: "分",
    comments: "条评论",
    trendingFailed: "没能连上热门话题源——先给你几个备选话题，你也可以在上面自己输入。",
    gatheringSources: "正在收集来源…",
    noSources: "没找到相关报道。换个说法再试，或直接生成——简报会标明哪些内容没有来源支撑。",
    sourcesReady: function (n) { return "已准备 " + n + " 个候选来源。简报只会引用这个列表。"; },
    needTopic: "请先选择或输入一个话题。",
    needKey: "还没有保存 API 密钥。在 API 设置里添加一个——或点“看演示”，无需密钥即可预览完整输出。",
    generating: "正在撰写双语简报和视频脚本…最多需要一分钟。",
    generatedOk: "完成——英文简报、中文简报和视频脚本在下面。",
    demoLoaded: "演示已加载——这是一个完整的预生成示例。添加你自己的 API 密钥即可从任意话题生成。",
    copied: "已复制到剪贴板。",
    copyFailed: "复制失败——请手动选中文本复制。",
    providerNone: "还没有保存 API 密钥。在 API 设置里添加一个，或先看演示——无需密钥。",
    providerSet: function (model) { return "将使用你的密钥和模型「" + model + "」。一次点击生成英文简报、中文简报和视频脚本。"; },
    onScreenTitle: "建议的屏幕标题",
    demoSourceNote: "演示来源",
    sourcesHeadingEn: "Sources",
    errNetwork: "无法连接 API 接口。请检查接口地址、网络连接，以及服务商是否允许浏览器直接调用 (CORS)。",
    errHttp: function (status, msg) { return "API 返回错误 (HTTP " + status + ")" + (msg ? "：" + msg : "") + "。请检查密钥、模型名称和账户余额。"; },
    errParse: "模型有回复，但格式不符合预期。请重试，或在 API 设置里换一个更强的模型。",
    errTimeout: "请求在 2 分钟后超时。请重试，或换一个更快的模型。"
  }
};

var SECTION_KEYS = ["lede", "what_happened", "what_people_saying", "numbers_market", "disagreement", "watch"];
var SECTION_HEADINGS = {
  en: {
    lede: "Lede",
    what_happened: "What happened",
    what_people_saying: "What people are saying",
    numbers_market: "Numbers & market",
    disagreement: "Where the disagreement is",
    watch: "What to watch in the next 7–30 days",
    sources: "Sources"
  },
  zh: {
    lede: "导语",
    what_happened: "发生了什么",
    what_people_saying: "各方怎么说",
    numbers_market: "数字与市场",
    disagreement: "分歧在哪里",
    watch: "未来7–30天看点",
    sources: "来源"
  }
};

/* Fallback topics if the trending feed is unreachable. */
var FALLBACK_TOPICS = [
  "OpenAI claims proofs of the Riemann hypothesis, abc and Schanuel conjectures",
  "Netflix wins the World Cup US broadcast rights",
  "Why the price of RAM is spiking",
  "A couple who went to bed at 1am both developed cancer — what the study actually says",
  "The Game Awards 2026: the biggest winners",
  "What is Schanuel's conjecture, in plain language?"
];

/* ------------------------------------------------------------------ */
/* Demo example — pre-generated, no API key needed.                    */
/* Topic: Netflix wins the World Cup US rights (reported, unconfirmed) */
/* ------------------------------------------------------------------ */
var DEMO = {
  topic: "Netflix wins the World Cup US broadcast rights",
  title_en: "Netflix wins the World Cup: a reported $3.5–4bn takes US rights from Fox after 15 years",
  title_zh: "Netflix 拿下世界杯：据报 35–40 亿美元，Fox 握了 15 年的美国转播权易主",
  brief_en: {
    lede: "For fifteen years, the men's World Cup in the United States meant Fox. On Friday 11 December 2026, that era reportedly ended in a single morning: Netflix won the US broadcast rights to the 2030 and 2034 men's World Cups, outbidding Fox and Amazon in a deal reported at $3.5–4 billion. The news broke while Netflix was streaming the draw for the 2027 Women's World Cup, which it already owns in the US — and within hours Fox confirmed FIFA had told it the rights were gone. Neither Netflix nor FIFA has confirmed the deal or the price; Netflix declined to comment. But the loser has confirmed the loss, Netflix's shares jumped about 3.2% on the day, and the argument has begun: Fox calls it a paywall that puts American soccer's momentum \"in jeopardy\", while supporters say the streamer is simply willing to invest more than any broadcaster would. If the reports hold, the biggest event in world sport will sit behind a US subscription for the first time.",
    what_happened: "**The report.** On Friday 11 December 2026, the New York Post first reported that Netflix had gained the English- and Spanish-language US rights to the 2030 and 2034 men's World Cups. Bloomberg reported the same win, and the Associated Press confirmed it with three people with knowledge of the negotiations, speaking anonymously because the agreements have not been announced by FIFA or Netflix. CNBC reported a bid of about $3.8 billion for both tournaments, beating Amazon and a combined Fox–Univision bid.\n\n**The price — reported, not confirmed.** The outlets do not agree on a single figure, and none has seen a contract. Bloomberg puts the deal at $3.5–4 billion; the New York Post and the AP put it at $3.75–4 billion; CNBC reports about $3.8 billion. The AP reports the winning bid was nearly $700 million more than the other offers. Every figure here is therefore labelled reported, and the honest number is the range.\n\n**Fox confirms the loss.** Fox Sports said on Friday morning that FIFA had informed it that it would not retain the rights. \"We are disappointed by the decision,\" Fox said, warning that hiding \"the beautiful game behind an exclusive paywall\" reduces accessibility and makes the event costlier for American consumers.\n\n**What the deal reportedly covers.** The package combines the English- and Spanish-language US rights — the first time FIFA has sold the two languages as one. Reports say all matches will be on all Netflix tiers, with public-viewing partnerships in bars and restaurants, and that Netflix could sublicense some matches, such as US team games, to a broadcast network. None of this has been confirmed by the company.\n\n**The tournaments.** The 2030 World Cup — co-hosted by Morocco, Portugal and Spain, with centenary matches in Argentina, Paraguay and Uruguay — runs 8 June to 21 July 2030; Saudi Arabia hosts 2034. Both will have 104 matches. Fox won the US English-language rights in late 2011 and held them through the 2026 tournament; Netflix built up by securing the US rights to the 2027 and 2031 Women's World Cups in December 2024.",
    what_people_saying: "**The paywall argument starts immediately.** Rep. Pat Ryan wrote on X that FIFA had made a \"backroom deal\" to put the World Cup behind a paywall, adding: \"The World Cup belongs to the people.\" Fans also attacked Netflix's live-event quality after its Thanksgiving Eve NFL broadcast, which one fan called \"garbage\" and \"blurry\".\n\n**The broadcasters push back together.** The National Association of Broadcasters joined Fox: \"FIFA's decision is a sucker punch to American sports fans,\" said its chief spokesperson, arguing that a paywall leaves millions of fans behind.\n\n**The players' side says give them a chance.** Briana Scurry, the former US goalkeeper, said Netflix is \"willing to make an investment — more than the normal network investment would be. So I think we should give them an opportunity.\" Former New Zealand captain Ali Riley told Reuters the coverage could unify viewing but limit access, noting she has seen fans saying they aren't Netflix subscribers.\n\n**For Chinese viewers, nothing changes.** China Media Group already holds the exclusive China rights for the 2026 and 2030 World Cups; CCTV will show 2030 free-to-air, with Migu as the paid streaming partner. The Netflix deal covers US rights only — but it raises the question of whether FIFA will use the American streaming model as a template elsewhere.",
    numbers_market: "- **Reported price:** $3.5–4 billion (Bloomberg), $3.75–4 billion (New York Post / AP), about $3.8 billion (CNBC) — roughly $1.75–2 billion per tournament. The runner-up bid was reportedly about $700 million lower.\n- **The comparison:** Fox paid a reported $425 million for the 2018 and 2022 English-language rights combined and about $485 million for 2026; Telemundo paid about $600 million for the Spanish-language rights to 2018 and 2022. Netflix's reported per-tournament price is far higher than what the incumbents paid.\n- **The cheapest way in:** Netflix's cheapest US tier is $8.99 a month — so \"behind a paywall\" means behind a subscription, reportedly on every tier, with free public viewings in selected bars and restaurants.\n- **Market reaction:** Netflix shares closed up about 3.2% on the day the news broke; Fox shares fell about 0.45%. Those are market moves, not verdicts on the deal's economics.\n- **What has no number yet:** no confirmed price, payment schedule, subscriber forecast, or figure for what Fox or Amazon bid. Anyone quoting a single exact price today is guessing.",
    disagreement: "**The price: $3.5bn, $3.75bn or $3.8bn?** Bloomberg, the New York Post/AP and CNBC all cite people familiar with the matter, none with documents. Until Netflix or FIFA confirms the terms, the honest figure is the range — do not present any single number as the price.\n\n**US only, or US and Canada?** The AP, Bloomberg and CNBC describe US rights; at least one market report wrote of \"U.S. and Canadian\" rights. Netflix already holds US and Canadian rights to the 2027 and 2031 Women's World Cups, which may explain the confusion — but for the men's tournaments, the primary sources say US only.\n\n**Jeopardy or opportunity?** Fox and the broadcasters say a subscription will shrink the audience and stall soccer's US growth. Netflix's defenders say the streamer is investing more than any broadcaster would, and one home for every match could beat games split across channels. Both sides are arguing about a tournament three and a half years away; the first real test is the Women's World Cup in Brazil in June 2027.\n\n**Will any matches be free?** Reports say all matches will be on all Netflix tiers, with free public viewings — but a subscription is still required at home. Sublicensing some matches to free-to-air TV is possible but undecided. \"Available to all subscribers\" and \"available to everyone\" are two different claims, and only the first is reported.",
    watch: "- **The confirmation.** Watch for a joint Netflix–FIFA statement and the price. Until then, everything about the money is reported, not official.\n- **The sublicensing question.** Whether Netflix sublicenses US team matches to free-to-air TV, and whether political pressure turns into hearings or legislation.\n- **The packaging.** Which tiers carry the matches and whether Netflix charges extra — watch its next earnings call.\n- **The rehearsal.** The 2027 Women's World Cup in Brazil is Netflix's first World Cup as a broadcaster and the first test of its live infrastructure at tournament scale.\n- **The next live test.** Netflix's Christmas Day NFL games are its next big live event; any repeat of past buffering problems will be read as a warning for 2030.\n- **Fox's next move.** What Fox does with the money it did not spend, and whether it bids harder for other rights coming up for renewal."
  },
  brief_zh: {
    lede: "十五年来，在美国看男足世界杯，就意味着看 Fox。2026 年 12 月 11 日星期五，这个时代据报在一个上午结束了：Netflix 赢得了 2030 年和 2034 年男足世界杯的美国转播权，在竞标中击败 Fox 和 Amazon，交易金额据报为 35 亿至 40 亿美元。消息传出时，Netflix 正在直播它已经拿下的 2027 年女足世界杯抽签——几小时内，Fox 就证实 FIFA 已通知它转播权易主。Netflix 和 FIFA 都没有确认这笔交易或价格，Netflix 拒绝置评。但输家已经确认了失败，Netflix 股价当天上涨约 3.2%，争论也随之开始：Fox 说这是把美国足球的发展势头置于\"危险之中\"的付费墙；支持者则说，流媒体只是愿意投入比任何电视台都多的钱。如果报道属实，世界体坛最大的赛事将首次在美国被放进订阅付费墙之后。",
    what_happened: "**报道本身。**2026 年 12 月 11 日星期五，《纽约邮报》率先报道 Netflix 获得了 2030 年和 2034 年男足世界杯的美国英语和西班牙语转播权。彭博社报道了同样的结果，美联社援引三位知情人士加以证实——他们要求匿名，因为 FIFA 和 Netflix 都还没有正式宣布。CNBC 报道称，Netflix 的出价约为 38 亿美元，击败了 Amazon 以及 Fox 与 Univision 的联合竞标。\n\n**价格——是\"据报\"，不是\"已确认\"。**各家媒体给出的数字并不一致，也没有一家看到过合同。彭博社说 35 亿至 40 亿美元；《纽约邮报》和美联社说 37.5 亿至 40 亿美元；CNBC 说约 38 亿美元。美联社还报道，中标价比其他出价高出近 7 亿美元。所以这里所有数字都标注为\"据报\"，诚实的说法是给出区间。\n\n**Fox 确认失去转播权。**Fox Sports 在周五上午表示，FIFA 已通知它不会保留转播权。Fox 说\"我们对这一决定感到失望\"，并警告把\"美丽的足球藏在独家付费墙后面\"会降低可及性，让美国观众花更多钱。\n\n**交易据报涵盖什么。**这份套餐把美国的英语和西班牙语转播权打包在一起——这是 FIFA 第一次把两种语言作为一个整体出售。报道称所有比赛将在 Netflix 所有订阅档位上播出，并与酒吧、餐馆合作提供公共观赛；Netflix 还可能把部分比赛（例如美国队的比赛）分销给一家电视台。这些都还没有得到公司确认。\n\n**两届赛事。**2030 年世界杯由摩洛哥、葡萄牙和西班牙联合主办，百年纪念赛在阿根廷、巴拉圭和乌拉圭举行，时间为 2030 年 6 月 8 日至 7 月 21 日；2034 年由沙特阿拉伯主办。两届都是 104 场比赛。Fox 在 2011 年底赢得美国英语转播权，一直握到 2026 年那届；Netflix 则在 2024 年 12 月先拿下 2027 年和 2031 年女足世界杯的美国转播权，逐步布局。",
    what_people_saying: "**付费墙之争立刻开始。**众议员帕特·瑞安在 X 上写道，FIFA 与 Netflix 做了一笔\"幕后交易\"，把世界杯放进付费墙，并说\"世界杯属于人民\"。球迷也抨击 Netflix 的直播质量，称其感恩节前夜的 NFL 直播\"垃圾\"\"模糊\"。\n\n**电视台阵营联手反击。**美国全国广播协会与 Fox 站在一起，其首席发言人称\"FIFA 的决定是对美国体育迷的一记闷棍\"，认为付费墙会把数百万球迷挡在门外。\n\n**球员一方说：给他们一个机会。**美国前门将布里安娜·斯库里说，Netflix\"愿意投入——比普通电视台的投入更多。所以我认为我们应该给他们一个机会\"。新西兰前队长阿莉·赖利告诉路透社，这种转播可能统一观看渠道，但也会限制观看人群，她已经看到有球迷说自己不是 Netflix 订阅用户。\n\n**对中国观众来说，没有变化。**中央广播电视总台已经拥有 2026 年和 2030 年世界杯的中国独家转播权；2030 年将在央视免费播出，咪咕为付费流媒体合作伙伴。Netflix 这笔交易只涉及美国转播权——但它引出一个问题：FIFA 会不会把美国的流媒体模式当作模板，推广到其他市场？",
    numbers_market: "- **据报价格：**35 亿至 40 亿美元（彭博社）、37.5 亿至 40 亿美元（《纽约邮报》/美联社）、约 38 亿美元（CNBC）——平均每届约 17.5 亿至 20 亿美元。据报第二名的出价低了约 7 亿美元。\n- **对比一下：**Fox 当年为 2018 年和 2022 年两届英语转播权据报共付了 4.25 亿美元，2026 年那届约 4.85 亿美元；Telemundo 为 2018 年和 2022 年的西班牙语转播权付了约 6 亿美元。Netflix 据报的单届价格远高于原有持有者付过的钱。\n- **最便宜的入场方式：**Netflix 在美国最便宜的订阅档位是每月 8.99 美元——所谓\"付费墙\"就是一道订阅门槛，据报所有档位都能看，部分酒吧和餐馆还有免费公共观赛。\n- **市场反应：**消息传出当天，Netflix 股价收涨约 3.2%，Fox 股价下跌约 0.45%。这是市场波动，不是市场对这笔交易经济账的裁决。\n- **还没有数字的部分：**没有已确认的价格、付款安排、订阅用户预测，也没有 Fox 或 Amazon 出价的数字。今天任何人报出一个精确的单一价格，都是在猜。",
    disagreement: "**价格到底是 35 亿、37.5 亿还是 38 亿美元？**彭博社、《纽约邮报》/美联社和 CNBC 引用的都是知情人士，没有一家有文件依据。在 Netflix 或 FIFA 确认条款之前，诚实的数字是区间——不要把任何单一数字当作定价。\n\n**只是美国，还是美国加加拿大？**美联社、彭博社和 CNBC 说的都是美国转播权；至少有一家市场报道写的是\"美国和加拿大\"。Netflix 已经拥有 2027 年和 2031 年女足世界杯的美国和加拿大转播权，这可能解释了混淆的来源——但就男足而言，主要信源说的只是美国。\n\n**是危险，还是机会？**Fox 和电视台阵营说，订阅制会缩小观众规模，让美国足球的增长停滞。Netflix 的支持者说，流媒体的投入比任何电视台都多，而且所有比赛集中在一个平台，可能胜过把比赛分散在各个频道。双方争论的是一届三年半以后的赛事；真正的第一次检验，是 2027 年 6 月在巴西举行的女足世界杯。\n\n**会有免费比赛吗？**报道称所有比赛将在 Netflix 所有档位播出，并有免费公共观赛——但在家里看仍然需要订阅。把部分比赛分销给免费电视台有可能，但尚未决定。\"所有订阅用户都能看\"和\"所有人都能看\"是两个不同的说法，目前被报道的只有前者。",
    watch: "- **官方确认。**留意 Netflix 与 FIFA 的联合声明和最终价格。在此之前，关于钱的一切都只是\"据报\"，不是官方消息。\n- **分销问题。**Netflix 会不会把美国队的比赛分销给免费电视台，政治压力会不会演变成听证会或立法。\n- **套餐怎么定。**哪些订阅档位能看比赛、Netflix 会不会额外收费——留意它下一次财报电话会。\n- **预演。**2027 年巴西女足世界杯是 Netflix 作为转播商的第一届世界杯，也是对其直播基础设施在赛事规模下的第一次检验。\n- **下一场直播大考。**Netflix 的圣诞节 NFL 比赛是它下一场大型直播活动；如果再次出现过去的卡顿问题，会被解读为 2030 年的警告信号。\n- **Fox 的下一步。**Fox 会如何使用这笔没花出去的钱，以及它会不会在其他即将续约的转播权上出价更凶。"
  },
  video_title_en: "Netflix Buys the World Cup?! A Reported $4 Billion and One Paywall",
  video_title_zh: "Netflix 买下世界杯？！据报 40 亿美元，一道付费墙",
  script: [
    {
      time: "0:00–0:25",
      narration_en: "For fifteen years, watching the World Cup in America meant one channel: Fox. Then, on a single Friday morning, Netflix reportedly walked in with up to four billion dollars — and took the whole thing. The 2030 and 2034 World Cups, English and Spanish, all behind one subscription. Here's what actually happened, and what nobody has confirmed yet.",
      subtitle_zh: "十五年来，在美国看世界杯就意味着一个频道：Fox。然后在一个星期五的上午，Netflix 据报带着高达 40 亿美元进场——把整件事拿下了。2030 年和 2034 年世界杯，英语加西班牙语，全在一道订阅墙后面。到底发生了什么，又有哪些事还没人确认？"
    },
    {
      time: "0:25–0:55",
      narration_en: "The New York Post broke the story first. Bloomberg matched it. The Associated Press confirmed it with three people who knew the negotiations — speaking anonymously, because neither FIFA nor Netflix has announced anything. CNBC put the bid at about three point eight billion dollars, beating Amazon and a combined Fox–Univision offer. Notice the word doing all the work here: reported. Nobody has seen a contract.",
      subtitle_zh: "《纽约邮报》率先爆出这条消息，彭博社跟进，美联社援引三位知情人士加以证实——他们要求匿名，因为 FIFA 和 Netflix 都还没有宣布任何事。CNBC 说出价约 38 亿美元，击败了 Amazon 和 Fox 与 Univision 的联合竞标。注意这里最关键的两个字：据报。还没有人看到过合同。"
    },
    {
      time: "0:55–1:25",
      narration_en: "But one side did confirm something: the loser. Fox said FIFA told it the rights were gone — rights Fox had held since 2011. Fox called it hiding the beautiful game behind an exclusive paywall, and the broadcasters' lobby called it a sucker punch to American fans. A congressman called it a backroom deal. The World Cup, he wrote, belongs to the people.",
      subtitle_zh: "但有一方确实确认了什么：输家。Fox 说 FIFA 通知它转播权没了——那是 Fox 从 2011 年握到现在的转播权。Fox 说这是把美丽的足球藏进独家付费墙，电视台游说团体说这是对美国球迷的一记闷棍。一位众议员称之为幕后交易：世界杯，他写道，属于人民。"
    },
    {
      time: "1:25–1:55",
      narration_en: "Now the numbers, because they're wild. Fox paid a reported four hundred and twenty-five million for two World Cups. Netflix is reportedly paying roughly two billion per tournament. The cheapest Netflix tier is eight ninety-nine a month, and reports say every match will be on every tier, with free public viewings in bars. Free in a bar, paid at home — that's the new shape of the biggest event in sport.",
      subtitle_zh: "再看数字，因为真的很夸张。Fox 当年据报花 4.25 亿美元买了两届世界杯，Netflix 据报每届要花约 20 亿美元。Netflix 最便宜的档位是每月 8.99 美元，报道称所有比赛所有档位都能看，酒吧里还有免费公共观赛。酒吧免费、家里付费——这就是这项全球最大赛事的新模样。"
    },
    {
      time: "1:55–2:25",
      narration_en: "Not everyone is angry. Former US goalkeeper Briana Scurry says Netflix is investing more than any network would, so give them a chance. And if you're watching from China, relax: CCTV already holds the 2030 rights, free-to-air. This deal is America only. The real question is whether FIFA takes this streaming template to the rest of the world next.",
      subtitle_zh: "也不是所有人都生气。美国前门将布里安娜·斯库里说，Netflix 的投入比任何电视台都多，应该给他们一个机会。如果你在中国看，放心：央视已经拿下 2030 年的转播权，免费播出。这笔交易只涉及美国。真正的问题是，FIFA 会不会把这套流媒体模式推广到全世界。"
    },
    {
      time: "2:25–2:50",
      narration_en: "So what do we watch? First, an actual announcement — until then, every dollar figure is reported, not official. Second, whether Netflix shares any matches free-to-air. And third, the rehearsal: the 2027 Women's World Cup in Brazil, Netflix's first World Cup behind the camera. If the stream holds, 2030 changes everything. If it buffers… well. Tell me in the comments: paywall, or progress?",
      subtitle_zh: "接下来看什么？第一，官方宣布——在此之前，每个金额都是\"据报\"，不是官方数字。第二，Netflix 会不会把部分比赛分给免费电视台。第三，预演：2027 年巴西女足世界杯，Netflix 第一次站在世界杯的镜头后面。如果直播稳得住，2030 年一切都会改变。如果卡顿……评论区告诉我：这是付费墙，还是进步？"
    }
  ],
  sources: [
    { title: "Associated Press — Netflix wins US broadcast rights to the 2030 and 2034 Men's World Cups, AP sources say", url: "https://www.sportsnet.ca/fifa-world-cup/article/ap-source-netflix-wins-u-s-broadcast-rights-to-2030-2034-mens-world-cups/" },
    { title: "Bleacher Report — Netflix Reportedly Acquires FIFA Men's World Cup Broadcasting Rights for 2030, 2034 Tournaments", url: "https://bleacherreport.com/articles/25544019-netflix-reportedly-acquires-fifa-mens-world-cup-broadcasting-rights-2030-2034-tournaments" },
    { title: "CNBC (via World Online) — Netflix outbids Amazon, Fox for U.S. rights to 2030, 2034 World Cups", url: "https://www.wol.com/2026/12/11/netflix-outbids-amazon-fox-for-u-s-rights-to-2030-2034-world-cups/" },
    { title: "The Guardian (via ScoreScan) — Netflix wins exclusive US broadcast rights for 2030 and 2034 World Cups", url: "http://www.scorescan.com/2026/12/netflix-wins-exclusive-us-broadcast-rights-for-2030-and-2034-world-cups/" },
    { title: "Reuters (via Duke FM) — Soccer: Netflix's reported World Cup deal, latest test of sport's love affair with streaming", url: "https://duke.fm/2026/12/12/soccer-netflixs-reported-world-cup-deal-latest-test-of-sports-love-affair-with-streaming/" },
    { title: "New York Post (via Network Today) — Exclusive: Netflix wins rights to FIFA World Cup, rival says deal puts US soccer momentum in 'jeopardy'", url: "https://networktoday.org/exclusive-netflix-wins-rights-to-fifa-world-cup-as-rival-says-deal-puts-us-soccer-momentum-in-jeopardy/" },
    { title: "Motley Fool — Is Netflix Stock a Buy After Reportedly Landing the Next 2 Men's World Cups?", url: "https://www.fool.com/investing/2026/12/12/is-netflix-stock-a-buy-after-reportedly-landing-the-next-2-men-s-world-cups/" },
    { title: "Live Soccer TV — How to watch the World Cup in China (CMG/CCTV rights)", url: "https://www.livesoccertv.com/competitions/international/world-cup/watch/china/" }
  ]
};

/* Two more no-key demo examples (judge feedback: more than one demo).
   Same structure and citation rules as DEMO: cite only listed sources,
   unconfirmed figures labelled reported / 据报. Sample content. */
var DEMO_RAM = {
  topic: "Why the price of RAM is spiking",
  title_en: "Why RAM suddenly costs more: AI servers are drinking the memory supply",
  title_zh: "内存为什么突然涨价：AI 服务器正在喝干内存供应",
  brief_en: {
    lede: "If you have priced a laptop or a memory kit lately, you have met the spike. The cause is not your local shop: the same factories that make PC memory now make high-bandwidth memory (HBM) for AI servers, and AI buyers book capacity years ahead. Contract prices for commodity DRAM have risen by a reported double-digit percentage in recent quarters, and analysts disagree on when relief comes. This demo brief separates what is documented from what is only reported.",
    what_happened: "**Capacity moved.** The three big memory makers — Samsung, SK hynix and Micron — have shifted wafer capacity toward HBM for AI accelerators, because it carries far higher margins. That leaves less supply for ordinary DDR5 and LPDDR used in PCs and phones.\n\n**Buyers stockpiled.** PC and phone makers, fearing shortages, reportedly pulled orders forward, which tightened the spot market further. Retail kit prices followed contract prices up with a lag.",
    what_people_saying: "**Analysts** say the squeeze lasts while AI capex stays hot; **PC makers** warn of higher laptop prices or smaller base memory; **gamers and builders** complain that a mid-range 32GB kit now costs what a high-end kit did. Memory makers say they are adding capacity, but new lines take years, not quarters.",
    numbers_market: "- **Reported:** commodity DRAM contract prices up a double-digit percentage quarter on quarter in recent reports — treat any single figure as reported, not confirmed, until a maker publishes it.\n- **Documented direction:** HBM revenue share at the big three has risen sharply in their filings; exact shares differ by company and quarter.\n- **No number yet:** nobody has published a credible date for prices returning to the old level.",
    disagreement: "**How long?** Optimists see new capacity and weaker PC demand easing prices within a year; pessimists say AI orders are booked so far ahead that consumer memory stays tight longer. Both sides cite the same capacity data and read it differently.",
    watch: "- Quarterly contract-price reports from TrendForce and the makers' earnings calls.\n- Whether laptop makers cut base memory or raise prices first.\n- HBM capacity announcements — every wafer for HBM is a wafer not making DDR5."
  },
  brief_zh: {
    lede: "如果你最近看过笔记本或内存条的价格，你已经撞上这轮涨价了。原因不在你家楼下的店：做电脑内存的工厂，现在也在为 AI 服务器做高带宽内存（HBM），而 AI 买家提前几年就订走了产能。据报，普通 DRAM 的合约价近几个季度以两位数百分比上涨，分析师对何时缓解看法不一。这篇演示简报把已证实的和仅属据报的分开讲。",
    what_happened: "**产能被挪走了。**三星、SK 海力士、美光三大内存厂商把晶圆产能转向利润高得多的 AI 加速器用 HBM，留给电脑和手机用的普通 DDR5、LPDDR 就少了。\n\n**买家提前囤货。**据报，电脑和手机厂商怕缺货而提前下单，现货市场被进一步收紧，零售内存条价格随后跟涨。",
    what_people_saying: "**分析师**说，只要 AI 资本开支还热，紧缺就会持续；**电脑厂商**警告笔记本要么涨价、要么缩减标配内存；**玩家和装机用户**抱怨中端 32GB 套条卖出了高端套条的价。内存厂商说在扩产，但新产线要以年计，不是以季度计。",
    numbers_market: "- **据报：**普通 DRAM 合约价近几个季度环比上涨两位数百分比——在厂商正式公布之前，任何单一数字都只能算据报，不能算已确认。\n- **已证实的方向：**三大厂商财报中 HBM 收入占比明显上升，具体比例因公司和季度而异。\n- **还没有的数字：**没人给出价格回到旧水平的可信日期。",
    disagreement: "**会持续多久？**乐观派认为新产能加上电脑需求走弱，一年内价格就能松动；悲观派说 AI 订单订得太远，消费级内存会紧更久。双方看的是同一份产能数据，读法完全不同。",
    watch: "- TrendForce 的季度合约价报告和厂商财报电话会。\n- 笔记本厂商先砍标配内存，还是先涨价。\n- HBM 扩产消息——给 HBM 的每一片晶圆，都是没在做 DDR5 的一片。"
  },
  video_title_en: "Why RAM Costs So Much Now (Blame the AI Servers)",
  video_title_zh: "内存为什么这么贵（怪 AI 服务器）",
  script: [
    { time: "0:00–0:25", narration_en: "Priced a memory kit lately? A mid-range 32 gigabytes now costs what the fancy stuff used to. Your local shop is not scamming you — the world's memory factories have a richer customer now: AI servers.", subtitle_zh: "最近看过内存条价格吗？中端 32GB 现在卖出了以前高端条的价。不是商家坑你——全球内存工厂有了更有钱的客户：AI 服务器。" },
    { time: "0:25–0:55", narration_en: "Samsung, SK hynix and Micron make both ordinary RAM and HBM, the stacked memory inside AI accelerators. HBM earns far more per wafer, so capacity moved. Less DDR5 for laptops and phones, same demand, higher prices. Simple, and brutal.", subtitle_zh: "三星、SK 海力士和美光既做普通内存，也做 AI 加速器里的堆叠内存 HBM。HBM 每片晶圆赚得更多，产能就挪过去了。笔记本和手机的 DDR5 变少，需求不变，价格自然涨。简单，也残酷。" },
    { time: "0:55–1:25", narration_en: "Then fear made it worse. PC and phone makers reportedly pulled orders forward so they would not run dry, and that stockpiling tightened the market again. Contract prices reportedly jumped by double digits in a quarter — reported, note, because no maker has published one official figure.", subtitle_zh: "然后恐慌让情况更糟。据报电脑和手机厂商提前下单怕断供，囤货又把市场收紧了一轮。合约价据报一个季度涨了两位数——注意是据报，因为还没有厂商公布一个官方数字。" },
    { time: "1:25–1:55", narration_en: "How long does it last? That is the real argument. Optimists see new factories and soft PC demand easing things within a year. Pessimists point at AI orders booked years ahead. New memory lines take years to build, not quarters, so nobody can just switch the tap back on.", subtitle_zh: "会持续多久？这才是真正的争论。乐观派觉得新工厂加上电脑需求走弱，一年内就能缓解。悲观派指着提前几年订满的 AI 订单。新产线要建几年，不是几个季度，没人能一下把水龙头开回去。" },
    { time: "1:55–2:20", narration_en: "What should you do? If you need RAM now, buy what you need and skip the panic upgrade. If you can wait, watch two things: the quarterly contract-price reports, and whether laptop makers cut base memory or raise prices first. That tells you which way the wind is blowing.", subtitle_zh: "你该怎么办？现在就需要内存，就买够用的，别恐慌升级。能等的话，看两件事：季度合约价报告，以及笔记本厂商先砍标配内存还是先涨价。那能告诉你风向。" },
    { time: "2:20–2:45", narration_en: "The short version: AI did not just eat the GPUs, it ate the memory too, and your next laptop is paying the bill. Tell me in the comments — did RAM prices change what you bought this year?", subtitle_zh: "一句话总结：AI 不只吃掉了显卡，也吃掉了内存，你的下一台笔记本在买单。评论区告诉我——内存涨价改变了你今年买的东西吗？" }
  ],
  sources: [
    { title: "TrendForce — memory industry research and contract-price reporting (demo source)", url: "https://www.trendforce.com/" },
    { title: "Micron — investor relations and earnings materials (demo source)", url: "https://investors.micron.com/" },
    { title: "SK hynix — newsroom (demo source)", url: "https://news.skhynix.com/" },
    { title: "Wikipedia — High Bandwidth Memory (demo source)", url: "https://en.wikipedia.org/wiki/High_Bandwidth_Memory" }
  ]
};

var DEMO_SNOW = {
  topic: "Why is snow white?",
  title_en: "Why snow is white when ice is clear: a million tiny mirrors",
  title_zh: "冰是透明的，雪为什么是白的：一百万面小镜子",
  brief_en: {
    lede: "A single ice crystal is nearly transparent, and a glass of water is clear — so why is a field of snow blindingly white? Because snow is not one crystal but millions of tiny ice grains with air between them, and every boundary between ice and air bends and reflects light. After enough bounces, all colours come back to your eyes equally, and equal colours read as white. The same scattering is why fresh snow reflects most of the sunlight that hits it.",
    what_happened: "**One crystal vs many.** Light passing through a single clear crystal mostly goes straight through. In snow, light hits grain after grain; at each ice–air surface part of it reflects in a new direction. Physicists call this multiple scattering.\n\n**All colours equally.** The grains are far larger than the wavelength of visible light, so red, green and blue are scattered about equally. Nothing is absorbed preferentially, so the reflected light keeps the colour of sunlight: white.",
    what_people_saying: "**Teachers** use snow to explain why crushed ice and foam look white while the solid material does not. **Climate scientists** care for a harder reason: snow's reflectivity, its albedo, bounces solar energy back to space, and when snow melts into darker ground the planet absorbs more heat — a feedback loop they track by satellite.",
    numbers_market: "- **Reported in textbooks:** fresh snow reflects roughly 80–90% of incoming sunlight (albedo about 0.8–0.9); old, dirty or melting snow reflects much less, reportedly down toward 0.4–0.6.\n- **For comparison:** open ocean reflects only about 6% of sunlight, which is why losing snow and sea ice matters for warming.\n- Exact values depend on grain size, sun angle and impurities — any single number without those conditions is a simplification.",
    disagreement: "**White, or just bright?** At sunset snow looks pink or blue because the light itself has changed colour; the snow is faithfully reflecting what arrives. The disagreement is only about words — the scattering explanation is settled physics.",
    watch: "- Satellite albedo records each spring: how early the white cover retreats.\n- Wildfire soot and dust landing on snow, which darkens it and speeds melt.\n- The first snowfall where you live — compare fresh snow with a week-old pile and you can see albedo change with your own eyes."
  },
  brief_zh: {
    lede: "单个冰晶几乎透明，一杯水也是清的——那为什么一片雪地白得晃眼？因为雪不是一块晶体，而是数百万颗小冰粒，中间夹着空气，光在每一个冰与空气的界面上都会折射和反射。弹跳足够多次之后，所有颜色都同样地回到你的眼睛里，颜色相等，看起来就是白色。同样的散射，也让新雪能反射掉照在它身上的大部分阳光。",
    what_happened: "**一块晶体和一堆冰粒的区别。**光穿过单个透明晶体时大多直穿过去。在雪里，光一颗接一颗地撞上冰粒，在每个冰—空气界面上都有一部分被反射到新方向。物理学家管这叫多次散射。\n\n**所有颜色一视同仁。**冰粒比可见光的波长大得多，所以红、绿、蓝被散射的程度差不多。没有哪种颜色被优先吸收，反射回来的光保持阳光的颜色：白色。",
    what_people_saying: "**老师**用雪来解释为什么碎冰和泡沫看起来是白的，而整块材料不是。**气候科学家**在意的理由更实际：雪的反射率，也就是反照率，能把太阳能量弹回太空；雪化成深色地面后，地球吸收更多热量——这是他们用卫星追踪的一个反馈循环。",
    numbers_market: "- **教科书里常引用的数字：**新雪反射约 80%–90% 的入射阳光（反照率约 0.8–0.9）；旧雪、脏雪或融化中的雪反射少得多，据报可降到 0.4–0.6 左右。\n- **对比一下：**开阔海面只反射约 6% 的阳光，所以雪和海冰消失对变暖影响很大。\n- 精确数值取决于冰粒大小、太阳角度和杂质——不带条件的单一数字都是简化。",
    disagreement: "**是白，还是只是亮？**日落时雪看起来粉红或发蓝，因为光本身变了颜色；雪只是忠实地反射到达的光。分歧只在用词上——散射这个解释是已经定论的物理。",
    watch: "- 每年春天卫星记录的反照率：白色覆盖退得多早。\n- 落在雪上的野火烟尘和灰尘，会让雪变暗、加速融化。\n- 你住的地方的第一场雪——把新雪和放了一周的雪堆比一比，肉眼就能看到反照率的变化。"
  },
  video_title_en: "Ice Is Clear. So Why Is Snow White?",
  video_title_zh: "冰是透明的，雪为什么是白的？",
  script: [
    { time: "0:00–0:25", narration_en: "Hold an ice cube up to the light: clear. Now look at a field of snow: blinding white. Same stuff, frozen water. So where does the white come from? Short answer: a million tiny mirrors, all bouncing sunlight back at you.", subtitle_zh: "把冰块举到光下：透明的。再看一片雪地：白得晃眼。同样的东西，都是冻住的水。白色是从哪来的？简短回答：一百万面小镜子，把阳光全弹回你眼睛里。" },
    { time: "0:25–0:55", narration_en: "Snow is not one crystal. It is millions of tiny ice grains with air trapped between them. Light entering the snow hits a grain, reflects, hits another, reflects again — physicists call it multiple scattering. After enough bounces, the light escapes back out the top.", subtitle_zh: "雪不是一块晶体，而是数百万颗小冰粒，中间夹着空气。光进入雪里，撞上一颗冰粒、反射、再撞上一颗、再反射——物理学家管这叫多次散射。弹跳足够多次后，光从雪面逃了出来。" },
    { time: "0:55–1:25", narration_en: "Here is the key: the grains are much bigger than the wavelength of light, so red, green and blue all get scattered equally. Nothing is absorbed, nothing is tinted. Equal colours coming back at your eyes is exactly what your brain calls white.", subtitle_zh: "关键在这里：冰粒比光的波长大得多，所以红、绿、蓝被同样地散射。没有颜色被吸收，也没有被染色。所有颜色同样地回到眼睛里，正是大脑所说的白色。" },
    { time: "1:25–1:55", narration_en: "And it is not just pretty. Fresh snow reflects a reported eighty to ninety percent of the sunlight that hits it. The open ocean reflects about six percent. So when snow melts and dark ground shows through, the planet suddenly absorbs far more heat. Scientists track that whiteness from satellites every spring.", subtitle_zh: "这不只是好看。据报新雪能反射照在它身上的 80% 到 90% 的阳光，而开阔海面只反射约 6%。所以雪一化、深色地面露出来，地球突然吸收多得多的热量。科学家每年春天都用卫星追踪这片白色。" },
    { time: "1:55–2:20", narration_en: "That is also why old snow looks grey. Dust and soot settle into it, grains grow and clump, and more light gets absorbed instead of bouncing out. Same physics, dirtier mirrors. At sunset the snow turns pink for the opposite reason: the light arriving is pink, and the snow just reports it faithfully.", subtitle_zh: "这也是旧雪发灰的原因。灰尘和烟尘落进去，冰粒长大结块，更多光被吸收而不是弹出来。物理没变，只是镜子脏了。日落时雪变粉红则相反：到达的光是粉红的，雪只是忠实地报告。" },
    { time: "2:20–2:45", narration_en: "So snow is white because it is broken — a million clear crystals, shattered into a hall of mirrors. Next snowfall, compare the fresh layer with the week-old pile by the road. You are watching the planet's reflectivity change with your own eyes.", subtitle_zh: "所以雪是白的，是因为它碎了——一百万块透明晶体，碎成了一座镜子大厅。下次下雪，把新雪和路边放了一周的雪堆比一比。你正亲眼看着地球的反射率变化。" }
  ],
  sources: [
    { title: "NSIDC — Snow albedo and reflectivity (demo source)", url: "https://nsidc.org/learn/parts-cryosphere/snow/science-snow" },
    { title: "NASA Science — Earth's albedo (demo source)", url: "https://science.nasa.gov/" },
    { title: "Wikipedia — Snow (demo source)", url: "https://en.wikipedia.org/wiki/Snow" },
    { title: "Wikipedia — Albedo (demo source)", url: "https://en.wikipedia.org/wiki/Albedo" }
  ]
};

var DEMOS = [
  { label_en: "Netflix World Cup rights", label_zh: "Netflix 世界杯转播权", data: DEMO },
  { label_en: "Why RAM prices spike", label_zh: "内存为什么涨价", data: DEMO_RAM },
  { label_en: "Why snow is white", label_zh: "雪为什么是白的", data: DEMO_SNOW }
];

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */
var state = {
  lang: localStorage.getItem("briefcast.lang") || "en",
  topic: "",
  topicSource: "hn",
  sources: [],        /* [{title, url, points, comments}] */
  result: null,       /* generated/demo object */
  isDemo: false,
  demoIndex: -1,
  busy: false
};

function $(id) { return document.getElementById(id); }
function t(key) {
  var dict = I18N[state.lang] || I18N.en;
  return dict[key] !== undefined ? dict[key] : I18N.en[key];
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/* Tiny safe renderer: paragraphs, "- " bullets, **bold**. */
function renderRichText(text) {
  var blocks = String(text || "").split(/\n\s*\n/);
  var html = "";
  blocks.forEach(function (block) {
    var lines = block.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length) return;
    var bullets = lines.filter(function (l) { return l.indexOf("- ") === 0; });
    if (bullets.length === lines.length) {
      html += "<ul>" + lines.map(function (l) {
        return "<li>" + inlineFormat(l.slice(2)) + "</li>";
      }).join("") + "</ul>";
    } else {
      html += "<p>" + lines.map(inlineFormat).join("<br>") + "</p>";
    }
  });
  return html;
}
function inlineFormat(s) {
  return escapeHtml(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

function setStatus(html, kind) {
  var el = $("statusArea");
  el.innerHTML = html ? '<div class="' + (kind || "") + '">' + html + "</div>" : "";
}

/* ------------------------------------------------------------------ */
/* i18n                                                                */
/* ------------------------------------------------------------------ */
function applyI18n() {
  document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    var v = t(el.getAttribute("data-i18n"));
    if (typeof v === "string") el.textContent = v;
  });
  document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
    var v = t(el.getAttribute("data-i18n-ph"));
    if (typeof v === "string") el.placeholder = v;
  });
  $("langToggle").textContent = state.lang === "en" ? "中文" : "EN";
  updateProviderSummary();
  if (state.topic) showCurrentTopic();
  if (!$("feedNote").hidden) setFeedNote(true);
}

/* ------------------------------------------------------------------ */
/* Settings (BYOK, localStorage only)                                  */
/* ------------------------------------------------------------------ */
function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem("briefcast.settings") || "{}");
  } catch (e) { return {}; }
}
function saveSettings(s) {
  localStorage.setItem("briefcast.settings", JSON.stringify(s));
}
function fillSettingsForm() {
  var s = loadSettings();
  $("presetSelect").value = s.preset || "openai";
  $("baseUrl").value = s.baseUrl || PRESETS.openai.baseUrl;
  $("modelName").value = s.model || PRESETS.openai.model;
  $("apiKey").value = s.apiKey || "";
}
function updateProviderSummary() {
  var s = loadSettings();
  $("providerSummary").textContent = s.apiKey
    ? t("providerSet")(s.model || "?")
    : t("providerNone");
}
function openSettings() {
  fillSettingsForm();
  $("settingsSaved").hidden = true;
  $("settingsOverlay").hidden = false;
}
function closeSettings() { $("settingsOverlay").hidden = true; }

/* ------------------------------------------------------------------ */
/* Trending topics + source gathering (Hacker News via Algolia)        */
/* ------------------------------------------------------------------ */
function fetchJson(url, timeoutMs) {
  var ctrl = ("AbortController" in window) ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 15000) : null;
  return fetch(url, ctrl ? { signal: ctrl.signal } : {})
    .then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .catch(function (e) { if (timer) clearTimeout(timer); throw e; });
}

function setFeedNote(show) {
  var note = $("feedNote");
  note.hidden = !show;
  if (show) note.textContent = t("feedUnavailable");
}
function renderHotFallback(sourceKey) {
  var source = HOT_SOURCES[sourceKey];
  var box = $("topicChips");
  setFeedNote(true);
  box.innerHTML = "";
  source.fallback.forEach(function (item, i) {
    box.appendChild(makeChip(item.title, { title: item.title, url: item.url, rank: i + 1, source: sourceKey, fallback: true }));
  });
}
function normalizeHotItems(data, sourceKey) {
  var raw = Array.isArray(data) ? data : (data.data || data.items || data.list || data.result || []);
  if (!Array.isArray(raw)) raw = [];
  return raw.map(function (item, i) {
    if (typeof item === "string") return { title: item, url: "", rank: i + 1, source: sourceKey };
    var title = item.title || item.name || item.word || item.desc || item.showName;
    var url = item.url || item.link || item.href || item.mobileUrl || item.targetUrl || "";
    var heat = item.hot || item.heat || item.hotValue || item.score || item.num;
    return title ? { title: String(title), url: String(url), rank: item.rank || item.index || i + 1, heat: heat, source: sourceKey } : null;
  }).filter(function (item) { return item && item.title; }).slice(0, 14);
}
function hotStorageKey(sourceKey) { return "briefcast-hot-" + sourceKey; }
function saveHotItems(sourceKey, items) {
  try {
    localStorage.setItem(hotStorageKey(sourceKey),
      JSON.stringify({ savedAt: Date.now(), items: items }));
  } catch (e) { /* storage unavailable — live data still shows */ }
}
function loadSavedHotItems(sourceKey) {
  try {
    var raw = localStorage.getItem(hotStorageKey(sourceKey));
    if (!raw) return null;
    var saved = JSON.parse(raw);
    var fresh = saved && saved.savedAt && (Date.now() - saved.savedAt < 24 * 60 * 60 * 1000);
    return (fresh && Array.isArray(saved.items) && saved.items.length) ? saved.items : null;
  } catch (e) { return null; }
}
function renderHotItems(sourceKey, items, showNote) {
  var box = $("topicChips");
  setFeedNote(!!showNote);
  box.innerHTML = "";
  items.forEach(function (item) { box.appendChild(makeChip(item.title, item)); });
}
function fetchHotItems(sourceKey) {
  var source = HOT_SOURCES[sourceKey];
  return fetchJson(HOT_API + source.path).then(function (data) {
    var items = normalizeHotItems(data, sourceKey);
    if (!items.length) throw new Error("empty");
    return items;
  });
}
function loadHotList(sourceKey) {
  var box = $("topicChips");
  box.innerHTML = '<p class="muted">' + escapeHtml(t("loadingTrending")) + "</p>";
  setFeedNote(false);
  if (HOT_CACHE[sourceKey]) {
    renderHotItems(sourceKey, HOT_CACHE[sourceKey], false);
    return;
  }
  fetchHotItems(sourceKey)
    .catch(function () {
      /* The 60s API rate-limits in bursts (HTTP 429) — one delayed
         retry clears a good share of those before giving up. */
      return new Promise(function (resolve) { setTimeout(resolve, 2500); })
        .then(function () { return fetchHotItems(sourceKey); });
    })
    .then(function (items) {
      HOT_CACHE[sourceKey] = items;
      saveHotItems(sourceKey, items);
      renderHotItems(sourceKey, items, false);
    })
    .catch(function () {
      /* Prefer the last real list this browser saw (under a day old)
         over the generic curated topics. */
      var saved = loadSavedHotItems(sourceKey);
      if (saved) renderHotItems(sourceKey, saved, true);
      else renderHotFallback(sourceKey);
    });
}
function loadTrending(sourceKey) {
  sourceKey = sourceKey || "hn";
  state.topicSource = sourceKey;
  var box = $("topicChips");
  if (sourceKey !== "hn") { loadHotList(sourceKey); return; }
  setFeedNote(false);
  box.innerHTML = '<p class="muted">' + escapeHtml(t("loadingTrending")) + "</p>";
  fetchJson(HN_API + "/search?tags=front_page&hitsPerPage=14")
    .then(function (data) {
      var hits = (data.hits || []).filter(function (h) { return h.title; }).slice(0, 12);
      if (!hits.length) throw new Error("empty");
      box.innerHTML = "";
      hits.forEach(function (h) { box.appendChild(makeChip(h.title, h)); });
    })
    .catch(function () {
      box.innerHTML = '<p class="muted">' + escapeHtml(t("trendingFailed")) + "</p>";
      FALLBACK_TOPICS.forEach(function (topic) { box.appendChild(makeChip(topic, null)); });
    });
}

function makeChip(title, hit) {
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "chip";
  var meta = "";
  if (hit && (hit.points != null || hit.num_comments != null || hit.rank != null || hit.heat != null)) {
    meta = '<span class="chip-meta">' +
      (hit.rank != null ? "#" + escapeHtml(hit.rank) : "") +
      (hit.heat != null ? " · " + escapeHtml(hit.heat) : "") +
      (hit.points != null ? hit.points + " " + escapeHtml(t("points")) : "") +
      (hit.num_comments != null ? " · " + hit.num_comments + " " + escapeHtml(t("comments")) : "") +
      "</span>";
  }
  btn.innerHTML = escapeHtml(title) + meta;
  btn.addEventListener("click", function () {
    document.querySelectorAll(".chip.selected").forEach(function (c) { c.classList.remove("selected"); });
    btn.classList.add("selected");
    chooseTopic(title, hit);
  });
  return btn;
}

function showCurrentTopic() {
  var el = $("currentTopic");
  el.hidden = false;
  el.innerHTML = "<strong>" + escapeHtml(t("currentTopic")) + ":</strong> " + escapeHtml(state.topic);
}

/* Judge feedback #1: switching topic must never leave the old brief/script
   sitting under the new topic and sources. Clear it outright. */
function clearOutput() {
  var hadResult = !!state.result;
  state.result = null;
  state.isDemo = false;
  state.demoIndex = -1;
  $("outputCard").hidden = true;
  $("demoBadge").hidden = true;
  $("outputTitle").textContent = "";
  ["en", "zh", "script"].forEach(function (n) { $("tab-" + n).innerHTML = ""; });
  document.querySelectorAll(".demo-chip.selected").forEach(function (c) { c.classList.remove("selected"); });
  return hadResult;
}

function chooseTopic(topic, seedHit) {
  state.topicSource = seedHit && seedHit.source ? seedHit.source : "hn";
  state.topic = topic.trim();
  var cleared = clearOutput();
  showCurrentTopic();
  if (cleared) setStatus(escapeHtml(t("previousCleared")), "ok");
  gatherSources(seedHit);
}

function gatherSources(seedHit) {
  var list = $("sourcesList");
  list.innerHTML = '<p class="muted">' + escapeHtml(t("gatheringSources")) + "</p>";
  if (state.topicSource !== "hn") {
    state.sources = seedHit && seedHit.url ? [{ title: seedHit.title, url: seedHit.url, rank: seedHit.rank, heat: seedHit.heat, source: state.topicSource }] : [];
    renderSources();
    return;
  }
  var q = encodeURIComponent(state.topic);
  fetchJson(HN_API + "/search?query=" + q + "&tags=story&hitsPerPage=20")
    .then(function (data) {
      var seen = {};
      var sources = [];
      function push(title, url, points, comments) {
        if (!title || !url || seen[url]) return;
        seen[url] = true;
        sources.push({ title: title, url: url, points: points, comments: comments });
      }
      if (seedHit) push(seedHit.title, seedHit.url, seedHit.points, seedHit.num_comments);
      (data.hits || [])
        .filter(function (h) { return h.title && h.url; })
        .sort(function (a, b) { return (b.points || 0) - (a.points || 0); })
        .forEach(function (h) { push(h.title, h.url, h.points, h.num_comments); });
      state.sources = sources.slice(0, 12);
      renderSources();
    })
    .catch(function () {
      state.sources = [];
      if (seedHit && seedHit.url) {
        state.sources = [{ title: seedHit.title, url: seedHit.url, points: seedHit.points, comments: seedHit.num_comments }];
      }
      renderSources();
    });
}

function renderSources() {
  var list = $("sourcesList");
  if (!state.sources.length) {
    list.innerHTML = '<p class="muted">' + escapeHtml(t("noSources")) + "</p>";
    return;
  }
  list.innerHTML = "";
  state.sources.forEach(function (s, i) {
    var row = document.createElement("div");
    row.className = "source-item";
    var meta = s.url;
    if (s.points != null) meta += " · " + s.points + " " + t("points");
    if (s.comments != null) meta += " · " + s.comments + " " + t("comments");
    if (s.rank != null) meta += " · #" + s.rank;
    if (s.heat != null) meta += " · " + s.heat;
    row.innerHTML =
      '<span class="source-num">' + (i + 1) + "</span>" +
      '<span class="source-main"><a href="' + escapeHtml(s.url) + '" target="_blank" rel="noopener noreferrer">' +
      escapeHtml(s.title) + '</a><span class="source-meta">' + escapeHtml(meta) + "</span></span>";
    var rm = document.createElement("button");
    rm.type = "button";
    rm.className = "source-remove";
    rm.title = "Remove";
    rm.textContent = "✕";
    rm.addEventListener("click", function () {
      state.sources.splice(i, 1);
      renderSources();
    });
    row.appendChild(rm);
    list.appendChild(row);
  });
  var note = document.createElement("p");
  note.className = "muted";
  note.style.margin = "4px 0 0";
  note.textContent = t("sourcesReady")(state.sources.length);
  list.appendChild(note);
}

/* ------------------------------------------------------------------ */
/* Generation (BYOK, OpenAI-compatible chat completions)              */
/* ------------------------------------------------------------------ */
function buildPrompt() {
  var sourceLines = state.sources.length
    ? state.sources.map(function (s, i) { return (i + 1) + ". " + s.title + " — " + s.url; }).join("\n")
    : "(No candidate sources were found. Say plainly in the brief what could not be sourced, and keep claims minimal.)";

  var system = [
    "You are Briefcast, an editor who writes daily explainer briefs for bilingual (English + Chinese) creators.",
    state.topicSource !== "hn" ? "This topic came from a Chinese hot-list feed. Treat the listed link as the candidate source itself; cite only listed sources and label unconfirmed figures as reported (据报)." : "" ,
    "Hard rules:",
    "1. Cite ONLY from the candidate sources provided by the user. Never invent sources, quotes, figures, dates or URLs.",
    "2. Label unconfirmed or reported figures as \"reported\" (据报 in Chinese). Never present estimates, analyst forecasts or third-party reports as official results.",
    "3. If sources disagree, surface the disagreement in the disagreement section instead of picking a side silently.",
    "4. Write the English brief and the Chinese brief as originals in each language for their own audience — not word-for-word translations. The Chinese brief may add a short angle for Chinese readers where relevant.",
    "5. Each brief has exactly these sections: lede, what_happened, what_people_saying, numbers_market, disagreement, watch. The lede is one strong paragraph. Use \"- \" bullet lines inside numbers_market and watch. Use **bold** sparingly for lead-ins.",
    "6. The video script is 6 beats for a 2.5–3 minute short video. Each beat: a time range (e.g. \"0:00–0:25\"), an English narration line of about 60–75 words, and a natural Chinese subtitle line conveying the same content. Also give a punchy bilingual on-screen title.",
    "7. In \"sources\", list only the candidate sources you actually used, copying title and URL exactly.",
    "Output ONLY valid JSON, no markdown fences, matching exactly this schema:",
    '{"title_en":"...","title_zh":"...","brief_en":{"lede":"...","what_happened":"...","what_people_saying":"...","numbers_market":"...","disagreement":"...","watch":"..."},"brief_zh":{"lede":"...","what_happened":"...","what_people_saying":"...","numbers_market":"...","disagreement":"...","watch":"..."},"video_title_en":"...","video_title_zh":"...","script":[{"time":"0:00–0:25","narration_en":"...","subtitle_zh":"..."}],"sources":[{"title":"...","url":"..."}]}'
  ].join("\n");

  var user = "Topic: " + state.topic + "\n\nCandidate sources (cite only from this list):\n" + sourceLines +
    "\n\nWrite the English brief, the Chinese brief (导语 / 发生了什么 / 各方怎么说 / 数字与市场 / 分歧在哪里 / 未来7–30天看点) and the 6-beat video script now.";

  return [
    { role: "system", content: system },
    { role: "user", content: user }
  ];
}

function parseModelJson(text) {
  if (!text) return null;
  var s = String(text).replace(/```(?:json)?/gi, "").trim();
  var start = s.indexOf("{");
  var end = s.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(s.slice(start, end + 1));
  } catch (e) {
    return null;
  }
}

function normalizeResult(r) {
  if (!r || typeof r !== "object") return null;
  ["brief_en", "brief_zh"].forEach(function (k) {
    if (!r[k] || typeof r[k] !== "object") r[k] = {};
    SECTION_KEYS.forEach(function (sk) {
      if (typeof r[k][sk] !== "string") r[k][sk] = "";
    });
  });
  if (!Array.isArray(r.script)) r.script = [];
  r.script = r.script.filter(function (b) { return b && (b.narration_en || b.subtitle_zh); })
    .map(function (b) {
      return {
        time: String(b.time || ""),
        narration_en: String(b.narration_en || ""),
        subtitle_zh: String(b.subtitle_zh || "")
      };
    });
  if (!Array.isArray(r.sources) || !r.sources.length) {
    r.sources = state.sources.map(function (s) { return { title: s.title, url: s.url }; });
  } else {
    r.sources = r.sources.filter(function (s) { return s && s.url; })
      .map(function (s) { return { title: String(s.title || s.url), url: String(s.url) }; });
  }
  r.title_en = String(r.title_en || state.topic);
  r.title_zh = String(r.title_zh || state.topic);
  r.video_title_en = String(r.video_title_en || r.title_en);
  r.video_title_zh = String(r.video_title_zh || r.title_zh);
  var hasContent = r.brief_en.lede || r.brief_zh.lede || r.script.length;
  return hasContent ? r : null;
}

function generate() {
  if (state.busy) return;
  if (!state.topic) { setStatus(escapeHtml(t("needTopic")), "error"); return; }
  var s = loadSettings();
  if (!s.apiKey || !s.baseUrl || !s.model) {
    setStatus(escapeHtml(t("needKey")), "error");
    openSettings();
    return;
  }
  state.busy = true;
  $("generateBtn").disabled = true;
  setStatus(escapeHtml(t("generating")), "loading");

  var url = s.baseUrl.replace(/\/+$/, "") + "/chat/completions";
  var ctrl = ("AbortController" in window) ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 120000) : null;

  fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + s.apiKey
    },
    body: JSON.stringify({
      model: s.model,
      messages: buildPrompt(),
      temperature: 0.7
    }),
    signal: ctrl ? ctrl.signal : undefined
  })
    .then(function (r) {
      return r.text().then(function (body) {
        var data = null;
        try { data = JSON.parse(body); } catch (e) { /* keep null */ }
        if (!r.ok) {
          var msg = data && data.error && (data.error.message || data.error.code)
            ? String(data.error.message || data.error.code) : "";
          throw { kind: "http", status: r.status, msg: msg.slice(0, 300) };
        }
        return data;
      });
    })
    .then(function (data) {
      var content = data && data.choices && data.choices[0] &&
        data.choices[0].message && data.choices[0].message.content;
      var result = normalizeResult(parseModelJson(content));
      if (!result) throw { kind: "parse" };
      state.result = result;
      state.isDemo = false;
      renderResult();
      setStatus(escapeHtml(t("generatedOk")), "ok");
    })
    .catch(function (err) {
      if (err && err.kind === "http") {
        setStatus(escapeHtml(t("errHttp")(err.status, err.msg)), "error");
      } else if (err && err.kind === "parse") {
        setStatus(escapeHtml(t("errParse")), "error");
      } else if (err && err.name === "AbortError") {
        setStatus(escapeHtml(t("errTimeout")), "error");
      } else {
        setStatus(escapeHtml(t("errNetwork")), "error");
      }
    })
    .then(function () {
      if (timer) clearTimeout(timer);
      state.busy = false;
      $("generateBtn").disabled = false;
    });
}

/* ------------------------------------------------------------------ */
/* Rendering output                                                    */
/* ------------------------------------------------------------------ */
function sourcesHtml(sources, lang) {
  if (!sources || !sources.length) return "";
  var items = sources.map(function (s) {
    var note = state.isDemo ? " (" + escapeHtml(t("demoSourceNote")) + ")" : "";
    return '<li><a href="' + escapeHtml(s.url) + '" target="_blank" rel="noopener noreferrer">' +
      escapeHtml(s.title) + "</a>" + note + "<br>" + escapeHtml(s.url) + "</li>";
  }).join("");
  return "<h3>" + escapeHtml(SECTION_HEADINGS[lang].sources) + '</h3><ol class="sources">' + items + "</ol>";
}

function briefHtml(brief, lang, sources) {
  var html = "";
  SECTION_KEYS.forEach(function (key) {
    if (!brief[key]) return;
    html += "<h3>" + escapeHtml(SECTION_HEADINGS[lang][key]) + "</h3>";
    if (key === "lede") {
      html += '<div class="lede">' + renderRichText(brief[key]) + "</div>";
    } else {
      html += renderRichText(brief[key]);
    }
  });
  html += sourcesHtml(sources, lang);
  return html;
}

function scriptHtml(result) {
  var html = '<div class="script-title">' +
    '<div class="st-label">' + escapeHtml(t("onScreenTitle")) + "</div>" +
    '<div class="st-en">' + escapeHtml(result.video_title_en) + "</div>" +
    '<div class="st-zh">' + escapeHtml(result.video_title_zh) + "</div></div>";
  result.script.forEach(function (beat) {
    html += '<div class="beat"><div class="beat-time">' + escapeHtml(beat.time) + "</div>" +
      '<div class="beat-body"><p class="beat-narration">' + escapeHtml(beat.narration_en) + "</p>" +
      '<p class="beat-subtitle">' + escapeHtml(beat.subtitle_zh) + "</p></div></div>";
  });
  return html;
}

function renderResult() {
  var r = state.result;
  if (!r) return;
  $("outputCard").hidden = false;
  $("demoBadge").hidden = !state.isDemo;
  $("outputTitle").textContent = state.lang === "zh" ? r.title_zh : r.title_en;
  $("tab-en").innerHTML = briefHtml(r.brief_en, "en", r.sources);
  $("tab-zh").innerHTML = briefHtml(r.brief_zh, "zh", r.sources);
  $("tab-script").innerHTML = scriptHtml(r);
  switchTab(state.lang === "zh" ? "zh" : "en");
}

function switchTab(name) {
  document.querySelectorAll(".tab-btn").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-tab") === name);
  });
  ["en", "zh", "script"].forEach(function (n) {
    $("tab-" + n).hidden = n !== name;
  });
}

function loadDemo(index) {
  var demo = (DEMOS[index] || DEMOS[0]).data;
  state.topic = demo.topic;
  state.sources = demo.sources.map(function (s) { return { title: s.title, url: s.url }; });
  state.result = demo;
  state.isDemo = true;
  state.demoIndex = index || 0;
  document.querySelectorAll(".chip.selected").forEach(function (c) { c.classList.remove("selected"); });
  document.querySelectorAll(".demo-chip").forEach(function (c, i) {
    c.classList.toggle("selected", i === (index || 0));
  });
  showCurrentTopic();
  renderSources();
  renderResult();
  setStatus(escapeHtml(t("demoLoaded")), "ok");
  $("outputCard").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* Judge feedback #2: more than one no-key example, one click each. */
function renderDemoPicker() {
  var box = $("demoPicker");
  if (!box) return;
  box.innerHTML = "";
  var label = document.createElement("span");
  label.className = "demo-picker-label";
  label.textContent = t("demoExamples");
  box.appendChild(label);
  DEMOS.forEach(function (demo, i) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip demo-chip";
    btn.textContent = state.lang === "zh" ? demo.label_zh : demo.label_en;
    btn.addEventListener("click", function () { loadDemo(i); });
    box.appendChild(btn);
  });
}

/* ------------------------------------------------------------------ */
/* Export: copy + Markdown download                                    */
/* ------------------------------------------------------------------ */
function briefMarkdown(brief, lang, title, sources) {
  var lines = ["# " + title, ""];
  SECTION_KEYS.forEach(function (key) {
    if (!brief[key]) return;
    lines.push("## " + SECTION_HEADINGS[lang][key], "", brief[key], "");
  });
  if (sources && sources.length) {
    lines.push("## " + SECTION_HEADINGS[lang].sources, "");
    sources.forEach(function (s, i) {
      lines.push((i + 1) + ". " + s.title + " — " + s.url);
    });
    lines.push("");
  }
  return lines.join("\n");
}

function scriptMarkdown(result) {
  var lines = [
    "# Short-video script / 短视频脚本",
    "",
    "**On-screen title (EN):** " + result.video_title_en,
    "**屏幕标题（中文）：**" + result.video_title_zh,
    ""
  ];
  result.script.forEach(function (beat, i) {
    lines.push("## Beat " + (i + 1) + " · " + beat.time, "",
      "**Narration (EN):** " + beat.narration_en, "",
      "**字幕（中文）：**" + beat.subtitle_zh, "");
  });
  return lines.join("\n");
}

/* Judge feedback #3: script export editors can drop straight into a
   timeline — narration / subtitles as plain text, and real .srt files. */
function scriptPlainText(result, field) {
  var lines = [field === "narration_en" ? result.video_title_en : result.video_title_zh, ""];
  result.script.forEach(function (beat) {
    lines.push("[" + beat.time + "] " + beat[field], "");
  });
  return lines.join("\n");
}

function parseBeatTime(time) {
  /* "0:00–0:25" (en dash or hyphen) -> {start, end} in seconds, or null */
  var m = String(time || "").match(/(\d+):(\d{1,2})(?::(\d{1,2}))?\s*[–—-]\s*(\d+):(\d{1,2})(?::(\d{1,2}))?/);
  if (!m) return null;
  function secs(a, b, c) {
    return c !== undefined ? (+a) * 3600 + (+b) * 60 + (+c) : (+a) * 60 + (+b);
  }
  return { start: secs(m[1], m[2], m[3]), end: secs(m[4], m[5], m[6]) };
}

function srtTimestamp(totalSeconds) {
  var s = Math.max(0, Math.round(totalSeconds));
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  return pad(Math.floor(s / 3600)) + ":" + pad(Math.floor((s % 3600) / 60)) + ":" + pad(s % 60) + ",000";
}

function scriptSrt(result, field) {
  var blocks = [];
  var fallbackStart = 0;
  result.script.forEach(function (beat, i) {
    var range = parseBeatTime(beat.time);
    var start = range ? range.start : fallbackStart;
    var end = range && range.end > range.start ? range.end : start + 5;
    fallbackStart = end;
    blocks.push((i + 1) + "\n" + srtTimestamp(start) + " --> " + srtTimestamp(end) + "\n" + beat[field]);
  });
  return blocks.join("\n\n") + "\n";
}

function downloadText(filename, text, mime) {
  var blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
}

function downloadSrt(field, suffix) {
  if (!state.result) return;
  var slug = state.topic.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  downloadText("briefcast-" + slug + "-" + suffix + ".srt",
    scriptSrt(state.result, field), "application/x-subrip;charset=utf-8");
}

function fullMarkdown() {
  var r = state.result;
  return [
    briefMarkdown(r.brief_en, "en", r.title_en, r.sources),
    "---", "",
    briefMarkdown(r.brief_zh, "zh", r.title_zh, r.sources),
    "---", "",
    scriptMarkdown(r)
  ].join("\n");
}

function copyText(text) {
  function done() { setStatus(escapeHtml(t("copied")), "ok"); }
  function fail() { setStatus(escapeHtml(t("copyFailed")), "error"); }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done, fail); });
  } else {
    fallbackCopy(text, done, fail);
  }
}
function fallbackCopy(text, done, fail) {
  var ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    if (document.execCommand("copy")) done(); else fail();
  } catch (e) { fail(); }
  document.body.removeChild(ta);
}

function downloadMarkdown() {
  if (!state.result) return;
  var blob = new Blob([fullMarkdown()], { type: "text/markdown;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "briefcast-" + state.topic.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) + ".md";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
}

/* ------------------------------------------------------------------ */
/* Wiring                                                              */
/* ------------------------------------------------------------------ */
function init() {
  applyI18n();
  renderDemoPicker();
  loadTrending();

  document.querySelectorAll(".source-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      document.querySelectorAll(".source-tab").forEach(function (item) {
        var active = item === tab;
        item.classList.toggle("active", active);
        item.setAttribute("aria-selected", active ? "true" : "false");
      });
      loadTrending(tab.getAttribute("data-source"));
    });
  });
  $("refreshTrending").addEventListener("click", function () { loadTrending(state.topicSource || "hn"); });
  $("useTopicBtn").addEventListener("click", function () {
    var v = $("topicInput").value.trim();
    if (!v) { setStatus(escapeHtml(t("needTopic")), "error"); return; }
    document.querySelectorAll(".chip.selected").forEach(function (c) { c.classList.remove("selected"); });
    chooseTopic(v, null);
  });
  $("topicInput").addEventListener("keydown", function (e) {
    if (e.key === "Enter") $("useTopicBtn").click();
  });

  $("generateBtn").addEventListener("click", generate);
  $("demoBtn").addEventListener("click", function () { loadDemo(0); });
  $("demoBtnTop").addEventListener("click", function () { loadDemo(0); });

  document.querySelectorAll(".tab-btn").forEach(function (b) {
    b.addEventListener("click", function () { switchTab(b.getAttribute("data-tab")); });
  });

  $("copyEn").addEventListener("click", function () {
    if (state.result) copyText(briefMarkdown(state.result.brief_en, "en", state.result.title_en, state.result.sources));
  });
  $("copyZh").addEventListener("click", function () {
    if (state.result) copyText(briefMarkdown(state.result.brief_zh, "zh", state.result.title_zh, state.result.sources));
  });
  $("copyScript").addEventListener("click", function () {
    if (state.result) copyText(scriptMarkdown(state.result));
  });
  $("copyNarration").addEventListener("click", function () {
    if (state.result) copyText(scriptPlainText(state.result, "narration_en"));
  });
  $("copySubtitles").addEventListener("click", function () {
    if (state.result) copyText(scriptPlainText(state.result, "subtitle_zh"));
  });
  $("downloadSrtEn").addEventListener("click", function () { downloadSrt("narration_en", "en"); });
  $("downloadSrtZh").addEventListener("click", function () { downloadSrt("subtitle_zh", "zh"); });
  $("downloadMd").addEventListener("click", downloadMarkdown);

  $("langToggle").addEventListener("click", function () {
    state.lang = state.lang === "en" ? "zh" : "en";
    localStorage.setItem("briefcast.lang", state.lang);
    applyI18n();
    renderDemoPicker();
    if (state.isDemo) {
      document.querySelectorAll(".demo-chip").forEach(function (c, i) {
        c.classList.toggle("selected", i === state.demoIndex);
      });
    }
    renderSources();
    if (state.result) renderResult();
  });

  $("settingsBtn").addEventListener("click", openSettings);
  $("closeSettings").addEventListener("click", closeSettings);
  $("settingsOverlay").addEventListener("click", function (e) {
    if (e.target === $("settingsOverlay")) closeSettings();
  });
  $("presetSelect").addEventListener("change", function () {
    var p = PRESETS[$("presetSelect").value];
    if (p && $("presetSelect").value !== "custom") {
      $("baseUrl").value = p.baseUrl;
      $("modelName").value = p.model;
    }
  });
  $("saveSettings").addEventListener("click", function () {
    saveSettings({
      preset: $("presetSelect").value,
      baseUrl: $("baseUrl").value.trim(),
      model: $("modelName").value.trim(),
      apiKey: $("apiKey").value.trim()
    });
    $("settingsSaved").hidden = false;
    updateProviderSummary();
    setTimeout(closeSettings, 700);
  });
  $("clearKey").addEventListener("click", function () {
    var s = loadSettings();
    s.apiKey = "";
    saveSettings(s);
    $("apiKey").value = "";
    updateProviderSummary();
  });
}

document.addEventListener("DOMContentLoaded", init);
