---
order: 42
zhName: "HTTPS 超文本传输安全协议"
enName: "HTTP over TLS (RFC 9110)"
group: "传输层与安全协议"
oneLiner: "在标准 HTTP 协议之下加入 TLS 加密层，确保网页内容在传输过程中不被窃听或篡改。"
autoLinkKeywords: ["HTTPS"]
relatedTerms: ["tls","http3","dns"]
relatedTools: ["stability-log"]
relatedArticles: ["identify-phishing-sites-and-fake-promos"]
sources: ["IETF RFC 9110 (HTTP Semantics)"]
updatedAt: "2026-12-16"
---

## HTTP 与 TLS 的分层封装关系

**HTTPS 超文本传输安全协议**（HTTP over TLS，现行语义定义见 RFC 9110）并不是一套推翻重写的独立应用语言，而是把标准的超文本传输协议（HTTP 请求方法、状态码、头部字段与正文载荷）完整装入 [TLS 传输层安全协议](/dictionary/tls/) 提供的加密通道中运行。早期基于 80 端口的明文 HTTP 如同在公共走廊大声念信，沿途的公共 WiFi 热点、企业网关乃至部分宽带中间设备都可以轻而易举地窥视登录凭据、截取会话 Cookie，甚至向网页 HTML 里强行插入弹窗脚本。引入 TLS 层后，通常监听于 TCP 443 端口的 HTTPS 为浏览器与服务器之间建立了机密性、完整性校验与服务端身份认证三大防线。

对于运行在 UDP 之上的 [HTTP/3 协议](/dictionary/http3/)，安全层并未缺席，而是深度内嵌于 [QUIC 传输协议](/dictionary/quic/) 内部，强制要求基于 TLS 1.3 完成握手，彻底取消了无加密的明文运行模式。

## 连接建立、ALPN 协商与 HSTS 机制

一次完整的 HTTPS 请求并非“直接加密发网页”，而是遵循严格的分层时序：

1. **传输与安全握手**：客户端首先通过 [DNS 域名解析系统](/dictionary/dns/) 取得服务器 IP 并完成 TCP 三次握手；随后在发送任何 HTTP 报文之前，先开展 TLS 握手，在 `ClientHello` 扩展中带入目标域名（SNI）以及支持的应用层协议列表（**ALPN**，如同时声明支持 `h2` 与 `http/1.1`）。
2. **证书链核验与协议选定**：服务端返回由受信任根证书颁发机构（CA）签发链条背书的数字证书，并通过 `ALPN` 选定多路复用的 HTTP/2 或 HTTP/1.1。浏览器核对证书签名、有效期与域名精确匹配无误后，才会把 `GET /` 等 HTTP 请求写入加密流。
3. **HSTS 防降级保护**：攻击者在局域网内可能拦截用户首次输入的明文 `http://` 请求并实施 SSL 剥离（SSL Strip）中间人劫持。为此，严谨的站点会在响应头返回 `Strict-Transport-Security: max-age=31536000; includeSubDomains`（即 HSTS），甚至申请写入浏览器内置的 HSTS Preload 预加载列表，强制客户端在后续访问中本地直接改写为 `https://`，杜绝明文试探窗口。

## 在订阅分发、网页访问与防钓鱼中的边界

在网络服务日常操作中，无论是登录管理面板、校验账号密码，还是通过客户端拉取包含节点列表的订阅链接，使用 HTTPS 均是保护认证凭据不在本地局域网或运营商出口暴露的基本前提。如果订阅地址或注册登录页仅提供明文 `http://`，传输过程中的 Token 随时存在被中间链路嗅探的风险。

然而，浏览器地址栏亮起“锁形图标”只证明“你的终端正在和该域名当前的真实持有者加密通信”，**并不代表该网站背后的运营者合法可信**。如今通过 Let's Encrypt 等自动化 ACME 工具，任何仿冒站点都能在几分钟内为近似拼写的钓鱼域名申请到浏览器完全认可的免费 DV 证书。因此，判别山寨面板或欺诈活动时，依然需要人工逐字符核对主域名拼写，具体核验要点可参照[如何识别仿冒网站与异常优惠活动](/guides/identify-phishing-sites-and-fake-promos/)。此外，HTTPS 隐藏的是 URL 路径、Cookie 与网页正文，传统非加密 SNI 与先前的明文 DNS 查询依然会向中间链路暴露“用户正在连接哪个域名”。

## 常见误解与命令行核验

不少用户误以为网站只要挂上 HTTPS 就会比明文 HTTP 更慢且无法缓存。实际上，凭借 TLS 1.3 的 1-RTT 握手优化以及 HTTP/2、HTTP/3 仅在加密状态下开启的多路复用和头部压缩，现代 HTTPS 页面的并发加载效率通常远高于明文 HTTP/1.1；同时公共 CDN 边缘节点也完全可以在解密终止（TLS Termination）后高效提供缓存加速。排查站点证书、协商版本及 HSTS 部署状态时，可用 `curl` 直接读取握手细节：

```bash
curl -vI --tlsv1.2 https://jichangshenqi.wiki
```

在终端输出中重点检查四项可验证信息：`ALPN: server accepted h2`（协商出的 HTTP 版本）、`SSL connection using TLSv1.3`（实际加密版本）、`SSL certificate verify ok.`（本地 CA 信任链校验结果）以及响应头中是否包含 `strict-transport-security`；若发现高频握手超时，可结合[网络稳定性记录](/tools/stability-log/)比对各时段波动情况。
