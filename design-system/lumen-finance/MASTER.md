# Lumen Finance — Mobile Design System

> Version 1.0 · Mobile-first · Expo SDK 57 / React Native 0.86 · Dark-first personal finance app

## 1. Product direction

Lumen giúp người dùng nhìn thấy tiền của mình trong vài giây, hiểu điều gì đang xảy ra và thực hiện một hành động nhỏ tiếp theo. Giao diện cần tạo cảm giác **bình tĩnh, rõ ràng, đáng tin**, không biến tài chính cá nhân thành một bảng số liệu căng thẳng.

### Design principles

1. **Clarity before cleverness** — số tiền, xu hướng và hành động chính luôn nổi bật nhất.
2. **One glance, one decision** — mỗi màn hình có một câu hỏi chính, không dồn quá nhiều biểu đồ.
3. **Progress over guilt** — dùng ngôn ngữ trung tính, tập trung vào tiến bộ thay vì cảnh báo gây áp lực.
4. **Quiet confidence** — nền tối, surface chắc, accent xanh chanh có kiểm soát; không dùng glassmorphism quá mức.
5. **Touch is the default** — mọi thao tác quan trọng dùng được bằng một tay, hit area tối thiểu 44×44pt.

### Visual keywords

`calm` · `precise` · `modern` · `editorial` · `dark-first` · `data-aware`

### Avoid

- Neon gradients hoặc glow phủ toàn màn hình.
- Dùng màu đỏ cho mọi khoản chi tiêu; chi tiêu không mặc định là lỗi.
- Emoji làm icon chức năng.
- Card lồng card quá nhiều lớp.
- Chữ xám nhạt trên nền tối đến mức khó đọc.

## 2. Brand foundation

### Logo

- Tên: **Lumen**
- Mark: hai đường biểu diễn xu hướng tạo thành mũi tên đi lên.
- Mark dùng màu `accent.primary` trên nền `surface.canvas`.
- Không kéo giãn, xoay hoặc thêm gradient vào mark.
- Khoảng thở tối thiểu: 8px quanh mark.

### Tone of voice

Ngắn, cụ thể, thân thiện và không phán xét.

| Context | Use | Avoid |
|---|---|---|
| Empty state | “Chưa có giao dịch nào trong tháng này.” | “Bạn chưa quản lý tài chính tốt.” |
| Positive trend | “Bạn đang chi ít hơn 12,8% so với tháng trước.” | “Bạn quá giỏi!” |
| Error | “Không thể đồng bộ tài khoản. Thử lại sau.” | “Có lỗi xảy ra.” |
| CTA | “Thêm giao dịch”, “Đặt ngân sách” | “Bắt đầu ngay!!!” |

## 3. Color tokens

Dark mode là theme chính. Token phải được dùng qua semantic name, không hardcode hex trong component.

### Base palette

| Token | Hex | Use |
|---|---:|---|
| `ink.950` | `#06090B` | App shell / outside canvas |
| `ink.900` | `#0B1014` | Main background |
| `ink.850` | `#11191E` | Card / bottom sheet |
| `ink.800` | `#152127` | Elevated surface / pressed |
| `ink.700` | `#26343A` | Border / divider |
| `ink.500` | `#62726E` | Disabled / tertiary text |
| `ink.300` | `#91A29E` | Secondary text |
| `paper.100` | `#F2F6F4` | Primary text |
| `lime.400` | `#B8F36B` | Primary action / positive trend |
| `lime.500` | `#82C43E` | Lime pressed / dark text pairing |
| `coral.400` | `#FF8C76` | Negative / warning emphasis |
| `blue.400` | `#86B7FF` | Income / neutral information |
| `yellow.400` | `#FFD166` | Attention / other category |

### Semantic tokens

