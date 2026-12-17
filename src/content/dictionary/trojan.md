---
order: 12
zhName: "Trojan 协议"
enName: "Trojan Protocol"
group: "协议与客户端"
oneLiner: "直接运行在标准 HTTPS (TLS) 端口上的轻量代理协议，报文特征贴近常规网页加密流量。"
autoLinkKeywords: ["Trojan"]
relatedTerms: []
relatedTools: ["download-time"]
relatedArticles: ["/guides/airport-vs-vpn-vs-proxy-clients/"]
sources: ["IETF / IEEE 公开网络技术标准","机场神器参数整理与数学模型"]
updatedAt: "2026-12-16"
---

## 伪装为标准 HTTPS 的核心思路

**Trojan 协议**是一套直接寄生于标准 [HTTPS](/dictionary/https/)（[TLS](/dictionary/tls/) over TCP 443）之上的轻量级代理协议。与试图发明复杂混淆字节流来隐藏身份的早期协议不同，Trojan 的设计哲学是“不做任何奇异外观伪装，而是直接成为一台真正的 Web 服务器”——它在连接最外层执行完全合规的 TLS 1.2 或 TLS 1.3 握手，使外部流量特征在握手阶段与正常浏览器访问网页完全一致。

## 协议帧结构与回落防探测原理

### 极简明文内层帧结构

因为传输机密性、完整性以及前向安全性已经由外层标准 TLS 隧道全权承担，Trojan 协议自身内部不再引入任何冗余的对称加密、动态时间戳或复杂协商字段。当客户端与服务端完成 TLS 握手后，客户端发出的第一段应用数据遵循如下固定格式：

1. **56 字节认证摘要**：将用户密码通过 `SHA-224` 计算后转为小写十六进制 ASCII 字符串（固定 56 字节），紧跟回车换行符 `\r\n`。
2. **SOCKS5 风格目的指令**：1 字节命令码（`0x01` 表示 TCP CONNECT，`0x03` 表示 UDP ASSOCIATE）、1 字节地址类型（IPv4、域名或 IPv6）、目标地址与 2 字节大端端口，再次以 `\r\n` 结尾。
3. **原始载荷**：紧随第二个 `\r\n` 之后便是目标连接的裸字节流；对于代理 UDP 流量，则按长度前缀分帧复用在该 TLS 会话内连续传递。

### 密码校验失败时的透明回落（Fallback）

Trojan 抵御主动探测的核心武器在于服务端首包识别后的**无缝透明回落机制**。服务端在接收并解密 TLS 流的首批数据时，会先预读前 58 字节并比对是否存在合法的 `SHA-224` 密钥哈希与 `\r\n` 分隔符：

- **鉴权命中**：服务端立即剥离 Trojan 头部，与用户指定目标地址建立出站连接并开始双向转发。
- **鉴权失败或收到常规 HTTP 请求**：一旦未匹配到任何有效用户密码（例如探测扫描器、普通浏览器直接打开节点域名，或安全审计工具发送探针请求），服务端不会中断连接或返回异常协议错误码，而是将已经读取的字节原封不动连同整条 TCP 流转发至本地监听的 Nginx、Caddy 等常规 Web 服务端口（常见为本机 HTTP 80 或指定回落站点）。在探测方视角下，该节点由始至终都表现为一台配置规范的普通 HTTPS 网站服务器。

## 嵌套开销、证书安全隐患与排查指标

| 对比维度 | Trojan（原生 TCP+TLS） | Trojan + WebSocket + TLS | [VLESS](/dictionary/vless/) + XTLS-Vision |
| :--- | :--- | :--- | :--- |
| 内层 TLS 嵌套处理 | 直接在 TLS 隧道内转发内层 HTTPS | 额外叠加 WebSocket 帧封装头 | Vision 握手期填充并在传输期优化零拷贝 |
| CDN 边缘节点兼容性 | 不支持经过 HTTP CDN 中转 | 可经支持 WS 的 CDN 反向代理转发 | 仅限 WS/gRPC 变体可过 CDN |
| 回落防主动探测能力 | 原生具备，回落至真实网页 | 依赖前端 Web 服务器路径分流 | 搭配 Fallback 或 REALITY 实现 |

使用 Trojan 时存在两项极易被忽视的工程细节。第一，日常访问海外 HTTPS 网站时，原生 Trojan 必然经历**内外双层 TLS 握手**（外层连接代理节点，内层浏览器与目标网站端到端加密），这在绝大多数场景下稳定可靠，但缺乏类似 XTLS-Vision 的内层流量整形与内核零拷贝优化，在百兆以上极高速转发时服务端 CPU 负载略高于具备直通优化的方案。第二，**切勿在客户端长期开启 `skip-cert-verify: true`（跳过证书验证）**。Trojan 的全部安全性建立在外层 TLS 证书链与主机名（SNI）校验之上；一旦关闭证书校验，客户端将完全丧失对中间人攻击（MitM）的防御能力，第三方可轻易伪造任意证书截获内层提交的 56 字节密码哈希并还原出合法凭证。

需要核查 Trojan 节点配置是否健康时，可从以下可验证指标入手：在本地终端运行 `openssl s_client -connect <节点IP或域名>:443 -servername <SNI域名> -alpn h2,http/1.1`，核对返回证书链是否受系统信任、有效期是否正常以及 `Verify return code: 0 (ok)`；同时在浏览器直接访问该节点的伪装域名（若未屏蔽公共访问），观察是否能正常响应常规静态网页而非直接拒绝连接，更多客户端协议对比可参阅[机场、VPN和代理客户端的区别与选择指南](/guides/airport-vs-vpn-vs-proxy-clients/)与[下载耗时计算器](/tools/download-time/)。
