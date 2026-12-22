/* Hand-painted shop signs, drawn once into a single texture. */
import * as T from 'three';

const P = { ink: '#25122e', paper: '#fff3dc', red: '#e8432a', gold: '#ffb31a', blue: '#24408e', pink: '#e2557f', green: '#1f8a70', teal: '#168a96' };
/* [Hindi, English, background, letters, trim] */
const LIST = [
  ['चाय', 'CHAI', P.red, P.paper, P.gold], ['पतंग घर', 'KITE HOUSE', P.gold, P.ink, P.red], ['जौहरी', 'JEWELLER', P.blue, P.gold, P.paper], ['लस्सी', 'LASSI', P.paper, P.blue, P.pink],
  ['मोबाइल रिपेयर', 'MOBILE REPAIR', P.teal, P.paper, P.gold], ['मिठाई', 'SWEETS', P.pink, P.paper, P.gold], ['कपड़ा', 'CLOTH', P.green, P.paper, P.gold], ['मसाला', 'SPICES', P.gold, P.red, P.ink],
  ['चाँदपोल', 'CHANDPOLE', P.paper, P.red, P.ink], ['जल महल', 'JAL MAHAL', P.blue, P.paper, P.gold], ['बगरू', 'DYE WORKS', P.blue, P.paper, P.red], ['गुलाबी लाइन', 'PINK LINE', P.pink, P.paper, P.ink],
  ['नाहरगढ़', 'NAHARGARH', P.red, P.gold, P.paper], ['पान', 'PAAN', P.green, P.gold, P.red], ['होटल', 'HOTEL', P.ink, P.gold, P.pink], ['एसटीडी पीसीओ', 'STD PCO', P.gold, P.ink, P.blue]
];
export const SIGNS = LIST.length;
const COLS = 2, W = 512, H = 128;
export const signUv = i => { const c = i % COLS, r = Math.floor(i / COLS), R = Math.ceil(SIGNS / COLS); return [c / COLS, 1 - (r + 1) / R, 1 / COLS, 1 / R]; };

export function atlas() {
  const cv = document.createElement('canvas'); cv.width = COLS * W; cv.height = Math.ceil(SIGNS / COLS) * H;
  const g = cv.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  LIST.forEach(([hi, en, bg, fg, trim], i) => {
    const x = (i % COLS) * W, y = Math.floor(i / COLS) * H;
    g.fillStyle = bg; g.fillRect(x, y, W, H);
    g.strokeStyle = trim; g.lineWidth = 6; g.strokeRect(x + 11, y + 11, W - 22, H - 22);
    g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip();
    const fit = (text, font, size, max) => { g.font = font.replace('$', size); const w = g.measureText(text).width; if (w > max) g.font = font.replace('$', size * max / w); };
    fit(hi, '800 $px "Kohinoor Devanagari","Nirmala UI","Noto Sans Devanagari","Mangal",sans-serif', 62, W * .52);
    g.fillStyle = P.ink; g.fillText(hi, x + W * .33 + 4, y + H * .53 + 4); g.fillStyle = fg; g.fillText(hi, x + W * .33, y + H * .53);
    fit(en, '800 $px "Bricolage Grotesque",Arial,sans-serif', 40, W * .32); g.fillText(en, x + W * .79, y + H * .53);
    g.fillStyle = trim; g.fillRect(x + W * .605, y + H * .26, 5, H * .5); g.restore();
  });
  const t = new T.CanvasTexture(cv); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t;
}
