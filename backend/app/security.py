import asyncio
import ipaddress
import socket
from urllib.parse import urlparse

from app.config import settings


def _is_blocked_ip(host: str) -> bool:
    try:
        ip = ipaddress.ip_address(host)
    except ValueError:
        return False

    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def _resolve_host(hostname: str) -> set[str]:
    infos = socket.getaddrinfo(hostname, None, type=socket.SOCK_STREAM)
    return {info[4][0] for info in infos}


async def validate_scan_target(url: str) -> None:
    if settings.allow_private_targets:
        return

    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise ValueError("目标 URL 必须是有效的 http/https 地址")

    if parsed.username or parsed.password:
        raise ValueError("目标 URL 不允许包含用户名或密码")

    hostname = parsed.hostname.rstrip(".")
    if hostname.lower() in {"localhost", "localhost.localdomain"}:
        raise ValueError("出于安全考虑，默认禁止扫描 localhost")

    if _is_blocked_ip(hostname):
        raise ValueError("出于安全考虑，默认禁止扫描内网、本机或保留地址")

    try:
        resolved_ips = await asyncio.to_thread(_resolve_host, hostname)
    except socket.gaierror as exc:
        raise ValueError("目标域名无法解析") from exc

    blocked_ips = [ip for ip in resolved_ips if _is_blocked_ip(ip)]
    if blocked_ips:
        raise ValueError("目标域名解析到内网、本机或保留地址，已拒绝扫描")
