// Telegram bot name, descriptions and commands (EN default + VI). Used by scripts/tg-setup.mjs and lib/tgsetup.mjs (served at /api/tg-setup via api/tg.js).
export const T = {
  en: {
    name: 'ZeroBots Alpha Radar',
    short: 'Binance Alpha Screener by ZeroBots: /token any coin, Top 6, alerts. News: @BNBAlphaRadar. NFA.',
    desc: 'Alpha Radar scans every Binance Alpha coin and scores it on 20 criteria learned from past big pumps (MYX, COAI, JCT, BTW...).\n\n/top6 today\'s Top 6 potential coins.\n/token SYMBOL 20-criteria check, live price, pump/dump history, holders.\n/criteria how scoring works.\n/alerts coins pumping now and new Futures listings.\n\nResearch only, not financial advice.\nalpharadar.org',
    cmds: [['top6', 'Today\'s Top 6 potential coins'], ['token', 'Look up one coin, e.g. /token MYX'], ['watch', 'Ping me when a coin moves ±20%, e.g. /watch STAR'], ['alert', 'One-time price alert, e.g. /alert STAR >0.05'], ['sub', 'Reports and signal channels'], ['list', 'What I saved'], ['airdrops', 'Upcoming and past Alpha airdrops'], ['alerts', 'Pumping now + new Futures listings'], ['criteria', 'How scoring works'], ['lang', 'Change language'], ['stop', 'Delete everything I saved'], ['help', 'Help']],
  },
  vi: {
    name: 'ZeroBots Alpha Radar',
    short: 'Bộ lọc Binance Alpha của ZeroBots: /token tra coin, Top 6, cảnh báo. Kênh tin: @BNBAlphaRadar. NFA.',
    desc: 'Alpha Radar quét mọi coin Binance Alpha và chấm theo 20 tiêu chí học từ các đợt pump lớn trước đây (MYX, COAI, JCT, BTW...).\n\n/top6 Top 6 coin tiềm năng hôm nay.\n/token MÃ kiểm tra 20 tiêu chí, giá realtime, lịch sử pump/dump, holder.\n/criteria cách chấm điểm.\n/alerts coin đang pump và coin mới lên Futures.\n\nChỉ để nghiên cứu, không phải lời khuyên đầu tư.\nalpharadar.org',
    cmds: [['top6', 'Top 6 coin tiềm năng hôm nay'], ['token', 'Tra cứu một coin, ví dụ /token MYX'], ['watch', 'Nhắn khi coin chạy ±20%, ví dụ /watch STAR'], ['alert', 'Báo giá một lần, ví dụ /alert STAR >0.05'], ['sub', 'Báo cáo và kênh tín hiệu'], ['list', 'Xem mình đã lưu gì'], ['airdrops', 'Airdrop Alpha sắp tới và đã qua'], ['alerts', 'Đang pump + mới lên Futures'], ['criteria', 'Cách chấm điểm'], ['lang', 'Đổi ngôn ngữ'], ['stop', 'Xoá mọi thứ mình đã lưu'], ['help', 'Trợ giúp']],
  },
};