```ts
export const colors = {
  background: '#0B1014',
  surface: '#11191E',
  surfaceRaised: '#152127',
  border: '#26343A',
  textPrimary: '#F2F6F4',
  textSecondary: '#91A29E',
  textTertiary: '#62726E',
  accentPrimary: '#B8F36B',
  accentPressed: '#82C43E',
  income: '#86B7FF',
  expense: '#FF8C76',
  attention: '#FFD166',
  scrim: 'rgba(6, 9, 11, 0.72)',
} as const;
```

### Contrast rules

- Primary and secondary text must reach at least 4.5:1 against its surface.
- Accent lime is for controls, amounts and states; do not use lime as body text on white.
- Never rely on color alone: add an icon, label, sign (`+`/`−`) or pattern for chart states.
- Expense is not always an error. Use coral for outgoing money, not as a moral warning.

## 4. Typography

### Font pairing

- **Manrope**: all UI, labels, headings and explanatory text.
- **DM Mono**: currency, percentage, dates and compact numeric metadata only.
- Fallback: `system-ui` for Manrope, `monospace` for DM Mono.

### Type scale

| Token | Size / line height | Weight | Use |
|---|---:|---:|---|
| `display` | 40 / 44 | 800 | Total balance only |
| `h1` | 28 / 34 | 800 | Screen title |
| `h2` | 17 / 23 | 700 | Section title |
| `body` | 16 / 24 | 500 | Main readable content |
| `body-sm` | 14 / 20 | 500 | Supporting content |
| `label` | 12 / 16 | 700 | Field / card labels |
| `caption` | 11 / 16 | 500 | Metadata, helper text |
| `numeric` | 12–40 / 1.1 | 500 | Monetary values; DM Mono |

Rules: body text never below 14px in primary flows; use sentence case; maximum two typefaces; use tabular numbers for aligned finance values.

## 5. Spacing, shape and elevation

### Spacing scale

`space.1 = 4` · `space.2 = 8` · `space.3 = 12` · `space.4 = 16` · `space.5 = 20` · `space.6 = 24` · `space.8 = 32` · `space.10 = 40` · `space.12 = 48`

- Screen horizontal gutter: 16px on phones, 24px on tablets.
- Section gap: 24px.
- Card internal padding: 16px or 20px.
- Keep an 8px rhythm for related controls.

### Radius

`radius.sm = 8` · `radius.md = 12` · `radius.lg = 18` · `radius.pill = 999`

- Cards: 18px.
- Buttons and inputs: 12px.
- Tags and trends: pill or 8px depending on density.
- Avoid rounded corners on every nested element.

### Elevation

Use borders before shadows in dark mode.

```ts
export const elevation = {
  card: '0 12px 40px rgba(0,0,0,0.18)',
  modal: '0 24px 80px rgba(0,0,0,0.32)',
};
```

## 6. Iconography

- Use one outline icon family: Lucide-style, 1.75px stroke.
- Sizes: 16px inline, 20px default, 24px prominent, 28px hero.
- Functional icon-only control: minimum 44×44pt, with `accessibilityLabel`.
- Decorative icon beside visible label: `accessible={false}` / hidden from accessibility tree.
- Do not mix filled and outline styles at the same hierarchy level.

Recommended semantic icons: grid/overview, wallet, card, target/budget, chart, filter, calendar, eye, bell, plus, arrow-up, repeat, home.

## 7. Layout and navigation

### App shell

```text
SafeAreaView
└── Stack / native screen transition
    ├── ScreenHeader (optional)
    ├── ScrollView / FlashList
    └── BottomTabBar (fixed, safe-area aware)
```

- Bottom navigation has 5 destinations maximum: Tổng quan, Giao dịch, Ngân sách, Báo cáo, Tài khoản.
- Keep the primary “Thêm giao dịch” action reachable from every main screen.
- Bottom bar must include `paddingBottom` from `useSafeAreaInsets()`.
- Content bottom inset must exceed the tab bar height; never hide the last list row.
- Use native stack transitions and preserve predictable back behavior.

### Screen map

