import sets from './displayImageSets.json';

const folders = new Set(Object.keys(sets.folders));
const files = new Set(Object.keys(sets.files));

/**
 * 원본 대신 화면에 그릴 작은 그림의 경로를 돌려준다. 목록에 없는 그림은 원래 경로 그대로다.
 *
 * 원본 경로는 저장·비교·이름 판별에 쓰는 값이므로 `<img>`에 넣는 순간에만 바꾼다.
 * 작은 그림은 `npm run images`로 만들고, 빠지거나 오래되면 displayImage.test.ts가 실패한다.
 */
export const getDisplayImageSrc = (src: string): string => {
  const [, path, query = ''] = /^\/([^?#]+)\.png(\?.*)?$/.exec(src) ?? [];
  if (!path) return src;
  const [folder, name, ...rest] = path.split('/');
  const isListed = files.has(`${path}.png`) || (name !== undefined && rest.length === 0 && folders.has(folder));
  return isListed ? `/display/${path}.webp${query}` : src;
};
