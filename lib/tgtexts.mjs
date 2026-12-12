// Telegram bot name, descriptions and commands (EN default + VI). Used by scripts/tg-setup.mjs and lib/tgsetup.mjs (served at /api/tg-setup via api/tg.js).
export const T = {
  en: {
    name: 'ZeroBots Alpha Radar',
    short: 'Binance Alpha Screener by ZeroBots: 20 criteria, Top 5, pump/dump history, alerts. Research only, not financial advice.',
    desc: 'Alpha Radar scans every Binance Alpha coin and scores it on 20 criteria learned from past big pumps (MYX, COAI, JCT, BTW...).\n\n/top5 today\'s Top 5 potential coins.\n/token SYMBOL 20-criteria check, live price, pump/dump history, holders.\n/criteria how scoring works.\n/alerts coins pumping now and new Futures listings.\n\nResearch only, not financial advice.\nalpha.zerobots.network',
    cmds: [['token', 'Quick look-up of one coin, e.g. /token MYX'], ['start', 'Start / choose language'], ['top5', 'Today\'s Top 5 potential coins'], ['coin', 'Check one coin, e.g. /coin MYX'], ['criteria', 'How scoring works'], ['airdrops', 'Upcoming and past Alpha airdrops'], ['alerts', 'Pumping now + new Futures listings'], ['lang', 'Change language'], ['help', 'Help']],
  },
  vi: {
    name: 'ZeroBots Alpha Radar',
    short: 'Bộ lọc Binance Alpha của ZeroBots: 20 tiêu chí, Top 5, lịch sử pump/dump, cảnh báo. Không phải lời khuyên đầu tư.',
    desc: 'Alpha Radar quét mọi coin Binance Alpha và chấm theo 20 tiêu chí học từ các đợt pump lớn trước đây (MYX, COAI, JCT, BTW...).\n\n/top5 Top 5 coin tiềm năng hôm nay.\n/token MÃ kiểm tra 20 tiêu chí, giá realtime, lịch sử pump/dump, holder.\n/criteria cách chấm điểm.\n/alerts coin đang pump và coin mới lên Futures.\n\nChỉ để nghiên cứu, không phải lời khuyên đầu tư.\nalpha.zerobots.network',
    cmds: [['token', 'Tra cứu nhanh 1 coin, ví dụ /token MYX'], ['start', 'Bắt đầu / chọn ngôn ngữ'], ['top5', 'Top 5 coin tiềm năng hôm nay'], ['coin', 'Kiểm tra một coin, ví dụ /coin MYX'], ['criteria', 'Cách chấm điểm'], ['airdrops', 'Airdrop Alpha sắp tới và đã qua'], ['alerts', 'Đang pump + mới lên Futures'], ['lang', 'Đổi ngôn ngữ'], ['help', 'Trợ giúp']],
  },
};
