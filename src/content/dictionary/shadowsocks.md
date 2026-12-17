---
order: 13
zhName: "Shadowsocks (SS) 协议"
enName: "Shadowsocks AEAD / 2022"
group: "协议与客户端"
oneLiner: "基于 SOCKS5 代理演进而来的轻量对称加密传输协议。"
autoLinkKeywords: ["Shadowsocks"]
relatedTerms: []
relatedTools: ["bandwidth-converter"]
relatedArticles: ["/guides/beginner-airport-encyclopedia/"]
sources: ["IETF / IEEE 公开网络技术标准","机场神器参数整理与数学模型"]
updatedAt: "2026-12-16"
---

## 从流密码时代到现代 AEAD 与 SS-2022

**Shadowsocks (SS) 协议**最初设计为一种剥离了明文握手阶段、直接对载荷施加对称加密的 SOCKS5 衍生代理协议。由于其协议头极简、无需在每次建连时执行非对称公钥签名或复杂 TLS 握手，它在低功耗家用路由器、嵌入式设备以及后端内网隧道转发场景中保持着极高的转发能效比。十余年间，Shadowsocks 经历了从早期裸流加密向现代认证加密（AEAD）及 **Shadowsocks-2022（SIP022）** 的三次重大安全代际跃迁。

## 三代加密机制与 SS-2022 技术革新

### 早期流加密的淘汰原因

初代 Shadowsocks 采用 `RC4-MD5`、`AES-256-CFB`、`ChaCha20` 等纯流加密方式，没有任何完整性校验标签（MAC/Auth Tag）。攻击者截获密文后无需知晓密钥，即可通过精确翻转首部目的地址字节实施**选择密文攻击与流量重定向探测**，迫使服务端向受控地址发包。这类无认证流密码目前已被所有主流客户端内核正式废弃。

### AEAD 时代：Salt 盐值与分块认证

2017 年引入的 **AEAD** 规范（`aes-128-gcm`、`aes-256-gcm`、`chacha20-ietf-poly1305`）为每个 TCP 会话强制加入了随机会话盐（Salt，16 或 32 字节），与预共享主密钥经 `HKDF-SHA1` 派生出该连接专属的子密钥；随后将数据流切分为独立长度块，每一块均采用“2 字节加密长度 + 16 字节长度认证 Tag + 加密载荷 + 16 字节载荷认证 Tag”的严格结构，接收方必须先验签成功才推进后续状态。对于 UDP 数据报，则改为每个报文独立携带随机 Salt 与完整 AEAD Tag，以适应无状态单包传输。

### Shadowsocks-2022（SIP022）的关键升级

经典 AEAD 协议仍存在两点遗留短板：一是用户习惯使用低熵弱口令并通过慢速 MD5 导出密钥，二是首包固定 2 字节加密长度加上重放防御依赖服务端被动缓存大量历史 Salt，给多用户大并发节点带来内存负担。**Shadowsocks-2022**（常见套件为 `2022-blake3-aes-128-gcm`、`2022-blake3-aes-256-gcm`、`2022-blake3-chacha20-poly1305`）做出了系统性重构：

1. **强制高熵二进制 PSK 与 BLAKE3 派生**：弃用自由口令字符串，要求配置经过 Base64 编码的固定长度随机二进制密钥（`aes-128` 对应 16 字节、`aes-256` 与 `chacha20` 对应 32 字节），并使用极速 **BLAKE3** 哈希派生会话密钥。
2. **显式时间戳与严格防重放**：协议头内置 8 字节大端 Unix 时间戳，要求通信双方时钟偏差控制在约 **±30 秒**以内，配合服务端短窗口 Salt 去重，大幅压缩内存状态开销并抵御延迟重放。
3. **首包随机长度填充与 EIH 多用户路由**：要求首个请求数据包附加 `0–900` 字节长度不等的随机 Padding，打散固定首包大小指纹；同时支持可扩展身份头（Extensible Identity Header，EIH），允许服务端在不提前解密全部载荷的前提下通过多级用户子密钥快速索引归属账户，大幅提升多用户场景的可扩展性。

## 适用边界、常见误解与核验方式

| 架构部署位置 | 选用 Shadowsocks 的合理性 | 潜在风险与注意事项 |
| :--- | :--- | :--- |
| [IEPL](/dictionary/iepl/) / [IPLC](/dictionary/iplc/) 专线内网落地段 | 非常适合，AES-NI 硬件加速吞吐极高且几乎零额外 RTT | 外层已有运营商级专线隔离，重点在于降本与省算力 |
| 公网直连高审查环境裸跑 | 较脆弱，缺少标准 TLS 握手或 Web 服务器回落特征 | 建议换用 [Trojan](/dictionary/trojan/)、[VLESS](/dictionary/vless/) 或外挂混淆/TLS 传输 |

用户最常踩入的两个坑分别是**混淆旧密码规范与 SS-2022 PSK 格式**，以及**忽略 2022 版的 30 秒严格时间窗口**。传统 AEAD 密码可以是任意文本字符串，而 SS-2022 必须由服务端按严格字节长度生成标准 Base64 密钥，手动随意拼凑长度不符的字符串会直接导致客户端拒绝解析配置；此外若本地电脑或路由器系统时间与标准 UTC 偏差超过 30 秒，SS-2022 同样会在握手阶段被服务端静默丢弃。

验证当前部署与设备性能时，可在软路由或服务端执行 `openssl speed -evp aes-128-gcm` 或检查 `/proc/cpuinfo` 是否存在 `aes` 指令标志：具备 AES-NI 硬件指令的 x86 与 ARMv8 设备优先选用 `aes-128-gcm` 系列，而不带硬件加速的旧款 MIPS/ARMv7 路由器则应选用 `chacha20-poly1305` 以避免 CPU 满载成为速度瓶颈。同时结合[带宽速度换算](/tools/bandwidth-converter/)与[新手机场入门百科](/guides/beginner-airport-encyclopedia/)核对本地接口与线路的实际带宽利用效率。
