---
order: 10
zhName: "VLESS 传输协议"
enName: "VLESS Protocol (Xray / sing-box)"
group: "协议与客户端"
oneLiner: "基于 Xray-core 与 sing-box 生态的轻量级无状态代理传输协议，常搭配 TLS/Reality 使用。"
autoLinkKeywords: ["VLESS"]
relatedTerms: []
relatedTools: ["bandwidth-converter"]
relatedArticles: ["/guides/windows-client-compatibility-guide/"]
sources: ["IETF / IEEE 公开网络技术标准","机场神器参数整理与数学模型"]
updatedAt: "2026-12-16"
---

## 无状态精简设计与加解密解耦

**VLESS 传输协议**诞生于 Xray-core 生态（并被 sing-box 等现代通用内核广泛支持），定位为一种极简、无状态（Stateless）的应用层代理封装协议。在早期代理设计中，协议自身往往同时承担身份认证与对称加密两项职责，这导致当外层已经套用 [TLS](/dictionary/tls/) 时，同一份应用数据在客户端和服务端都会经历毫无必要的“双层加解密”，白白消耗移动设备与软路由的处理器算力。

VLESS 彻底剥离了协议内建的对称加密算法，将机密性、完整性与抗篡改全部委托给外层传输安全协议（标准 TLS、WebSocket+TLS 或 REALITY），自身仅保留结构紧凑的头部校验与指令路由逻辑，从而在架构层面实现了协议职责的清晰拆分。

## 报文格式、XTLS-Vision 与 REALITY 机制

### 精简报文头与零时间依赖

一条标准 VLESS 请求头部仅由以下几个固定或变长字段构成：1 字节协议版本号（目前为 `0`）、16 字节用户唯一标识 `UUID`、1 字节扩展信息（Addons）长度及对应 Protobuf 载荷、1 字节代理指令（TCP、UDP 或 Mux 多路复用）、目的端口及地址类型信息，紧接着便是原始应用载荷；服务端响应头更是精简到仅 2 字节（版本号与 Addons 长度）。不同于 [VMess](/dictionary/vmess/)，VLESS 不依赖系统时间戳动态派生密钥，彻底摆脱了本地时钟偏差超过 90 秒即断连的困扰。

### XTLS-Vision 流控如何解决 TLS-in-TLS 特征

当用户通过运行在 TLS 隧道上的代理访问一个标准 [HTTPS](/dictionary/https/) 网站时，外层加密通道内部实际上嵌套着另一个完整的内层 TLS 握手过程（即 TLS-in-TLS）。传统代理会将内层 TLS 的 ClientHello、ServerHello 等握手分组直接再次分帧加密传输，外层密文数据包的长度分布与往返节奏会暴露明显的“握手中嵌套握手”时序特征。

为应对这一问题，Xray 推出了 **XTLS-Vision（`xtls-rprx-vision`）** 流控机制：

1. **握手期随机填充**：在监测到内层传输处于 TLS 握手阶段时，Vision 会为封装后的密文包注入受控的随机长度填充（Padding），打乱内层握手包的大小与时序轮廓。
2. **握手后直通零拷贝**：一旦识别出内层 TLS 已完成握手并切入加密的 Application Data 阶段，由于外层与内层数据均已属于高熵随机密文，Vision 会停止多余的内层重加密或缓冲，直接将已加密数据交由底层直接转发（在 Linux 服务端支持结合内核 `splice` 实现零拷贝转发），明显降低大流量吞吐时的 CPU 负载。

### REALITY 传输方案的伪装突破

传统 TLS 代理需要节点运营方自行注册域名并签发有效证书，在面对主动探测或域名 SNI 黑名单时维护成本较高。搭配 VLESS 使用的 **REALITY** 协议取消了服务端自备域名与证书的门槛：服务端直接借用目标知名网站（如主流云厂商或大型内容站点的真实域名 `dest`）的对外 TLS 服务作为伪装基底。正常外部探测者发起 TLS 连接时，服务端将握手流量原样透传给真实目标站点，探测方收到的是一张货真价实的第三方权威证书；唯有掌握服务端 X25519 公钥（`pbk`）与 `ShortId`（`sid`）的合法客户端，才会在标准 TLS ClientHello 的 SessionId 字段中注入经密钥协商产生的认证凭证，由服务端核验无误后在本地直接完成 TLS 1.3 握手并接管后续代理隧道。

## 协议生态比较与常见配置排查

| 协议组合 | 是否内建载荷加密 | 对本地时间同步要求 | 典型生态与场景适配 |
| :--- | :--- | :--- | :--- |
| VLESS + TLS (TCP) | 否（全权交由外层 TLS） | 无严格秒级偏差限制 | 通用兼容性高，适合传统部署 |
| VLESS + XTLS-Vision + REALITY | 否（借助外层改进 TLS 1.3） | 无需证书域名，不强依赖时间 | 抗主动探测、高并发低开销主流组合 |
| [VMess](/dictionary/vmess/) + AEAD | 是（需独立加解密计算） | 需保持与标准 UTC 时间误差在 90 秒内 | 兼容旧版内核与 CDN WebSocket 中转 |

由于 VLESS 生态仍在持续迭代，老旧版本客户端（如未更新核心的旧版桌面端或早期路由器插件）往往缺少对 `xtls-rprx-vision` 流控或 REALITY `pbk`/`sid`/`fp`（TLS 指纹模拟，如 `chrome`、`firefox`）字段的解析能力，强行导入会导致连接瞬间报错或静默超时，可参考[Windows电脑客户端兼容性指南](/guides/windows-client-compatibility-guide/)核对内核版本。排查故障时，应逐项核验客户端与服务端的 `UUID` 精确匹配、开启 Vision 时是否严格使用纯 TCP 外层传输（Vision 不支持叠加 WebSocket 或 gRPC）、以及客户端所填 `sni` 是否位于服务端 `serverNames` 白名单且 `shortId` 长度符合十六进制偶数位规范；需要估算不同协议下的传输开销，也可借助[带宽速度换算](/tools/bandwidth-converter/)核对实际吞吐与理论线路上限的差距。
