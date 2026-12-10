
(()=>{
'use strict';
const $=id=>document.getElementById(id);const steps=[...document.querySelectorAll('[data-step]')],nets=[...document.querySelectorAll('[data-net]')];
const t=(zh,en)=>window.remoteLocale.t(zh,en);
let net='v4',stage=5,swapped=false,timer=null;
const detailsZh=[
 ['收集网络候选地址','识别可用的局域网 IPv4、公网 IPv6 等端点。IPv4 Socket 可通过外部 STUN 查询映射地址及端口；不要求专属信令服务器。','Wi-Fi / Mobile → UDP sockets\nIPv4 → STUN → mapped endpoint\nIPv6 → global address'],
 ['生成 CML1 凭证','每端生成临时 TLS 证书、随机认证参数与候选端点列表，编码为可复制的 Base64URL 字符串。Base64 是编码，不是加密。','START:CML1.<base64url>:END\n{ role, candidates, nonce,\n  expires, ca, ... }'],
 ['手动交换凭证','通过剪贴板或聊天工具交换完整凭证，双方获得对方地址、端口及证书信息。这里没有中心化房间号或信令服务。','Host code → Guest\nGuest code → Host\nVerify role / expiry / certificate'],
 ['认证探测与路径确认','从同一 UDP Socket 向对方候选端点发送认证探针。成员选择已确认的双向路径，房主确认；失败时约 20 秒初次探测超时。','UDP probes ⇄ HMAC-SHA256\nCandidate path nomination\nHost acknowledgment'],
 ['QUIC 握手','在确认的 UDP 路径上建立 QUIC 连接，使用 TLS 1.3 及交换的证书校验身份。两端均可发起连接。','QUIC over UDP\nTLS 1.3 · certificate validation\nSecure bidirectional streams'],
 ['本地 TCP 代理','成员连接本地代理，游戏数据通过 QUIC 隧道传至房主原版 TCP 端口。游戏自身无需理解 QUIC。','Guest TCP 127.0.0.1:17777\n  ⇄ QUIC / UDP\nHost TCP :7777']
];
const detailsEn=[
 ['Discover network candidates','Identify available LAN IPv4, global IPv6 and other endpoints. IPv4 sockets can query external STUN servers for mapped addresses and ports; no dedicated signaling server is required.'],
 ['Generate CML1 credentials','Each peer generates a temporary TLS certificate, random authentication parameters and a candidate list, encoded as a copyable Base64URL string. Base64 is encoding, not encryption.'],
 ['Exchange credentials manually','Exchange full credentials through a clipboard or chat app. Both peers obtain the other peer’s addresses, ports and certificate information. There is no centralized room code or signaling service.'],
 ['Authenticated probing and path confirmation','Send authenticated probes from the same UDP socket to the peer’s candidates. The guest nominates a confirmed bidirectional path and the host acknowledges it. Initial discovery times out after about 20 seconds on failure.'],
 ['QUIC handshake','Establish QUIC over the confirmed UDP path. TLS 1.3 and exchanged certificates verify peer identity. Both peers may initiate connections.'],
 ['Local TCP proxy','The guest connects to its local proxy. Game traffic passes through the QUIC tunnel to the host’s vanilla TCP port. The game itself does not need to understand QUIC.']
];
function effective(){return net==='blocked'?Math.min(stage,3):stage}
function stop(){if(timer!==null){clearInterval(timer);timer=null}$('playText').textContent=t('播放演示','Play demo');$('playIcon').setAttribute('href','#i-play')}
function render(){const s=effective(),fail=net==='blocked'&&s===3,ip=net==='v6'?'IPv6':'IPv4';nets.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.net===net)));steps.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===s));b.classList.toggle('done',i<s);b.disabled=net==='blocked'&&i>3});const d=detailsZh[s];const e=detailsEn[s];$('detailTitle').textContent=fail?t('没有可达的 UDP 路径','No reachable UDP path'):t(d[0],e[0]);$('detailText').textContent=fail?t('此处模拟严格 NAT 或 UDP 被阻断。STUN 可以发现映射，但不能保证穿透；当前版本未实现中继，因此不能继续 QUIC 握手。','This simulates strict NAT or blocked UDP. STUN discovers mappings but cannot guarantee traversal. No relay is implemented, so the QUIC handshake cannot proceed.'):t(d[1],e[1]);$('detailCode').textContent=fail?'UDP probe timeout\nNo confirmed path\nQUIC not started':d[2];$('detailCode').dataset.error=String(fail);$('tunnel').dataset.state=fail?'failed':s===5?'active':s>=3?'probe':'idle';$('tunnelLabel').textContent=fail?t('直连不可用','Direct path unavailable'):s===5?t('P2P 直连隧道','Direct P2P tunnel'):s===4?t('加密握手','Encrypted handshake'):s===3?t('UDP 路径探测','UDP path probing'):t('等待路径确认','Awaiting path confirmation');$('tunnelTitle').textContent=fail?'Timeout':s>=4?'QUIC':s===3?'UDP':'P2P';$('tunnelMeta').textContent=fail?t('无中继 · 连接失败','No relay · Connection failed'):s>=4?'UDP · '+ip+' · TLS 1.3':s===3?t('双向探测 · ','Bidirectional probes · ')+ip:t('尚未建立数据通道','Data path not established');$('status').dataset.kind=fail?'fail':s===5?'ok':'wait';$('statusText').textContent=fail?t('UDP 探测超时 · 无可用路径','UDP probe timeout · No reachable path'):s===5?t('P2P 已连接 · ','P2P connected · ')+ip:[t('收集候选地址…','Discovering candidates…'),t('凭证生成完成','Credentials generated'),t('等待交换凭证','Awaiting credential exchange'),t('确认 UDP 路径…','Confirming UDP path…'),t('QUIC 握手中…','QUIC handshake…')][s];}
function roles(){for(const [side,pc] of [['left',swapped],['right',!swapped]]){$(side+'Name').textContent=pc?'PC':'Android';$(side+'Icon').setAttribute('href',pc?'#i-pc':'#i-phone');$(side+'Stack').textContent=pc?'Python / aioquic':'Go / quic-go · ARM64'}}
nets.forEach(b=>b.addEventListener('click',()=>{stop();net=b.dataset.net;stage=net==='blocked'?3:5;render()}));steps.forEach(b=>b.addEventListener('click',()=>{stop();stage=Number(b.dataset.step);render()}));$('swap').addEventListener('click',()=>{swapped=!swapped;roles()});$('reset').addEventListener('click',()=>{stop();stage=0;render()});$('play').addEventListener('click',()=>{if(timer!==null){stop();return}stage=0;render();$('playText').textContent=t('暂停','Pause');$('playIcon').setAttribute('href','#i-pause');timer=setInterval(()=>{stage++;render();if(stage>=(net==='blocked'?3:5))stop()},1450)});
$('theme').addEventListener('click',()=>{const root=document.documentElement;const dark=root.dataset.theme==='dark'||(root.dataset.theme==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches);root.dataset.theme=dark?'light':'dark';$('themeIcon').setAttribute('href',dark?'#i-moon':'#i-sun')});if(matchMedia('(prefers-color-scheme:dark)').matches)$('themeIcon').setAttribute('href','#i-sun');window.addEventListener('remote-language-change',()=>{render();$('playText').textContent=timer===null?t('播放演示','Play demo'):t('暂停','Pause')});roles();render();
})();


