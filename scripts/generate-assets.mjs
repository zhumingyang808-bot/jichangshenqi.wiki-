import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ICONS_DIR = 'public/icons';
const BRANDS_DIR = 'public/icons/brands';
const OG_DIR = 'public/images/og';

mkdirSync(ICONS_DIR, { recursive: true });
mkdirSync(BRANDS_DIR, { recursive: true });
mkdirSync(OG_DIR, { recursive: true });

// 1. Logo Mark (Mint dual sliders + connection node)
const logoMarkSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="none">
  <rect width="40" height="40" rx="10" fill="#062F2D"/>
  <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9.25" stroke="#009C8B" stroke-opacity="0.45" stroke-width="1.5"/>
  <line x1="9" y1="14" x2="31" y2="14" stroke="#5FE5CA" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="24" cy="14" r="3.6" fill="#062F2D" stroke="#5FE5CA" stroke-width="2.4"/>
  <line x1="9" y1="26" x2="31" y2="26" stroke="#009C8B" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="15" cy="26" r="3.6" fill="#5FE5CA" stroke="#062F2D" stroke-width="1.5"/>
</svg>`;

const logoLightSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 40" fill="none">
  <rect width="40" height="40" rx="10" fill="#008B83"/>
  <line x1="9" y1="14" x2="31" y2="14" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="24" cy="14" r="3.6" fill="#008B83" stroke="#FFFFFF" stroke-width="2.4"/>
  <line x1="9" y1="26" x2="31" y2="26" stroke="#5FE5CA" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="15" cy="26" r="3.6" fill="#5FE5CA" stroke="#008B83" stroke-width="1.5"/>
  <text x="50" y="27" font-family="system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" font-size="20" font-weight="700" fill="#132D2A" letter-spacing="0.5">机场神器</text>
</svg>`;

const logoDarkSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 40" fill="none">
  <rect width="40" height="40" rx="10" fill="#062F2D"/>
  <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9.25" stroke="#5FE5CA" stroke-opacity="0.4" stroke-width="1.5"/>
  <line x1="9" y1="14" x2="31" y2="14" stroke="#5FE5CA" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="24" cy="14" r="3.6" fill="#062F2D" stroke="#5FE5CA" stroke-width="2.4"/>
  <line x1="9" y1="26" x2="31" y2="26" stroke="#009C8B" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="15" cy="26" r="3.6" fill="#5FE5CA" stroke="#062F2D" stroke-width="1.5"/>
  <text x="50" y="27" font-family="system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" font-size="20" font-weight="700" fill="#FFFFFF" letter-spacing="0.5">机场神器</text>
</svg>`;

writeFileSync(join(ICONS_DIR, 'logo-mark.svg'), logoMarkSvg, 'utf-8');
writeFileSync(join(ICONS_DIR, 'logo.svg'), logoLightSvg, 'utf-8');
writeFileSync(join(ICONS_DIR, 'logo-light.svg'), logoLightSvg, 'utf-8');
writeFileSync(join(ICONS_DIR, 'logo-dark.svg'), logoDarkSvg, 'utf-8');
writeFileSync('public/favicon.svg', logoMarkSvg, 'utf-8');

// 2. Top 6 + 24 Brand SVGs (30 unique emblems)
const wrapIcon = (bg, border, inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="none"><rect width="40" height="40" rx="10" fill="${bg}"/><rect x="0.5" y="0.5" width="39" height="39" rx="9.5" stroke="${border}"/>${inner}</svg>`;

