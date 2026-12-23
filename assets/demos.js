/* 盲测演示清单
   新增演示时，只需在数组末尾追加一项：
     id     —— 本机进度记录用的唯一标识，确定后不要再改；
     letter —— 对外代称（A、B、C…），盲测页面只展示它；
     href   —— 演示入口，相对于根目录 index.html。
   导航页的卡片、进度圆点、总数与说明文案都会按这份清单自动生成。 */
window.BLIND_DEMOS = [
  { id: 'a', letter: 'A', href: './demo-a/index.html' },
  { id: 'b', letter: 'B', href: './demo-b/index.html' },
  { id: 'c', letter: 'C', href: './demo-c/index.html' },
  { id: 'd', letter: 'D', href: './demo-d/index.html' }
];
