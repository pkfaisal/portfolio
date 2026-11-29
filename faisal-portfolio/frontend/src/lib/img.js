import { assetUrl } from './api.js';

const isCloudinary = (u) => /^https:\/\/res\.cloudinary\.com\/.+\/image\/upload\//.test(u || '');

/** Cloudinary: serve the right size in the best format (AVIF/WebP automatically). Other URLs: unchanged. */
export function imgUrl(u, w) {
  const url = assetUrl(u);
  return isCloudinary(url) && w ? url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${w}/`) : url;
}

export function imgProps(u, sizes = '100vw', widths = [480, 800, 1200, 1800, 2400]) {
  const url = assetUrl(u);
  if (!isCloudinary(url)) return { src: url };
  return {
    src: imgUrl(u, 1200),
    srcSet: widths.map((w) => `${imgUrl(u, w)} ${w}w`).join(', '),
    sizes,
  };
}

/** Cloudinary raw/pdf files: force a download. */
export const downloadUrl = (u) => {
  const url = assetUrl(u);
  return /res\.cloudinary\.com\/.+\/upload\//.test(url) ? url.replace('/upload/', '/upload/fl_attachment/') : url;
};

/** Only allow http(s)/mailto/tel hrefs so a bad value in the database can never become a javascript: link. */
export const safeHref = (u) => (/^(https?:\/\/|mailto:|tel:|\/)/i.test(u || '') ? u : '#');