const brandSvgs = {
  // TOP 01 快狸：狐狸轮廓
  kuaili: wrapIcon('#E3F6F1', '#B8E5DA', `
    <path d="M10 11L15.5 16H24.5L30 11L28.5 23.5L20 30.5L11.5 23.5L10 11Z" fill="#073D39"/>
    <path d="M15.5 16L20 27.5L24.5 16H15.5Z" fill="#008B83"/>
    <circle cx="15.8" cy="20.2" r="1.4" fill="#5FE5CA"/>
    <circle cx="24.2" cy="20.2" r="1.4" fill="#5FE5CA"/>
    <circle cx="20" cy="27.2" r="1.3" fill="#FFF6E5"/>
  `),
  // TOP 02 极连云：云端双向连接
  jilianyun: wrapIcon('#E8F5F3', '#C5E4DE', `
    <path d="M12.5 24.5H27.5C29.7 24.5 31.5 22.8 31.5 20.6C31.5 18.6 30 17 28 16.8C27.2 13.7 24.4 11.5 21 11.5C17.2 11.5 14.1 14.3 13.8 18C11.6 18.3 10 20.1 10 22.2C10 23.5 11.1 24.5 12.5 24.5Z" stroke="#073D39" stroke-width="2" fill="#FFFFFF"/>
    <path d="M15 28.5H25M22.5 26L25 28.5L22.5 31M17.5 26L15 28.5L17.5 31" stroke="#008B83" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `),
  // TOP 03 光年梯：星轨阶梯
  guangnianti: wrapIcon('#EDF7F5', '#CBE7E2', `
    <path d="M10 28C12 18 20 12 30 11" stroke="#009C8B" stroke-width="2" stroke-linecap="round" stroke-dasharray="2.5 2.5"/>
    <path d="M12 28H18V23H24V18H30" stroke="#073D39" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="29.5" cy="11.5" r="2.2" fill="#D88716"/>
  `),
  // TOP 04 大佬云：云盾结构
  dalaoyun: wrapIcon('#E6F3F1', '#C1DFDA', `
    <path d="M20 9.5L29 13.5V20.5C29 25.8 25.2 29.8 20 31.5C14.8 29.8 11 25.8 11 20.5V13.5L20 9.5Z" fill="#073D39"/>
    <path d="M16 21.5H24.5C25.9 21.5 27 20.4 27 19C27 17.7 26 16.7 24.8 16.5C24.2 14.5 22.3 13 20 13C17.5 13 15.5 14.8 15.3 17.2C13.9 17.4 13 18.5 13 19.8C13 20.8 13.8 21.5 14.8 21.5H16Z" fill="#5FE5CA"/>
  `),
  // TOP 05 光速云：速度光束
  guangsuyun: wrapIcon('#EBF7F5', '#C7E6E0', `
    <path d="M10 14H27L22 19H12" stroke="#008B83" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 21H30L25 26H16" stroke="#073D39" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="28" cy="14" r="2" fill="#D88716"/>
  `),
  // TOP 06 暮光加速：落日地平线
  muguangjiasu: wrapIcon('#FFF6E5', '#F3DFB8', `
    <path d="M12 23A8 8 0 0 1 28 23" fill="#D88716" fill-opacity="0.85"/>
    <line x1="9" y1="23.5" x2="31" y2="23.5" stroke="#073D39" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="12" y1="27.5" x2="28" y2="27.5" stroke="#008B83" stroke-width="2" stroke-linecap="round"/>
    <line x1="16" y1="31" x2="24" y2="31" stroke="#008B83" stroke-width="1.8" stroke-linecap="round"/>
  `),

  // 7–30 独立几何识别图形
  edgenova: wrapIcon('#F3F8F7', '#DCE9E6', `<polygon points="20,9 30,20 20,31 10,20" stroke="#073D39" stroke-width="2" fill="#E3F6F1"/><circle cx="20" cy="20" r="3" fill="#008B83"/>`),
  sujie: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M11 26L20 11L29 26H11Z" stroke="#073D39" stroke-width="2" stroke-linejoin="round"/><path d="M16 26L20 18L24 26" fill="#5FE5CA"/>`),
  liulianyun: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M20 10L28 15V25L20 30L12 25V15L20 10Z" stroke="#008B83" stroke-width="2" fill="#E3F6F1"/><path d="M20 10V30M12 15L28 25M28 15L12 25" stroke="#073D39" stroke-width="1.3" stroke-opacity="0.6"/>`),
  xingdaomeng: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M20 9L22.8 16.5L30.5 17L24.5 22L26.5 29.8L20 25.5L13.5 29.8L15.5 22L9.5 17L17.2 16.5L20 9Z" fill="#073D39"/><circle cx="20" cy="20" r="2.6" fill="#5FE5CA"/>`),
  weituyun: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M13 12L17 19M27 12L23 19" stroke="#008B83" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="20" cy="24" rx="7.5" ry="6" fill="#073D39"/><circle cx="17.5" cy="23.5" r="1.2" fill="#5FE5CA"/><circle cx="22.5" cy="23.5" r="1.2" fill="#5FE5CA"/>`),
  weifeng: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M10 16C14 13 21 13 25 16C27 17.5 29 17.5 30 16" stroke="#008B83" stroke-width="2.2" stroke-linecap="round"/><path d="M10 22C15 19 22 19 27 22C28.5 23 29.5 23 30 22" stroke="#073D39" stroke-width="2.2" stroke-linecap="round"/><path d="M13 27.5H26" stroke="#5FE5CA" stroke-width="2.2" stroke-linecap="round"/>`),
  feimao: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M12 13L16 17H24L28 13V24C28 27.5 24.5 30 20 30C15.5 30 12 27.5 12 24V13Z" stroke="#073D39" stroke-width="2" fill="#FFFFFF"/><path d="M16 22H24" stroke="#008B83" stroke-width="2" stroke-linecap="round"/>`),
  u1s1: wrapIcon('#F3F8F7', '#DCE9E6', `<rect x="11" y="12" width="7" height="16" rx="3.5" fill="#073D39"/><rect x="22" y="12" width="7" height="16" rx="3.5" fill="#008B83"/>`),
  ermaoyun: wrapIcon('#F3F8F7', '#DCE9E6', `<circle cx="16" cy="20" r="6" stroke="#073D39" stroke-width="2" fill="#E3F6F1"/><circle cx="24" cy="20" r="6" stroke="#008B83" stroke-width="2"/>`),
  shanyue: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M22 10L13 21H20L18 30L27 19H20L22 10Z" fill="#008B83" stroke="#073D39" stroke-width="1.4" stroke-linejoin="round"/>`),
  zhuguangyun: wrapIcon('#F3F8F7', '#DCE9E6', `<circle cx="20" cy="20" r="5" fill="#D88716"/><path d="M20 9V12M20 28V31M9 20H12M28 20H31M12.2 12.2L14.4 14.4M25.6 25.6L27.8 27.8M27.8 12.2L25.6 14.4M14.4 25.6L12.2 27.8" stroke="#073D39" stroke-width="2" stroke-linecap="round"/>`),
  wuyoulianjie: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M14 23C11.5 23 10 21.2 10 19C10 16.8 11.8 15 14 15H18M26 17C28.5 17 30 18.8 30 21C30 23.2 28.2 25 26 25H22" stroke="#073D39" stroke-width="2.2" stroke-linecap="round"/><line x1="16" y1="20" x2="24" y2="20" stroke="#008B83" stroke-width="2.2" stroke-linecap="round"/>`),
  lingmao: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M12 12L17 17H23L28 12L26.5 25L20 29.5L13.5 25L12 12Z" stroke="#008B83" stroke-width="2" fill="#E3F6F1"/><circle cx="20" cy="22" r="2.2" fill="#073D39"/>`),
  kuajie: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M10 24C13 15 27 15 30 24" stroke="#073D39" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="25" r="2.5" fill="#008B83"/><circle cx="28" cy="25" r="2.5" fill="#5FE5CA"/><circle cx="20" cy="16" r="2.5" fill="#073D39"/>`),
  feiv: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M11 13L20 29L29 13" stroke="#073D39" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 13L20 21L24 13" stroke="#008B83" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`),
  tiziyun: wrapIcon('#F3F8F7', '#DCE9E6', `<line x1="14" y1="10" x2="14" y2="30" stroke="#073D39" stroke-width="2.4" stroke-linecap="round"/><line x1="26" y1="10" x2="26" y2="30" stroke="#073D39" stroke-width="2.4" stroke-linecap="round"/><line x1="14" y1="15" x2="26" y2="15" stroke="#008B83" stroke-width="2"/><line x1="14" y1="20" x2="26" y2="20" stroke="#008B83" stroke-width="2"/><line x1="14" y1="25" x2="26" y2="25" stroke="#008B83" stroke-width="2"/>`),
  langwang: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M9 18C12 14 15 14 18 18C21 22 24 22 27 18C28.5 16 30 16 31 17" stroke="#008B83" stroke-width="2.2" stroke-linecap="round"/><path d="M9 24C12 20 15 20 18 24C21 28 24 28 27 24C28.5 22 30 22 31 23" stroke="#073D39" stroke-width="2.2" stroke-linecap="round"/>`),
  lingdongyun: wrapIcon('#F3F8F7', '#DCE9E6', `<circle cx="20" cy="20" r="8.5" stroke="#008B83" stroke-width="2" stroke-dasharray="4 3"/><circle cx="20" cy="20" r="4" fill="#073D39"/><circle cx="27.5" cy="14.5" r="2" fill="#5FE5CA"/>`),
  yinxingren: wrapIcon('#F3F8F7', '#DCE9E6', `<rect x="11" y="11" width="18" height="18" rx="5" stroke="#073D39" stroke-width="2" stroke-dasharray="3 2.5"/><circle cx="20" cy="20" r="4" stroke="#008B83" stroke-width="2"/>`),
  shenxingjiasu: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M11 26L19 18M15 28L25 18M21 12L29 12L29 20" stroke="#073D39" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 18L21 10" stroke="#008B83" stroke-width="2.2" stroke-linecap="round"/>`),
  huanqiuti: wrapIcon('#F3F8F7', '#DCE9E6', `<circle cx="20" cy="20" r="9.5" stroke="#073D39" stroke-width="2"/><ellipse cx="20" cy="20" rx="4.5" ry="9.5" stroke="#008B83" stroke-width="1.8"/><line x1="10.5" y1="20" x2="29.5" y2="20" stroke="#008B83" stroke-width="1.8"/>`),
  shandianshu: wrapIcon('#F3F8F7', '#DCE9E6', `<path d="M12 24C12 18.5 16 14 21.5 14C25.5 14 28.5 16.5 29 20L24 22L27 27H15C13.3 27 12 25.7 12 24Z" fill="#073D39"/><path d="M18 17L22 14L20 19" stroke="#5FE5CA" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`),
  yunjiexian: wrapIcon('#F3F8F7', '#DCE9E6', `<line x1="10" y1="20" x2="30" y2="20" stroke="#008B83" stroke-width="2" stroke-dasharray="3 2"/><rect x="13" y="12" width="14" height="5" rx="2.5" fill="#073D39"/><rect x="13" y="23" width="14" height="5" rx="2.5" fill="#5FE5CA"/>`),
  quanqiuyun: wrapIcon('#F3F8F7', '#DCE9E6', `<circle cx="20" cy="20" r="9" stroke="#008B83" stroke-width="2"/><circle cx="20" cy="11" r="2" fill="#073D39"/><circle cx="28" cy="24" r="2" fill="#073D39"/><circle cx="12" cy="24" r="2" fill="#073D39"/><path d="M20 11L28 24H12L20 11Z" stroke="#073D39" stroke-width="1.5"/>`),
};

