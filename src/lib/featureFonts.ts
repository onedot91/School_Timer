const STYLESHEETS = {
  /** 편지와 오늘의 친구 답 쓰기 */
  writing: 'https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400..900&display=swap',
  /** 경매장 */
  auction: 'https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=Jua&display=swap',
} as const;

/**
 * 한 화면에서만 쓰는 글꼴을 그 화면이 열릴 때 받는다.
 * 화면은 글꼴을 기다리지 않는다. 받지 못하면 기본 글꼴로 보이고 다음에 열 때 다시 받는다.
 */
export const loadFeatureFont = (name: keyof typeof STYLESHEETS): void => {
  const href = STYLESHEETS[name];
  if (document.head.querySelector(`link[href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.onerror = () => link.remove();
  document.head.append(link);
};