| Screen | Primary question | Primary action |
|---|---|---|
| Tổng quan | “Tình hình tiền của tôi hôm nay thế nào?” | Thêm giao dịch |
| Giao dịch | “Tiền đã đi đâu?” | Lọc / tìm kiếm |
| Ngân sách | “Tôi còn bao nhiêu cho từng nhóm?” | Đặt ngân sách |
| Báo cáo | “Xu hướng của tôi đang thay đổi ra sao?” | Đổi kỳ xem |
| Tài khoản | “Các nguồn tiền có đang đồng bộ không?” | Thêm tài khoản |

## 8. Component specs

### Balance card

- Use once at the top of Tổng quan.
- Show total, period comparison and a visible hide/show control.
- Amount uses `display` + DM Mono; trend uses icon + percentage + text.
- Never expose a full account number; mask sensitive identifiers.

### Primary button

- Height: 48px; horizontal padding: 16px; radius: 12px.
- Background: `accentPrimary`; label: `ink.900`.
- Pressed: `accentPressed`, no layout shift.
- Loading: preserve width and show spinner; disable repeated submission.

### Transaction row

- Height: minimum 64px; icon 40px; clear title/date/category hierarchy.
- Amount aligned right with `+` or `−` sign.
- Swipe actions must have button alternatives and confirmation for destructive actions.

### Bottom tab bar

- Height: 62px plus safe area.
- Active state: accent color + subtle surface tint + icon and label.
- Inactive state: `textSecondary`.
- Never communicate active state by color alone; include label or selected semantics.

### Form fields

- Visible label above the field; never rely on placeholder as label.
- Minimum height: 48px.
- Currency field supports locale formatting but stores numeric value separately.
- Inline validation appears beside the field; preserve entered values after errors.

### Charts

- Primary chart: line/area chart for cash flow; donut only for category composition.
- Always include a legend, total, period and text summary.
- Provide a data list or accessible summary as an alternative to visual-only reading.
- Use lime/blue/coral/yellow in combination with labels, never color alone.

## 9. Motion and feedback

| Token | Duration | Use |
|---|---:|---|
| `motion.fast` | 120ms | Pressed state, icon feedback |
| `motion.base` | 220ms | Card reveal, tab change |
| `motion.slow` | 320ms | Sheet / modal entrance |

- Easing: `ease-out` for entering, `ease-in` for exiting.
- Animate opacity/transform, not layout width/height.
- Give every async action visible feedback within 150ms.
- Respect `useReducedMotion()`; skip non-essential chart animation.
- Never use bounce for error or money-loss states.

## 10. Accessibility and QA checklist

- [ ] All primary text and controls meet contrast targets in dark mode.
- [ ] Every icon-only control has an accessible label.
- [ ] Touch targets are ≥44×44pt; adjacent targets have ≥8px spacing.
- [ ] Screen reader order follows visual order.
- [ ] Dynamic Type / large font does not clip currency or hide actions.
- [ ] Forms retain values and announce inline errors.
- [ ] Charts have a text summary and do not rely on color alone.
- [ ] Safe areas are applied to header and bottom tab bar.
- [ ] Tested at 375px width, landscape, reduced motion and largest text size.
- [ ] Empty, loading, error and offline states are designed for every data screen.

## 11. Implementation notes for Expo

Use React Native semantic primitives: `Pressable`, `Text`, `TextInput`, `ScrollView`/`FlashList`, `SafeAreaView` or `useSafeAreaInsets`. Keep visual tokens in a single theme module and map them to NativeWind classes or StyleSheet values. Use vector icons/SVG rather than emoji or raster icons. The repository is on Expo SDK 57, so keep implementation aligned with the existing React Native 0.86 dependency set.

### Theme object starter

```ts
export const lumenTheme = {
  colors,
  space: { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 },
  radius: { sm: 8, md: 12, lg: 18, pill: 999 },
  motion: { fast: 120, base: 220, slow: 320 },
};
```