for (const [slug, svg] of Object.entries(brandSvgs)) {
  writeFileSync(join(BRANDS_DIR, `${slug}.svg`), svg, 'utf-8');
}

// 3. Raster assets via sharp: apple-touch-icon.png, favicon.ico (32x32 png-wrapped), og-home.webp, og-default.webp
await sharp(Buffer.from(logoMarkSvg))
  .resize(180, 180)
  .png()
  .toFile('public/apple-touch-icon.png');

// Generate 32x32 PNG for favicon.ico (modern browsers & ICO container)
const png32 = await sharp(Buffer.from(logoMarkSvg)).resize(32, 32).png().toBuffer();
// Minimal ICO header (6 bytes) + 1 directory entry (16 bytes) + PNG payload
const icoHeader = Buffer.alloc(22);
icoHeader.writeUInt16LE(0, 0); // reserved
icoHeader.writeUInt16LE(1, 2); // type 1 = ICO
icoHeader.writeUInt16LE(1, 4); // count = 1
icoHeader.writeUInt8(32, 6); // width
icoHeader.writeUInt8(32, 7); // height
icoHeader.writeUInt8(0, 8); // color palette
icoHeader.writeUInt8(0, 9); // reserved
icoHeader.writeUInt16LE(1, 10); // color planes
icoHeader.writeUInt16LE(32, 12); // bpp
icoHeader.writeUInt32LE(png32.length, 14); // image size
icoHeader.writeUInt32LE(22, 18); // offset
writeFileSync('public/favicon.ico', Buffer.concat([icoHeader, png32]));

