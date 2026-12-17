---
order: 11
zhName: "VMess 传输协议"
enName: "VMess Protocol"
group: "协议与客户端"
oneLiner: "V2Ray 生态早期设计的加密通信协议，通过时间戳与 UUID 进行双向校验。"
autoLinkKeywords: ["VMess"]
relatedTerms: []
relatedTools: ["stability-log"]
relatedArticles: ["/guides/sudden-disconnection-troubleshooting/"]
sources: ["IETF / IEEE 公开网络技术标准","机场神器参数整理与数学模型"]
updatedAt: "2026-12-16"
---

## 面向防重放设计的加密封装架构

**VMess 传输协议**是 Project V（V2Ray）项目最早推出的核心加密代理协议，旨在提供一套不强制绑定外层 [TLS](/dictionary/tls/) 也能独立保障通信机密性、防篡改与抗重放攻击的端到端信道。与传统将传输通道和数据封装混为一谈的方案不同，VMess 将自身定位为纯粹的“内层加密应用协议”，允许在底层自由替换裸 [TCP](/dictionary/tcp/)、[WebSocket](/dictionary/websocket/)、gRPC 或 HTTPUpgrade 等承载方式，从而具备穿透 [CDN](/dictionary/cdn/) 反向代理与兼容历史客户端的广泛适应力。

## AEAD 演进与时间窗口防重放原理

### 从传统 MD5 认证到 VMess AEAD（`alterId: 0`）

早期版本的 VMess 依赖 `alterId` 参数衍生出一组动态替代 ID，并使用 MD5 散列完成请求头认证与 AES-128-CFB 对载荷加密。然而安全研究先后指出了早期协议在头部明文长度可预测、缺乏完整 AEAD 认证标签以及面对密文篡改时可能触发不同报错时序（Padding/Length Oracle 攻击）等隐患。

为此，现代 V2Ray 与兼容内核（如 Xray-core、[Mihomo](/dictionary/mihomo/)、sing-box）全面强制推行 **VMess AEAD** 规范，核心特征是将 `alterId` 显式设为 `0`：

- 请求头部不再使用旧版 MD5 哈希，而是通过 KDF（密钥派生函数）结合随机指令随机数与用户 `UUID` 派生出 AES-128-GCM 密钥，对指令头及长度段施加认证加密。
- 载荷部分提供 `aes-128-gcm`、`chacha20-poly1305` 与 `auto`（根据硬件是否支持 AES-NI 指令集在 GCM 与 ChaCha20 间自动选择），也可以在已确定由可靠外层 TLS 保护的链路中选用 `none` 或 `zero` 以免除重复加密，但生产环境通常不建议裸 TCP 搭配 `none`。

### 严格时间戳校验与抗重放逻辑

VMess 请求头的认证信息与密钥派生均直接混入了客户端当前的 **UTC Unix 时间戳**。服务端收到新连接请求时，会首先结合本地 UTC 时间前后容忍窗口（标准规范为 **±90 秒**左右，部分旧实现略放宽至 120 秒）尝试验证并解密请求头；同时服务端在内存中维护该时间窗口内已使用过的随机盐值（Nonce/IV）缓存。

这一机制一举实现了两项防护：攻击者即使截获整条历史加密连接并原样重放给服务器，一旦超过 90 秒窗口或命中已消费的盐值缓存便会被直接丢弃；而普通探测流量由于无法生成与当前 UTC 时间同步的合法 AEAD 认证头，服务端会静默关闭或转入预设回落行为，不会回吐可利用的协议报错。

## 典型部署形态、优缺点与故障定位

| 对比维度 | VMess AEAD (`alterId: 0`) | [VLESS](/dictionary/vless/) | [Shadowsocks](/dictionary/shadowsocks/) 2022 |
| :--- | :--- | :--- | :--- |
| 时钟同步敏感度 | 高（误差超 90 秒直接握手失败） | 无（不依赖 UTC 时间戳派生） | 中高（2022 版校验约 30 秒时间差） |
| 协议自带加密能力 | 完整支持 AEAD 独立加密 | 不带加密（必须依赖 TLS/REALITY） | 完整支持 AEAD + BLAKE3 PSK |
| 适配 CDN 中转能力 | 强（常搭配 WebSocket + TLS） | 强（同样支持 WS / gRPC / SplitHTTP） | 较弱（需额外叠加插件才可过 HTTP CDN） |

在实际日常排障中，**本地系统时间偏移是 VMess 连接全部失效的最常见非网络原因**。双系统（Windows 与 Linux）切换时硬件时钟（RTC）的 UTC/本地时间解释冲突、虚拟机休眠唤醒后时钟漂移、或者未开启 NTP 自动对时的老旧路由器，都会让客户端生成滞后或超前数分钟的时间戳，现象上表现为同一组账号在手机上秒连，在电脑上却所有节点同步报错无法握手。此外，在低功耗嵌入式路由器上运行 VMess 时，若未启用硬件 AES-NI 指令集而服务端下发了 `aes-128-gcm` 或客户端错误叠加了旧版 `Mux.Cool` 多路复用，也会带来额外的线程开销与单连接队头阻塞。排查步骤非常直接：在客户端日志中寻找类似 `invalid user` 或握手阶段立即 `EOF` 的提示后，首先核对系统当前 UTC 时间（Windows 检查时间同步服务，Linux 执行 `timedatectl status` 确认 `System clock synchronized: yes`），其次核对配置中的 `alterId` 是否与服务端一致设为 `0`，以及加密方法与传输层 `network`（如 `ws` 路径 `path` 与 `Host` 请求头）是否准确对应，相关排障路径也可参照[网络突然无法连接如何判断问题来源](/guides/sudden-disconnection-troubleshooting/)与[网络稳定性记录](/tools/stability-log/)进行分段确认。
