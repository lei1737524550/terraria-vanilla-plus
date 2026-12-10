# Vanilla+ 远程联机网络协议规范

> 基线：Android V1.18.1 / PC V1.18 · CML1 多候选协议

本文件记录实际源码参数及已知约束，适合作为后续移植和重建的技术基线。数值是此版本默认值，非通用网络标准。配套页面：[交互式网络架构演示](index.html)。

## 目录

- [版本与架构](#scope)
- [网络与端口](#ports)
- [打洞、STUN 与连接时间](#timing)
- [QUIC 传输与分流](#transport)
- [CML1 凭证与认证](#credentials)
- [自定义 UDP 封包与握手](#wire)
- [会话持久化与重连](#recovery)
- [实现原则与验收范围](#implementation)
- [源码溯源](#sources)

<a id="scope"></a>
## 01 版本与架构

本规范以 Android V1.18.1 与 PC V1.18 的实际交付源码为基线，而不是早期信令服务器版本。目标是记录可重建、可互操作的行为；不保证所有 NAT 环境可直连。源代码和跨端测试仍是最终验证依据。

| 参数 / 字段 | 基线值 | 说明 |
|---|---|---|
| Android 引擎 | Go 1.24.0 / quic-go v0.59.0（go.mod 声明） | ARM64；Java 启动子进程；WebView JavaScript Bridge 控制；Foreground Service 尽力保活。 |
| PC 引擎 | Python / aioquic / cryptography | 依赖未在交付包中锁定具体版本；重建时应记录实测版本。 |
| 架构 | P2P + QUIC + TCP Proxy | 游戏 TCP 不修改；房主、成员角色可互换；双方同时尝试 QUIC 客户端和服务端。 |
| 信令 | 手动交换完整 CML1 凭证 | 无专属信令服务器，无 DDNS 必要依赖；STUN 是可选外部地址发现服务，不是中继。 |
| 容量 | 1 名远程成员 / 每端 1 条活动游戏 TCP 桥 | busy 锁限制；不代表 Terraria 原版世界人数上限。 |
| 路径模型 | IPv4 / IPv6 双栈；单条选定 UDP 路径 | 多候选并行探测不是 QUIC 多路径聚合；两条 QUIC 建连方向可以共存。 |

<a id="ports"></a>
## 02 网络与端口

默认端口可以通过引擎参数覆盖，但双方凭证必须记录真实可达端点。房主本地 TCP 与成员代理均使用回环地址；公网只承载 UDP 隧道。

| 参数 / 字段 | 基线值 | 说明 |
|---|---|---|
| P2P UDP 监听端口 | 17801 | Android / PC --udp-port；外部映射端口可能不同。 |
| Terraria 房主 TCP | 7777 | 127.0.0.1:7777；--game-port。 |
| 成员本地 TCP 代理 | 17777 | 127.0.0.1:17777；--local-port；加入游戏时使用。 |
| 局域网发现端口 | UDP 8888 | 发送到 127.0.0.1；并非向互联网广播。 |
| 局域网房间广播间隔 | 1 秒 | Android 成员自动 --discover；PC 需显式 --discover。 |
| 局域网发现 magic | 1010（uint32 LE） | 接着 uint32 LE 游戏代理端口、两个 .NET 风格短字符串（本实现为单字节长度）、11 字节尾部。Android 名称 Cain Room Link / Cain Android，尾部 68 10 01 00 00 00 00 04 00 00 00；PC 复用 quic_test.py 模板。 |
| 最大候选地址数 | 16 | 每个候选为 ip + port，去重；PC 本地候选预留一个 STUN 槽。 |
| Android 最大候选 Socket 数 | 8 | 每个真实网络地址绑定单独 UDP Socket。 |
| 动态目标上限 | 32 | 每个 Android Socket / PC Socket；包括认证探针发现的来源地址。 |
| 端口合法范围 | 1–65535 | 两端 CLI / 凭证校验。 |
| PC Socket | AF_INET6 ::，IPV6_V6ONLY=0 | 失败回退 AF_INET 0.0.0.0；IPv4 目标在双栈 Socket 使用 IPv4-mapped 地址。 |
| Android 网络绑定 | ConnectivityManager + android_setsocknetwork | Wi-Fi / Cellular / Ethernet，要求 INTERNET capability，排除 VPN；传递 NetworkHandle，再通过 NDK 绑定 fd。 |
| 地址过滤 | 公网 IPv6 / 公网 IPv4 / RFC1918 IPv4 | 排除 ULA、链路本地、回环、VPN 虚拟接口；Android 可绑定 CGNAT 本地地址用于 STUN，但不直接公布该地址。PC 依赖 OS 路由，不保证绕过 VPN。 |

<a id="timing"></a>
## 03 打洞、STUN 与连接时间

打洞脉冲 350 ms 是实现参数，不是 QUIC 标准。初始阶段每个兼容候选发送一次 P；选定路径后继续发送空 P 保活。应答与提名可能增加实际报文数。当前 Go 保活循环会对 target 和 peer 分别发送空 P（两者相同时可能重复）；PC 在两者不同才额外发送。2.86 Hz 是脉冲频率，不是总包速率。

| 参数 / 字段 | 基线值 | 说明 |
|---|---|---|
| UDP 打洞间隔 | 350 ms | 初始立即发送，此后每轮脉冲。 |
| UDP 打洞频率 | 约 2.86 Hz | 1000 / 350；按每候选每脉冲计算。 |
| 单轮探测次数 | 约 58 次 / 候选 | 20 秒内理论值（含首次立即发送）；调度、失败或提前成功会改变次数。 |
| UDP 初次探测超时 | 20 秒 | --timeout 可设置 5–600 秒；自动重连固定 20 秒 / 轮。 |
| STUN 探测超时 | 2.5 秒 | 解析服务器地址后开始；不包含 DNS 时间。 |
| STUN 请求重试间隔 | 450 ms | 每轮向解析到的服务器发送同一 transaction ID。 |
| STUN DNS 查询超时 | 3 秒 | 仅 IPv4 DNS 结果；每个服务器最多采用 2 个解析结果。 |
| STUN 服务器 1 | stun.cloudflare.com:3478 | 源码内置；可用性取决于网络。 |
| STUN 服务器 2 | stun.l.google.com:19302 | 源码内置；可用性取决于网络。 |
| STUN 映射维护间隔 | 10 秒 | 仅等待手动交换期间；选定路径前停止，不刷新已发布凭证。 |
| QUIC 单向建连超时 | 25 秒 | Go dial context / HandshakeIdleTimeout；PC wait_connected。 |
| QUIC 整体建连上限 | 35 秒 | 路径确认后等待至少一条经过 HELO 的可用 QUIC 连接。 |
| QUIC 心跳间隔 | 5 秒 | Go KeepAlivePeriod；PC 主动发起的连接每轮 ping，等待响应后再 sleep。 |
| PC QUIC ping 等待上限 | 10 秒 | ping 超时关闭主动连接；被动方向不单独设置同样的 ping 循环。 |
| QUIC 空闲超时 | 30 秒 | 双方配置。 |
| 连接存活检查间隔 | 2 秒 | 至少一条 QUIC 连接存活即继续。 |
| 自动重连轮次间隔 | 2 秒 | 上一轮失败后等待，再建立下一轮。 |
| 房主本地 TCP 连接超时 | 5 秒 | 连接 127.0.0.1:7777（默认）。 |
| 应用层握手超时 | 8 秒 | HELO / JOIN 及 OK / NO；Go 使用流 deadline，PC 使用读取超时。 |
| Android 探针读取轮询 | 100 ms | 每个候选 Socket；探测接收缓冲 2048 B，事件队列 256。 |
| PC 探针接收异常退避 | 50 ms | 避免 OSError 紧循环；探针接收缓冲 2048 B。 |
| PC TCP 关闭等待 | 2 秒 | close_tcp；超时忽略。 |
| Android 服务检查 | 1 秒 | 前台服务监视引擎状态，不保证抵抗系统清理。 |

<a id="transport"></a>
## 04 QUIC 传输与分流

所有数据使用同一个已完成打洞的 UDP Socket。C / S 只是 QUIC 客户端与服务端方向，不等于房主 / 成员。

| 参数 / 字段 | 基线值 | 说明 |
|---|---|---|
| 加密协议 | TLS 1.3 | QUIC 握手；Go MinVersion TLS13。 |
| Android 初始 QUIC 包大小 | 1200 Bytes | InitialPacketSize；不是所有 QUIC 包的绝对长度上限。外层另加 21 B（1200 B QUIC 数据报封装后为 1221 B UDP payload）。 |
| PC QUIC 最大数据报大小 | 1200 Bytes | max_datagram_size。 |
| Android 路径 MTU 探测 | 关闭 | DisablePathMTUDiscovery=true。 |
| Android 最大入站双向流数 | 16 | MaxIncomingStreams；PC 未显式设置相同上限。 |
| Android 入站单向流 | 禁用 | MaxIncomingUniStreams=-1。 |
| Android 数据分流队列容量 | 512 个数据包 / 方向 | 两个逻辑 channel，各自缓冲；满则丢弃。 |
| Android UDP 分流接收缓冲 | 65535 B | mux.read。 |
| PC 游戏流搬运块 | 65536 B | quic_test.py pump；TCP 与 QUIC 双向复制。 |
| ALPN | cain-manual-link-v1 | 互操作必须一致；不要使用旧测试 ALPN。 |
| TLS 验证名称 / SNI | cain-test.local | 仅用于证书验证，不通过 DNS 寻址。 |
| PC QUIC Retry | true | QuicServer(retry=True)；Go 未显式设置同样选项。 |
| 流协议 | HELO → OK；JOIN → OK / NO | 同一连接允许双向开流；只在至少一条已认证连接就绪时提供代理。 |

<a id="credentials"></a>
## 05 CML1 凭证与认证

凭证必须通过可信渠道手动交给预期对端。Base64URL 不是加密；双方 nonce 可被拿到凭证的人读取。TLS 证书与 HMAC 不等于账号认证。

| 参数 / 字段 | 基线值 | 说明 |
|---|---|---|
| 协议版本 | CML1 / JSON v=1 | V1.18 要求非空 candidates；虽然保留 CML1 前缀，早期单地址凭证不能互通。 |
| 编码 | UTF-8 JSON + Base64URL 无填充 | 去除空白；发出时不带 = 填充。 |
| 起止标记 | START: / :END | 完整形式 START:CML1.<base64url>:END；也支持无标记 CML1。 |
| 凭证字段 | v, role, ip, port, nonce, expires, ca, candidates | role=host 或 guest；ip/port 是主候选；candidates=[{ip,port},…]；expires 为 Unix 秒；ca 为 PEM 根证书。 |
| 凭证有效期 | 3600 秒 | 生成时 now+3600；不自动续期。 |
| 凭证解码时间容差 | now−30 秒 至 now+3700 秒 | 校验窗口；恢复缓存额外要求当前时间小于双方 expires。 |
| TLS 证书有效期 | 24 小时 | NotAfter=now+24h；NotBefore=now−5 分钟。 |
| 椭圆曲线 | ECDSA P-256 | 临时 CA 和叶证书独立生成；SHA-256 签名；CA pathLen=0；叶证书 SAN=cain-test.local / serverAuth。 |
| 随机 Nonce 长度 | 32 Bytes（64 个十六进制字符） | 双方分别生成密码学随机数；nonce 位于凭证内。 |
| 会话密钥派生 | SHA-256 / 32 Bytes | SHA256(ASCII("Cain Manual Link v1") \|\| 0x00 \|\| host_nonce 原始32B \|\| guest_nonce 原始32B)。 |
| UDP 数据认证 | HMAC-SHA256 | key 为上述会话密钥；HMAC 覆盖 5 字节头与 payload，不包括 tag 本身。 |
| HMAC 截断长度 | 16 Bytes | 取 SHA-256 HMAC 前16B；常量时间比较；拒绝同角色及错误 magic/type。 |
| UDP 打洞随机挑战长度 | 16 Bytes | 每轮重新生成；应答 / 提名 / 确认为两个挑战拼接 32B。 |
| 凭证最大长度 | 12000 字符 | 去空白及外部 START/END 后的 CML1 字符串长度上限。 |
| CA PEM 最大长度 | 5000 字符 | Go 解码需能加入证书池；PC 解码检查 PEM 前缀，实际证书验证在 QUIC 配置。 |
| Android 输入长度边界 | 12020 / 16384 | Java bridge 最大 12020 字符；Go stdin Scanner 最大 16384 B。 |
| 会话缓存文件大小上限 | 64 KiB（65536 B） | 读取限制；实际缓存保存的是身份、凭证及私钥。 |

<a id="wire"></a>
## 06 自定义 UDP 封包与握手

所有自定义封包字段为字节序列；没有额外长度字段，使用 UDP 数据报边界。固定头开销 21 Bytes，不包括 UDP/IP 头。

| 参数 / 字段 | 基线值 | 说明 |
|---|---|---|
| offset 0–2 | CL1（3 B） | ASCII magic，十六进制 43 4c 31。 |
| offset 3 | H / G（1 B） | 发送者游戏角色：Host / Guest，不是 QUIC 客户端与服务端。 |
| offset 4 | P / A / N / K / C / S（1 B） | 报文类型。 |
| offset 5–20 | HMAC tag（16 B） | HMAC-SHA256(key, header[0:5] \|\| payload) 的前16B。 |
| offset 21… | Payload（可变） | 完整 QUIC 数据报或探针内容。 |
| P：探针 | 16 B challenge；连接后 0 B | 初始 P 包携带本轮发送方 challenge；保活 P 为空。 |
| A：应答 | 32 B；连接后 0 B | 初始 A = 接收到的 P challenge \|\| 应答方 challenge；保活 A 为空。 |
| N：路径提名 | 32 B | 仅成员发送，内容 guest_challenge \|\| host_challenge，取第一个有效 A；350 ms 重发。 |
| K：路径确认 | 32 B | 房主验证 N 的第二段为本轮自己的 challenge 后原样回送；成员检查来源及内容；房主 mux 对重复相同 N 继续回 K。 |
| C：QUIC 客户端数据 | 完整 QUIC 数据报 | 发送端 client channel → 对端 server channel。 |
| S：QUIC 服务端数据 | 完整 QUIC 数据报 | 发送端 server channel → 对端 client channel。 |
| HELO：应用握手 | ASCII 4 B | QUIC 发起方打开双向流，发送 HELO；接收方回 OK，保持控制流。 |
| JOIN：游戏接入 | ASCII 4 B | 成员在已认证 QUIC 上新开流；房主建立本地 TCP 后回 OK。 |
| OK / NO：应答 | ASCII 2 B | OK=接受；NO=角色不匹配、房主未开世界、已有活动连接或无效指令。JOIN/OK 后为 Terraria 原始 TCP 字节流，无额外自定义分帧。 |
| STUN magic cookie | 0x2112a442 | RFC 8489 基础 Binding，无专属服务协议。 |
| STUN 请求 | 20 B，type=0x0001，length=0 | 8 B 固定头 + 12 B 随机 Transaction ID；网络字节序。 |
| STUN 应答 | 0x0101 / XOR-MAPPED-ADDRESS 0x0020 | 校验源服务器、cookie、transaction ID、长度和填充；XOR port 使用 cookie 高16位；IP 使用 cookie 或 cookie+transaction ID；仅接受有效公网映射。 |

<a id="recovery"></a>
## 07 会话持久化与重连

自动重连恢复的是通信隧道，不是被系统终止的 Terraria 游戏世界，也不保证旧 TCP 流无缝迁移。原网络地址改变时重新交换凭证是当前设计允许的行为。

| 参数 / 字段 | 基线值 | 说明 |
|---|---|---|
| Android 会话元信息 | cain_remote_session.json | getNoBackupFilesDir()；role / manualAddress；AtomicFile 写入。 |
| Android 引擎身份缓存 | cain_remote_identity.json | getNoBackupFilesDir()；own、peer、established、leaf（DER）、private_key（PKCS#8 DER）；Go JSON 将字节数组编码为 Base64。 |
| PC 缓存目录 | ~/.local/state/cain-manual-link/ | 目录 0700；<role>-<udp_port>.json；own、peer、cert PEM、private_key PEM、udp_port、established；文件 0600。 |
| 缓存写入 | 临时文件 + fsync + 原子 rename | Android Go 0600；PC 文件锁防止同角色同端口并发覆盖。 |
| 启动恢复 | 复用原双方凭证、原叶证书与私钥 | 检查角色、有效期、协议候选字段；PC 还校验 UDP 端口。 |
| 自动重连 | 20 秒探测轮次 + 2 秒间隔 | 首次未成功时直接报错；已建立或从保存会话恢复时持续尝试，直到过期、用户断开或不可恢复错误。 |
| 主动断开 | Android 清除两份缓存；PC Ctrl+C / --fresh | 不再自动恢复旧会话；重新生成凭证。 |
| 系统清理 | 允许进程被杀死 | 重新进入启动器后恢复；Foreground Service 不是绝对保活。 |
| 网络切换 | 不承诺透明切换 | 复用旧候选可能失效；重新交换凭证；不宣称任意 NAT / UDP 封锁可穿透。 |

<a id="implementation"></a>
## 08 实现原则与验收范围

### 连接顺序

双方收集候选地址 → 生成各自凭证 → 手动交换 → HMAC 双向 P/A 探测 → 成员 N、房主 K → 在选定 Socket 上建立双向 QUIC 连接 → HELO/OK → 成员本地 TCP 代理接受游戏连接 → JOIN/OK → 原始游戏数据。

### 同一 Socket 原则

STUN、初次探测及 QUIC 必须复用同一个候选 Socket；Android 关闭未选中 Socket。初次探测只向地址族兼容的候选发送，认证来源也可加入目标集合。连接后仅接受选定端点的 QUIC 数据。

### 证书与身份边界

每端创建自己的临时 CA 与叶证书，交换的是 CA 公钥证书，不是私钥；出站 TLS 信任对端 CA 并验证名称。入站 TLS 不强制客户端证书，双方通过外层 HMAC 和手动凭证关联认证。切勿公开真实凭证、会话私钥或缓存。

### 可复现与兼容

协议字段、magic、ALPN、密钥派生、字节顺序、角色及状态机必须一致。端口和超时是实现默认值，可在兼容范围内配置。重建时先测 Go/Python 封包一致性，再测 IPv4/IPv6、双方角色、真实游戏桥接与恢复。

### 验收边界

用户报告：Wi-Fi 与移动数据分别测试成功，双向角色联机、原网络清理后台后重连、主动断开、规则模式 VPN 均正常；未独立确认所有网络实际使用的地址族、严格双 NAT、双方同时重启、长时间压力或多成员。Wi-Fi 生成凭证再切移动数据可能失败，符合当前限制。

### 历史方案

早期 DDNS、中心化房间号信令和 Termux/Python Android 原型仅为实验阶段；最终 Android 端不依赖 Termux 运行。PC 仍使用 Python。

<a id="sources"></a>
## 09 源码溯源

以下 SHA-256 对应本次实际读取的交付 ZIP，用于辨认基线，不是已安装 APK 的哈希。

- **Android**：`Terraria_Android_v1.18.1.zip`
  - SHA-256：`82f8b89e6fdb224dca9e2bb5d328d43c51c9dcf093dc0ad17913ab09c439eac8`
  - 文件：cain_startup_patch/native_remote/{protocol.go,candidates.go,select_path.go,mux.go,main.go,session_state.go,bind_android.go,go.mod}；ModManagerActivity.java
- **PC**：`Terraria_PC_v1.18.zip`
  - SHA-256：`60df077dbb51c916b08150c4ca853240de4a767097fb4ab5dda0c4f619d4dec8`
  - 文件：manual_link.py、network_paths.py、quic_test.py
- **原演示**：`Vanilla_P2P_Demo.zip`
  - SHA-256：`13fcc8ab71ff53fe210da871cdf0f4f2594ed4be269b25e08c4f748fa16832b0`
  - 文件：index.html；README.txt

参考标准：[RFC 9000（QUIC）](https://www.rfc-editor.org/rfc/rfc9000) · [RFC 9001（QUIC TLS）](https://www.rfc-editor.org/rfc/rfc9001) · [RFC 8489（STUN）](https://www.rfc-editor.org/rfc/rfc8489) · [RFC 8445（ICE）](https://www.rfc-editor.org/rfc/rfc8445)。本实现采用自定义候选探测和提名，不是完整 ICE 实现。
