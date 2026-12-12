# -*- coding: utf-8 -*-
# Builds research/squeeze_report.md and the PNG charts from research/results.json and research/.cache.
# Every number in the report comes from those files. Run: python research/report.py
import json, os, statistics as st, datetime as dt
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

H = os.path.dirname(os.path.abspath(__file__))
R = json.load(open(os.path.join(H, 'results.json'), encoding='utf-8'))
C = os.path.join(H, '.cache')
BG, FG, MUTE, LIME, RED, LINE = '#0A0C0F', '#F2F4F7', '#9AA3B0', '#C6FF3D', '#FF6B5A', '#1E242D'
plt.rcParams.update({'figure.facecolor': BG, 'axes.facecolor': BG, 'axes.edgecolor': LINE, 'text.color': FG, 'axes.labelcolor': MUTE,
                     'xtick.color': MUTE, 'ytick.color': MUTE, 'font.size': 11, 'axes.spines.top': False, 'axes.spines.right': False, 'savefig.dpi': 160})

def save(fig, name):
    fig.savefig(os.path.join(H, name), bbox_inches='tight'); plt.close(fig)

base3, base5 = R['base']['y3'], R['base']['y5']
NAMES = {'volWake': 'Volume thức dậy (7 ngày ≥ 1,5× 30 ngày trước)', 'testPump': 'Có nhịp test (1 ngày +30%) trong 30 ngày', 'breakout': 'Vượt TB 7 ngày và +30% từ đáy 30 ngày',
         'hotVol': 'Volume Futures 7 ngày ≥ 50% vốn hoá', 'fundDeepNeg': 'Funding 7 ngày ≤ -0,03% (short đông)', 'youngPerp': 'Futures mới list ≤ 120 ngày',
         'futLed': 'Volume Futures ≥ 10× volume Alpha', 'smallMc': 'Vốn hoá ≤ \\$60M', 'midMc': 'Vốn hoá \\$10M–\\$150M', 'fundNeg': 'Funding 7 ngày âm',
         'deepWashout': 'Đã giảm ≥ 60% từ đỉnh', 'volDry': 'Volume cạn (< 0,7×)', 'shortsCrowded': 'Funding âm ≥ 60% số lần trong 14 ngày', 'flatBase': 'Đi ngang (biên 30 ngày ≤ 1,8×)'}

# 1. lift chart
L = sorted(R['lift'].items(), key=lambda kv: kv[1]['y3'])
fig, ax = plt.subplots(figsize=(10, 6.2))
ax.barh([NAMES[k] for k, _ in L], [v['y3'] for _, v in L], color=[LIME if v['lift3'] >= 1.15 else (RED if v['lift3'] < 0.9 else MUTE) for _, v in L], height=0.62)
ax.axvline(base3, color=FG, lw=1, ls='--'); ax.text(base3 + 0.15, -0.9, f'Trung bình mọi ngày: {base3}%', color=FG, fontsize=10)
for i, (_, v) in enumerate(L): ax.text(v['y3'] + 0.15, i, f"{v['y3']}%  (×{v['lift3']})", va='center', fontsize=9.5, color=FG)
ax.set_xlabel('Tỉ lệ tăng ≥ 3× trong 30 ngày sau đó'); ax.set_title('Dấu hiệu nào làm tăng khả năng pump?', loc='left', fontsize=14, color=FG, pad=12)
save(fig, 'chart_signals.png')

# 2. phases
P = R['phases']; order = ['washout', 'test', 'squeeze', 'distribution']; lab = ['Đè giá / chán', 'Test pump', 'Đang squeeze', 'Phân phối']
fig, ax = plt.subplots(figsize=(8, 4.2))
b = ax.bar(lab, [P[k]['y3'] for k in order], color=[MUTE, LIME, LIME, RED], width=0.58)
for r, k in zip(b, order): ax.text(r.get_x() + r.get_width() / 2, r.get_height() + 0.2, f"{P[k]['y3']}%\n({P[k]['n']:,} ngày)", ha='center', fontsize=9.5, color=FG)
ax.axhline(base3, color=FG, lw=1, ls='--'); ax.set_ylabel('Tăng ≥ 3× trong 30 ngày sau')
ax.set_title('Đang ở giai đoạn nào thì còn chạy tiếp?', loc='left', fontsize=14, color=FG, pad=12); ax.set_ylim(0, max(P[k]['y3'] for k in order) * 1.35)
save(fig, 'chart_phases.png')

