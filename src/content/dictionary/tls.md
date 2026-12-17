---
order: 41
zhName: "TLS 传输层安全协议"
enName: "Transport Layer Security (RFC 8446)"
group: "传输层与安全协议"
oneLiner: "在开放网络上为通信双方提供数据加密、完整性校验与服务器身份认证的标准安全协议。"
autoLinkKeywords: ["TLS"]
relatedTerms: ["https","vless","trojan"]
relatedTools: ["stability-log"]
relatedArticles: ["sudden-disconnection-troubleshooting"]
sources: ["IETF RFC 8446 (The Transport Layer Security Protocol Version 1.3)"]
updatedAt: "2026-12-16"
---

## 密码学三要素：机密性、完整性与身份认证

**TLS 传输层安全协议**（Transport Layer Security）是构建互联网信任基石的核心安全协议，由早期的 SSL 协议经 IETF 接管标准化后演进为 TLS 1.2（RFC 5246）与当前广泛部署的 **TLS 1.3（RFC 8446）**。它在明文传输层之上、具体应用层协议（如 HTTP、SMTP、DNS 或代理负载）之下插入了一层密码学保护壳，解决三个核心问题：

- **机密性（Confidentiality）**：TLS 1.3 彻底淘汰了静态 RSA 密钥交换及 RC4、CBC 等脆弱算法，强制采用基于临时椭圆曲线（如 `X25519` 或 `P-256`）的 ECDHE 密钥协商。即便服务端长期私钥日后不幸泄露，攻击者也无法解密过去截获的历史密文，这被称为**前向保密（Forward Secrecy）**。随后全部应用数据改用高效率的 AEAD 对称算法（`TLS_AES_128_GCM_SHA256` 或适合无 AES 硬件加速移动设备的 `TLS_CHACHA20_POLY1305_SHA256`）加密。
- **完整性（Integrity）**：AEAD 套件在加密的同时自动附带消息认证码（Tag），任何中间路由器对密文的哪怕 1 比特篡改或截断都会导致解密校验立刻失败并断开连接。
- **身份认证（Authentication）**：服务器在握手中发送基于 X.509 标准的数字证书链，客户端利用操作系统或浏览器内置的受信任根证书（Root CA）逐级验证签名、域名通配符（SAN）以及起止有效期，从而确认对端并非伪装的中间人。

## 1-RTT 握手流程与 0-RTT 早期数据权衡

相比 TLS 1.2 需要经过两个完整网络往返（2-RTT）才能发送业务数据的传统流程，TLS 1.3 精简了大量冗余协商步骤，将标准首次握手压低至 **1-RTT**：客户端在首条 `ClientHello` 报文中直接猜测服务器大概率支持的密钥组（通常首选 `X25519`）并预先附上自己的临时公钥 `key_share`；服务端收到后选定密码套件，在回传 `ServerHello` 的同时立即附带加密后的证书、`CertificateVerify` 签名与 `Finished` 消息，客户端校验完毕即可紧接着发送首批加密业务数据。

对于此前刚建立过连接、缓存了会话票据（PSK，Pre-Shared Key）的客户端，TLS 1.3 还允许在重连的 `ClientHello` 中直接挟带 **0-RTT 早期数据**，实现零额外等待发包。不过 0-RTT 数据无法享受完整的前向保密且天然存在**重放攻击（Replay Attack）**风险——攻击者若把截获的 0-RTT 报文原封不动再发一次，服务端可能重复执行请求；因此 0-RTT 仅建议用于幂等查询（例如无副作用的 `GET` 网页读取），而不应用于资金支付或修改状态的 `POST` 操作。

## SNI、ALPN 与现代加密隧道的底层依赖

除了支撑标准的 [HTTPS 超文本传输安全协议](/dictionary/https/) 网页访问与 DoT/DoH 加密解析外，现代代理生态中的 [VLESS 传输协议](/dictionary/vless/) 与 [Trojan 协议](/dictionary/trojan/) 同样深度复用 TLS 1.3 作为外层伪装与加密底座。在这类协议的握手阶段，**SNI（Server Name Indication）** 允许同一个公网 IP 的 443 端口根据明文携带的域名字段托管多个不同站点或代理服务；**ALPN（Application-Layer Protocol Negotiation）** 则协商内层究竟按 `h2` 还是 `http/1.1` 解析。

客户端配置中常见的报错往往并非协议本身失效，而是校验条件被破坏：例如本地电脑系统时钟偏差超过证书有效期会导致全部 TLS 握手直接失败；或者部分用户为了图省事在客户端勾选“跳过证书验证（`skip-cert-verify` / `allowInsecure`）”，这虽然掩盖了服务端自签名或过期证书报错，却等同于主动拆除了防中间人劫持的门锁，应仅限完全可控的本地排障临时使用，排查连接异常步骤可参考[网络突然无法连接如何判断问题来源](/guides/sudden-disconnection-troubleshooting/)。

## 证书与握手诊断方法

判断目标节点或网站究竟协商了哪个 TLS 版本、是否真正跑通证书信任链，最直接的工程工具是 OpenSSL 客户端命令：

```bash
openssl s_client -connect example.com:443 -servername example.com -tls1_3 -brief
```

在返回信息中重点核对四行指标：`Protocol version: TLSv1.3` 确认成功启用 1.3 协议栈；`Ciphersuite: TLS_AES_128_GCM_SHA256`（或 ChaCha20）显示当前使用的 AEAD 套件；`Verification: OK`（非简化模式为 `Verify return code: 0 (ok)`）代表 CA 证书链及域名匹配全部通过；同时核查 `Peer certificate` 起止时间以防证书过期导致突然断连，长期握手机率波动也可记入[网络稳定性记录](/tools/stability-log/)进行对照。