const makeOgSvg = (title, subtitle) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#F3F8F7"/>
  <rect x="0" y="0" width="300" height="630" fill="#073D39"/>
  <rect x="300" y="0" width="900" height="8" fill="#008B83"/>
  <rect x="56" y="64" width="64" height="64" rx="16" fill="#062F2D" stroke="#5FE5CA" stroke-width="2"/>
  <line x1="70" y1="88" x2="106" y2="88" stroke="#5FE5CA" stroke-width="4" stroke-linecap="round"/>
  <circle cx="95" cy="88" r="6" fill="#062F2D" stroke="#5FE5CA" stroke-width="4"/>
  <line x1="70" y1="106" x2="106" y2="106" stroke="#009C8B" stroke-width="4" stroke-linecap="round"/>
  <circle cx="80" cy="106" r="6" fill="#5FE5CA"/>
  <text x="56" y="185" font-family="sans-serif" font-size="38" font-weight="700" fill="#FFFFFF">机场神器</text>
  <text x="56" y="230" font-family="sans-serif" font-size="20" fill="#5FE5CA">jichangshenqi.wiki</text>
  <text x="56" y="300" font-family="sans-serif" font-size="18" fill="#DCE9E6">查机场 · 比套餐 · 选客户端</text>
  <rect x="360" y="96" width="760" height="438" rx="18" fill="#FFFFFF" stroke="#DCE9E6" stroke-width="2"/>
  <text x="410" y="180" font-family="sans-serif" font-size="44" font-weight="700" fill="#132D2A">${title}</text>
  <text x="410" y="245" font-family="sans-serif" font-size="24" fill="#304744">${subtitle}</text>
  <rect x="410" y="310" width="180" height="56" rx="12" fill="#E3F6F1"/>
  <text x="435" y="346" font-family="sans-serif" font-size="22" font-weight="700" fill="#007A72">30 家品牌</text>
  <rect x="610" y="310" width="180" height="56" rx="12" fill="#E3F6F1"/>
  <text x="635" y="346" font-family="sans-serif" font-size="22" font-weight="700" fill="#007A72">12 款工具</text>
  <rect x="810" y="310" width="200" height="56" rx="12" fill="#FFF6E5"/>
  <text x="835" y="346" font-family="sans-serif" font-size="22" font-weight="700" fill="#D88716">72 篇原创百科</text>
</svg>`;

await sharp(Buffer.from(makeOgSvg('机场推荐榜与套餐对比工作台', '比较机场价格、流量额度与使用条件'))).webp({ quality: 90 }).toFile(join(OG_DIR, 'og-home.webp'));
await sharp(Buffer.from(makeOgSvg('机场神器 · 网络知识与评测中心', '查机场、比套餐、选客户端 — jichangshenqi.wiki'))).webp({ quality: 90 }).toFile(join(OG_DIR, 'og-default.webp'));

console.log('Generated logos, 30 brand icons, favicon, apple-touch-icon, and OG images.');