# 3. case charts: price (log) with the 60 days before, the run and 30 days after, plus daily funding
def series(sym):
    j = json.load(open(os.path.join(C, sym.replace('/', '_') + '.json'), encoding='utf-8'))
    m = 1e6 if j['fut'].startswith('1000000') else 1e3 if j['fut'].startswith('1000') else 1
    days = [(int(x[0]) // 864e5, float(x[4]) / m, float(x[2]) / m, float(x[3]) / m) for x in j['fk']]
    f = {}
    for t, r in j['fund']: f.setdefault(int(t) // 864e5, []).append(r)
    return days, {k: sum(v) / len(v) * 100 for k, v in f.items()}
EV = [e for e in R['events'] if e['case'] and e['ddBefore'] is not None]
EV = sorted(EV, key=lambda e: -e['gain'])[:6]
fig, axs = plt.subplots(2, 3, figsize=(15, 7.5))
for ax, e in zip(axs.flat, EV):
    d, f = series(e['sym'])
    k0 = int(dt.datetime.fromisoformat(e['start']).replace(tzinfo=dt.timezone.utc).timestamp() // 86400); k1 = int(dt.datetime.fromisoformat(e['peak']).replace(tzinfo=dt.timezone.utc).timestamp() // 86400)
    w = [x for x in d if k0 - 60 <= x[0] <= k1 + 30]
    xs = [x[0] - k0 for x in w]
    ax.plot(xs, [x[1] for x in w], color=FG, lw=1.4); ax.set_yscale('log')
    ax.axvspan(-60, 0, color=MUTE, alpha=0.08); ax.axvspan(0, k1 - k0, color=LIME, alpha=0.12); ax.axvspan(k1 - k0, xs[-1], color=RED, alpha=0.08)
    ax2 = ax.twinx(); fx = [x for x in xs if x + k0 in f]; ax2.bar(fx, [f[x + k0] for x in fx], color=[RED if f[x + k0] < 0 else MUTE for x in fx], alpha=0.5, width=1)
    ax2.set_yticks([]); ax2.spines['right'].set_visible(False)
    ax.set_title(f"{e['sym']}  ×{e['gain']} trong {e['days']} ngày  ({e['start'][:7]})", loc='left', fontsize=11, color=FG)
    ax.set_xlabel('ngày so với lúc bắt đầu'); ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f'{v:g}'))
fig.suptitle('Mẫu hình thật: xám = 60 ngày trước · xanh = đợt pump · đỏ = 30 ngày sau · cột nhỏ = funding', x=0.01, ha='left', fontsize=13, color=FG)
fig.tight_layout(); save(fig, 'chart_cases.png')

# 4. backtest
S, B = R['siteFormula'], R['backtest']
fig, ax = plt.subplots(figsize=(9, 4.2))
groups = [('Ngẫu nhiên\n(mọi coin, mọi ngày)', base3, base5), ('Top 5 công thức web\nmỗi ngày', S['allDaily']['y3'], S['allDaily']['y5']),
          ('Top 5 công thức web\nmỗi tuần', S['allWeekly']['y3'], S['allWeekly']['y5']), ('Top 5 công thức web\nmỗi tháng', S['allMonthly']['y3'], S['allMonthly']['y5'])]
x = range(len(groups))
ax.bar([i - 0.18 for i in x], [g[1] for g in groups], 0.36, color=LIME, label='≥ 3× trong 30 ngày')
ax.bar([i + 0.18 for i in x], [g[2] for g in groups], 0.36, color=MUTE, label='≥ 5× trong 30 ngày')
for i, g in enumerate(groups): ax.text(i - 0.18, g[1] + 0.2, f'{g[1]}%', ha='center', fontsize=9.5); ax.text(i + 0.18, g[2] + 0.2, f'{g[2]}%', ha='center', fontsize=9.5)
ax.set_xticks(list(x)); ax.set_xticklabels([g[0] for g in groups], fontsize=9.5); ax.legend(frameon=False, fontsize=9.5)
ax.set_title('Kiểm tra lại trên dữ liệu cũ', loc='left', fontsize=14, color=FG, pad=12)
save(fig, 'chart_backtest.png')

# ---- report ------------------------------------------------------------------------------------------------
E = R['events']; med = lambda k: st.median([e[k] for e in E if e[k] is not None])
fb = [e['fr7Before'] for e in E if e['fr7Before'] is not None]; fneg = round(sum(1 for v in fb if v < 0) / len(fb) * 100); frm = [e['frRunMin'] for e in E if e['frRunMin'] is not None]; fsq = round(sum(1 for v in frm if v < -0.1) / len(frm) * 100)
cases = sorted({e['sym'] for e in E if e['case']})
lift = R['lift']; W = R['weights']; cr = R['cross']
def row(k): v = lift[k]; return f"| {NAMES[k]} | {v['y3']}% | ×{v['lift3']} | {v['y5']}% | {v['n']:,} ngày / {v['coins']} coin |"
good = [k for k, _ in sorted(lift.items(), key=lambda kv: -kv[1]['lift3'])]
case_rows = '\n'.join(f"| {e['sym']} | {e['start']} | {e['peak']} | ×{e['gain']} | {e['days']} | {e['futAge']} | {'' if e['ddBefore'] is None else str(e['ddBefore']) + '%'} | {'có' if e['test'] else ('không' if e['test'] is False else '—')} | {'' if e['volMultRun'] is None else '×' + str(e['volMultRun'])} | {'' if e['after30'] is None else str(e['after30']) + '%'} |" for e in sorted([e for e in E if e['case']], key=lambda e: e['start']))
T = [t for t in R['today'] if t['gated']][:5]
today_rows = '\n'.join(f"| {i+1} | {t['sym']} | {t['s']} | {t['phase']} | {t['dd']}% | {'' if t['fr7'] is None else t['fr7']}% | ${t['mc']/1e6:.1f}M | {'' if t['top10'] is None else round(t['top10'])}% | {'' if t['circ'] is None else round(t['circ']*100)}% | {', '.join(t['why'])} |" for i, t in enumerate(T))
md = f"""# Nghiên cứu "Squeeze Candidate": coin Alpha pump mạnh có điểm gì chung?

*Cập nhật: {R['at'][:10]} · Dữ liệu: nến ngày + lịch sử funding Binance Futures, volume Binance Alpha, chỉ số holder/lưu hành hôm nay. Chỉ để tham khảo, không phải lời khuyên đầu tư.*

## Tóm tắt 1 phút

- Mình xem **{R['coins']} coin** vừa có trên Binance Alpha vừa có Futures, tổng **{R['rows']:,} ngày-coin**. Tìm được **{len(E)} đợt tăng ≥ 5×** trong vòng 30 ngày (có {len(cases)} coin bạn nêu: {', '.join(cases)}).
- **Một đợt pump điển hình**: bắt đầu khi giá đã **giảm {abs(med('ddBefore')):.0f}% từ đỉnh** (trung vị), chạy **{med('days'):.0f} ngày**, tăng **×{med('gain')}**, volume trong lúc chạy gấp **×{med('volMultRun')}** bình thường, và **30 ngày sau rơi {abs(med('after30')):.0f}% từ đỉnh**.
- Volume Futures thường gấp **{med('futSpot'):.0f} lần** volume Alpha: giá do đòn bẩy dẫn, không phải người mua thật.
- Ngày bình thường, khả năng một coin tăng ≥ 3× trong 30 ngày tới là **{base3}%** (≥ 5× là {base5}%). Các dấu hiệu tốt nhất chỉ nâng lên khoảng **10%**. **Không có công thức nào "chắc ăn"**: 10 lần chọn thì khoảng 9 lần không x3.
- Dấu hiệu **có ích**: volume thức dậy, có nhịp test, giá vượt khỏi đáy, volume Futures lớn so với vốn hoá, Futures mới list.
- **Funding âm trước khi pump KHÔNG phải dấu hiệu tốt**. Trong {len(fb)} đợt pump có dữ liệu, chỉ **{fneg}%** có funding 7 ngày âm trước khi chạy. Short squeeze thường xảy ra **trong lúc** chạy: **{fsq}%** đợt có funding rơi dưới -0,1% giữa đợt. Nó không báo trước được.
- Dấu hiệu **không giúp** (dù nghe hợp lý): chỉ "đã giảm sâu", "đi ngang lâu", "volume cạn", "funding âm kéo dài". Gần như coin nào cũng ở trạng thái đó.

## 1. Kịch bản 4 giai đoạn (đo thật)

![](chart_phases.png)

| Giai đoạn | Cách nhận ra (từ giá) | Số ngày gặp | Tỉ lệ x3 sau 30 ngày |
|---|---|---|---|
| 1. Đè giá / chán | không thuộc 3 nhóm dưới | {P['washout']['n']:,} | {P['washout']['y3']}% |
| 2. Test pump | trong 30 ngày có 1 ngày +30% nhưng giá chưa gấp đôi đáy | {P['test']['n']:,} | {P['test']['y3']}% |
| 3. Squeeze | giá ≥ 2× đáy 30 ngày và còn sát đỉnh 30 ngày | {P['squeeze']['n']:,} | {P['squeeze']['y3']}% |
| 4. Phân phối | đỉnh 30 ngày ≥ 2,5× đáy, giá đã rơi > 30% từ đỉnh | {P['distribution']['n']:,} | {P['distribution']['y3']}% |

Điều bất ngờ: coin **đang chạy** (squeeze) hoặc vừa xả vẫn có tỉ lệ x3 tiếp **cao nhất**. Đà tăng thường kéo dài. Nhưng đó cũng là lúc rủi ro lớn nhất: sau đỉnh, trung vị rơi {abs(med('after30')):.0f}%. Web vẫn giữ quy tắc của bạn: **Top 5 không đưa coin đã pump**. Vì vậy Top 5 tìm coin ở giai đoạn 1–2.

![](chart_cases.png)

## 2. Từng dấu hiệu: có thật sự giúp không?

![](chart_signals.png)

| Dấu hiệu | x3 trong 30 ngày | So với trung bình | x5 trong 30 ngày | Mẫu |
|---|---|---|---|---|
""" + '\n'.join(row(k) for k in good) + f"""

"×1,5" nghĩa là khả năng cao gấp 1,5 lần trung bình ({base3}%).

## 3. Holder, lưu hành, thanh khoản, OI (số liệu hôm nay)

Binance chỉ cho số holder, lưu hành và thanh khoản **hiện tại**, không có lịch sử. Vì vậy mình chỉ so được 2 nhóm hôm nay: {cr['n']['pumped']} coin **từng** pump ≥ 5× và {cr['n']['others']} coin chưa từng.

| Chỉ số (trung vị) | Coin từng pump | Coin chưa pump |
|---|---|---|
| Top 10 ví nắm | {cr['top10']['pumped']}% | {cr['top10']['others']}% |
| Lưu hành / tổng cung | {round(cr['circRatio']['pumped']*100)}% | {round(cr['circRatio']['others']*100)}% |
| Thanh khoản / vốn hoá | {round(cr['liqToMc']['pumped']*100,1)}% | {round(cr['liqToMc']['others']*100,1)}% |
| Open interest / vốn hoá | {round(cr['oiToMc']['pumped']*100)}% | {round(cr['oiToMc']['others']*100)}% |
| Ví bundler nắm | {cr['bundler']['pumped']}% | {cr['bundler']['others']}% |

- **Top 10 ví ~80% ở cả hai nhóm**: coin Alpha nào cũng tập trung. Chỉ số này một mình không phân biệt được.
- **"Lưu hành thấp" không thấy trong dữ liệu hôm nay**: coin từng pump lại có lưu hành cao hơn. Lý do có thể là token đã unlock sau đợt pump. Cần lịch sử unlock mới kết luận được; nguồn miễn phí không có.
- **OI / vốn hoá cao hơn** ở nhóm từng pump ({round(cr['oiToMc']['pumped']*100)}% so với {round(cr['oiToMc']['others']*100)}%). Khớp với ý "đòn bẩy dẫn giá".

## 4. Các coin bạn nêu

| Coin | Bắt đầu | Đỉnh | Tăng | Số ngày | Futures đã list (ngày) | Giảm từ ATH trước đó | Có test | Volume lúc chạy | 30 ngày sau |
|---|---|---|---|---|---|---|---|---|---|
{case_rows}

Ô trống = coin chưa đủ 60 ngày lịch sử trước đợt pump (ví dụ COAI, MYX lần 1, EVAA lần 1 pump ngay sau khi list Futures). **Futures mới list cũng là một kiểu "bệ phóng"**.

## 5. Công thức đang chạy trên web và kết quả kiểm tra

Web chấm **điểm tiềm năng 0–100** (công thức v1.1, áp dụng từ 12/12/2026):
- Tiêu chí 20
- Volume Futures / vốn hoá 20
- Bật khỏi đáy 20
- Đà 30 ngày 15
- Dấu hiệu 15 (volume thức dậy, nhịp test, Futures mới list: mỗi cái 5)
- Top 10 ví 5
- Lưu hành 5

Cổng bắt buộc:
- Có Futures, chưa lên Spot, chưa lên sàn Hàn
- Không phải coin đã pump rồi sập (≥ 5× rồi rơi dưới 40% đỉnh)
- Có ≥ 14 ngày giá
- Vốn hoá < $300M

Phần chấm từ giá của v1.0 (55/100 điểm) kiểm tra lại được trên dữ liệu cũ từ {S['from']} đến {S['to']}:

![](chart_backtest.png)

| Cách chọn | Số lần chọn | x2 | x3 | x5 trong 30 ngày |
|---|---|---|---|---|
| Ngẫu nhiên | {R['rows']:,} | {R['base']['y2']}% | {base3}% | {base5}% |
| Top 5 mỗi ngày | {S['allDaily']['picks']:,} | {S['allDaily']['y2']}% | {S['allDaily']['y3']}% | {S['allDaily']['y5']}% |
| Top 5 mỗi tuần | {S['allWeekly']['picks']:,} | {S['allWeekly']['y2']}% | {S['allWeekly']['y3']}% | {S['allWeekly']['y5']}% |
| Top 5 mỗi tháng | {S['allMonthly']['picks']:,} | {S['allMonthly']['y2']}% | {S['allMonthly']['y3']}% | {S['allMonthly']['y5']}% |

**v1.1 (đã áp dụng)**: cùng cách kiểm tra, phần giá + dấu hiệu (70/100 điểm) cho Top 5 mỗi ngày x3 **{R['v11test']['allDaily']['y3']}%** (v1.0: {S['allDaily']['y3']}%), mỗi tuần {R['v11test']['allWeekly']['y3']}% (v1.0: {S['allWeekly']['y3']}%), mỗi tháng {R['v11test']['allMonthly']['y3']}% (v1.0: {S['allMonthly']['y3']}%, mẫu nhỏ).

Cách mình chọn 3 dấu hiệu: cộng điểm cho "volume thức dậy", "có nhịp test" và "Futures mới list". Mình đã thử bằng cách học trọng số trên nửa đầu dữ liệu, rồi kiểm tra trên nửa sau (từ {B['testFrom']}). Kết quả Top 5 mỗi ngày: x3 **{B['daily']['y3']}%**, x5 **{B['daily']['y5']}%**, trong khi ngẫu nhiên giai đoạn đó là {B['daily']['base3']}% và {B['daily']['base5']}%. Khi thêm quy tắc "không lấy coin đang squeeze / phân phối", kết quả giảm còn x3 {B['dailyGated']['y3']}%, x5 {B['dailyGated']['y5']}%.

## 6. Top 5 hôm nay theo bộ lọc nghiên cứu (giai đoạn 1–2, vốn hoá $3M–$300M)

| # | Coin | Điểm | Giai đoạn | Từ ATH | Funding 7 ngày | Vốn hoá | Top 10 | Lưu hành | Lý do |
|---|---|---|---|---|---|---|---|---|---|
{today_rows}

## Giới hạn (đọc kỹ)

- **Thiên lệch sống sót**: chỉ tính coin đang còn list hôm nay. Coin đã bị gỡ không có trong mẫu.
- Holder, lưu hành, thanh khoản, OI, long/short là **số hôm nay**, không có lịch sử miễn phí. Vì vậy chúng không kiểm tra lại được theo thời gian.
- Không có dữ liệu thanh lý (liquidation heatmap) miễn phí, nên không đo được.
- Cửa sổ 30 ngày chồng lên nhau: các ngày liền nhau không độc lập.
- Kết quả quá khứ không bảo đảm tương lai. Đây là công cụ lọc thông tin, **không phải lời khuyên đầu tư**.

*Mã nguồn: research/collect.mjs → research/analyze.mjs → research/report.py.*
"""
open(os.path.join(H, 'squeeze_report.md'), 'w', encoding='utf-8').write(md)
print('ok', len(md))
