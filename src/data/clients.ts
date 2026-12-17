export interface ClientPlatformInfo {
  id: string;
  platform: string;
  slug: string;
  coreSupport: string[];
  recommendedClients: {
    name: string;
    category: '图形界面' | '内核/组件' | '路由插件';
    protocols: string[];
    releaseChannel: string;
    notes: string;
  }[];
  setupSteps: string[];
  cautions: string[];
  guideSlug: string;
  lastChecked: string;
}

export const CLIENTS: ClientPlatformInfo[] = [
  {
    id: 'windows',
    platform: 'Windows',
    slug: 'windows',
    coreSupport: ['Mihomo (Clash.Meta)', 'sing-box', 'Xray-core'],
    recommendedClients: [
      {
        name: 'Clash Verge Rev',
        category: '图形界面',
        protocols: ['VLESS', 'Trojan', 'Shadowsocks', 'VMess', 'Hysteria2'],
        releaseChannel: 'GitHub Releases (开源社区维护)',
        notes: '支持 Mihomo 内核、TUN 虚拟网卡模式与系统代理切换，适配 Windows 10/11。',
      },
      {
        name: 'v2rayN',
        category: '图形界面',
        protocols: ['VLESS', 'VMess', 'Trojan', 'Shadowsocks', 'Hysteria2'],
        releaseChannel: 'GitHub Releases',
        notes: '支持 Xray-core 与 sing-box 多内核切换，适合需要精细分流与节点测试的用户。',
      },
    ],
    setupSteps: [
      '从项目官方发布页下载对应系统架构（x64 或 ARM64）的安装包。',
      '在机场控制台复制标准订阅链接，优先确认与客户端兼容的订阅格式。',
      '导入订阅并更新配置文件后，根据需求选择系统代理或 TUN 模式。',
    ],
    cautions: [
      '关闭客户端前建议先关闭系统代理开关，避免浏览器保留无效代理端口导致无法上网。',
      '若使用杀毒软件或公司防火墙，可能需要放行内核进程或虚拟网卡驱动。',
    ],
    guideSlug: 'windows-client-compatibility-guide',
    lastChecked: '2026-12-16',
  },
  {
    id: 'macos',
    platform: 'macOS',
    slug: 'macos',
    coreSupport: ['Mihomo (Clash.Meta)', 'sing-box', 'Xray-core'],
    recommendedClients: [
      {
        name: 'Clash Verge Rev (macOS)',
        category: '图形界面',
        protocols: ['VLESS', 'Trojan', 'Shadowsocks', 'VMess'],
        releaseChannel: 'GitHub Releases',
        notes: '区分 Apple Silicon (arm64) 与 Intel (x86_64) 安装包，支持增强模式。',
      },
      {
        name: 'sing-box (macOS GUI / SFM)',
        category: '内核/组件',
        protocols: ['VLESS', 'Hysteria2', 'Trojan', 'Shadowsocks'],
        releaseChannel: 'App Store / GitHub Releases',
        notes: '原生网络扩展集成度高，资源占用较低，适合长期后台运行。',
      },
    ],
    setupSteps: [
      '确认 Mac 芯片架构（M 系列选 arm64，Intel 选 x64）。',
      '首次开启增强模式或 TUN 时，按系统提示在「隐私与安全性」中授予网络扩展权限。',
      '如在终端使用命令行工具，需单独检查 HTTP_PROXY / HTTPS_PROXY 环境变量。',
    ],
    cautions: [
      '系统休眠唤醒后若出现连接停滞，可先切换节点或重新载入配置。',
    ],
    guideSlug: 'macos-client-and-chip-architecture',
    lastChecked: '2026-12-16',
  },
  {
    id: 'iphone',
    platform: 'iPhone',
    slug: 'iphone',
    coreSupport: ['iOS NetworkExtension', 'sing-box', 'Xray'],
    recommendedClients: [
      {
        name: 'Shadowrocket',
        category: '图形界面',
        protocols: ['VLESS', 'VMess', 'Trojan', 'Shadowsocks', 'Hysteria2'],
        releaseChannel: '非中国大陆区 App Store（付费应用）',
        notes: 'iOS 常用轻量客户端，支持多种订阅格式与本地规则分流。',
      },
      {
        name: 'Stash / Loon',
        category: '图形界面',
        protocols: ['VLESS', 'Trojan', 'Shadowsocks', 'VMess'],
        releaseChannel: '非中国大陆区 App Store',
        notes: '侧重规则兼容与策略组可视化管理。',
      },
    ],
    setupSteps: [
      '在非中国大陆区 App Store 确认应用开发者与正版标识后再下载。',
      '通过机场后台一键导入或粘贴订阅链接，首次连接需允许添加 VPN 配置。',
    ],
    cautions: [
      '请勿使用来历不明的共享 Apple ID 登录 iCloud，仅可在 App Store 商店层按正规流程管理应用。',
    ],
    guideSlug: 'iphone-network-client-faq',
    lastChecked: '2026-12-16',
  },
  {
    id: 'android',
    platform: 'Android',
    slug: 'android',
    coreSupport: ['Mihomo', 'sing-box', 'Xray-core'],
    recommendedClients: [
      {
        name: 'Clash Meta for Android (CMFA)',
        category: '图形界面',
        protocols: ['VLESS', 'Trojan', 'Shadowsocks', 'VMess', 'Hysteria2'],
        releaseChannel: 'GitHub Releases',
        notes: '支持分应用代理、配置文件定时更新与多订阅切换。',
      },
      {
        name: 'v2rayNG',
        category: '图形界面',
        protocols: ['VLESS', 'VMess', 'Trojan', 'Shadowsocks'],
        releaseChannel: 'GitHub Releases / Google Play',
        notes: '兼容通用订阅与节点分享链接，适合需要简洁开关的用户。',
      },
    ],
    setupSteps: [
      '优先下载 arm64-v8a 架构版本（绝大多数现代 Android 手机适用）。',
      '在系统电池优化设置中将客户端设为「不受限制」，防止后台被系统休眠切断。',
    ],
    cautions: [
      '国内部分手机品牌系统对后台 VPN 进程清理较严格，需锁定后台卡片并关闭省电限制。',
    ],
    guideSlug: 'android-client-and-system-compatibility',
    lastChecked: '2026-12-16',
  },
  {
    id: 'ipad',
    platform: 'iPad',
    slug: 'ipad',
    coreSupport: ['iPadOS NetworkExtension'],
    recommendedClients: [
      {
        name: 'Shadowrocket (iPad 兼容)',
        category: '图形界面',
        protocols: ['VLESS', 'Trojan', 'Shadowsocks', 'VMess'],
        releaseChannel: '非中国大陆区 App Store',
        notes: '与 iPhone 共享购买记录，大屏查看节点延迟与流量统计更直观。',
      },
      {
        name: 'sing-box for Apple',
        category: '内核/组件',
        protocols: ['VLESS', 'Hysteria2', 'Trojan', 'Shadowsocks'],
        releaseChannel: 'App Store',
        notes: '支持 iCloud 同步配置，适合 iPhone 与 iPad 协同使用。',
      },
    ],
    setupSteps: [
      '检查购买账号与主用设备是否一致，避免重复购置。',
      '若同时在 iPad 与电脑使用同一订阅，需确认服务商的同时在线设备数限制。',
    ],
    cautions: [
      '部分仅允许单设备或限制设备数的机场，在 iPad 与手机同时开启时可能触发连接限制。',
    ],
    guideSlug: 'ipad-network-subscription-notes',
    lastChecked: '2026-12-16',
  },
];
