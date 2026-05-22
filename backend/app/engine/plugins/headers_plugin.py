from collections.abc import Callable, Coroutine
from typing import Any

import aiohttp

from app.engine.base_plugin import BasePlugin

SECURITY_HEADERS: list[tuple[str, str, str, str]] = [
    (
        "Content-Security-Policy",
        "medium",
        "缺少 Content-Security-Policy 响应头\nMissing Content-Security-Policy Header",
        "CSP 可限制浏览器加载的资源来源，有效防止 XSS 攻击和数据注入。\nCSP restricts which resources the browser can load, effectively preventing XSS and data injection attacks.",
    ),
    (
        "Strict-Transport-Security",
        "medium",
        "缺少 HSTS (Strict-Transport-Security) 响应头\nMissing HSTS (Strict-Transport-Security) Header",
        "HSTS 强制浏览器使用 HTTPS 连接，防止 SSL 剥离攻击。\nHSTS forces browsers to use HTTPS connections, preventing SSL stripping attacks.",
    ),
    (
        "X-Frame-Options",
        "low",
        "缺少 X-Frame-Options 响应头\nMissing X-Frame-Options Header",
        "可防止页面被嵌入到 iframe 中，防御点击劫持攻击。\nPrevents the page from being embedded in iframes, defending against clickjacking attacks.",
    ),
    (
        "X-Content-Type-Options",
        "low",
        "缺少 X-Content-Type-Options 响应头\nMissing X-Content-Type-Options Header",
        "防止浏览器对响应进行 MIME 类型嗅探，降低 XSS 风险。\nPrevents MIME type sniffing, reducing XSS risks from user-uploaded content.",
    ),
    (
        "Referrer-Policy",
        "info",
        "缺少 Referrer-Policy 响应头\nMissing Referrer-Policy Header",
        "控制请求中 Referer 信息的传递范围，避免敏感 URL 泄露。\nControls how much referrer information is sent with requests, avoiding sensitive URL leakage.",
    ),
    (
        "Permissions-Policy",
        "info",
        "缺少 Permissions-Policy 响应头\nMissing Permissions-Policy Header",
        "控制浏览器可用的功能和 API（如摄像头、麦克风等）。\nControls which browser features and APIs are available (camera, microphone, etc.).",
    ),
]

INFO_LEAK_HEADERS: list[str] = [
    "server",
    "x-powered-by",
    "x-aspnet-version",
    "x-aspnetmvc-version",
    "x-generator",
]


class HeadersPlugin(BasePlugin):
    @property
    def name(self) -> str:
        return "headers"

    @property
    def description(self) -> str:
        return "HTTP 安全响应头审计 / HTTP Security Header Audit"

    async def scan(
        self,
        target_url: str,
        session: aiohttp.ClientSession,
        progress_callback: Callable[[int, str], Coroutine[Any, Any, None]] | None = None,
    ) -> list[dict[str, Any]]:
        findings: list[dict[str, Any]] = []

        if progress_callback:
            await progress_callback(10, "正在分析安全响应头... / Analyzing security headers...")

        try:
            async with session.get(target_url, timeout=aiohttp.ClientTimeout(total=15)) as resp:
                headers = resp.headers
        except Exception:
            return findings

        if progress_callback:
            await progress_callback(30, "正在检查安全响应头配置... / Checking header configuration...")

        lower_headers = {k.lower(): v for k, v in headers.items()}

        for i, (header, severity, title, desc) in enumerate(SECURITY_HEADERS):
            pct = 30 + int((i / len(SECURITY_HEADERS)) * 50)
            if progress_callback:
                await progress_callback(pct, f"检查 / Checking {header} ...")

            if header.lower() not in lower_headers:
                findings.append({
                    "plugin_name": self.name,
                    "vuln_type": "缺少安全响应头 / Missing Security Header",
                    "severity": severity,
                    "title": title,
                    "description": desc,
                    "url": target_url,
                    "parameter": None,
                    "evidence": (
                        f"HTTP 响应中未包含 {header} 响应头。\n"
                        f"HTTP response does not include the {header} header."
                    ),
                    "remediation": (
                        f"在 Web 服务器或应用配置中添加 {header} 响应头。\n"
                        f"Add the {header} header in your web server or application configuration."
                    ),
                })

        if progress_callback:
            await progress_callback(85, "正在检查信息泄露响应头... / Checking info-leak headers...")

        for leak_header in INFO_LEAK_HEADERS:
            if leak_header in lower_headers:
                value = lower_headers[leak_header]
                findings.append({
                    "plugin_name": self.name,
                    "vuln_type": "信息泄露 / Information Disclosure",
                    "severity": "info",
                    "title": (
                        f"通过 '{leak_header}' 响应头泄露了服务器信息\n"
                        f"Server info leaked via '{leak_header}' header"
                    ),
                    "description": (
                        f"'{leak_header}' 响应头暴露了服务器信息：{value}。"
                        "攻击者可借此识别技术栈并针对性攻击。\n"
                        f"The '{leak_header}' header exposes: {value}. "
                        "This helps attackers fingerprint the technology stack and launch targeted attacks."
                    ),
                    "url": target_url,
                    "parameter": None,
                    "evidence": (
                        f"响应头：{leak_header}: {value}\n"
                        f"Header: {leak_header}: {value}"
                    ),
                    "remediation": (
                        f"在生产环境中移除或屏蔽 '{leak_header}' 响应头。\n"
                        f"Remove or suppress the '{leak_header}' header in production."
                    ),
                })

        set_cookie_headers = headers.getall("set-cookie")
        if set_cookie_headers:
            if progress_callback:
                await progress_callback(95, "正在检查 Cookie 安全标志... / Checking cookie security flags...")

            for cookie_str in set_cookie_headers:
                cookie_lower = cookie_str.lower()
                flags_missing: list[str] = []
                if "secure" not in cookie_lower:
                    flags_missing.append("Secure")
                if "httponly" not in cookie_lower:
                    flags_missing.append("HttpOnly")
                if "samesite" not in cookie_lower:
                    flags_missing.append("SameSite")

                if flags_missing:
                    cookie_name = cookie_str.split("=")[0] if cookie_str else "未知/unknown"
                    findings.append({
                        "plugin_name": self.name,
                        "vuln_type": "不安全的 Cookie 配置 / Insecure Cookie Configuration",
                        "severity": "medium" if "Secure" in flags_missing else "low",
                        "title": (
                            f"Cookie '{cookie_name}' 缺少安全标志：{', '.join(flags_missing)}\n"
                            f"Cookie '{cookie_name}' missing flags: {', '.join(flags_missing)}"
                        ),
                        "description": (
                            f"Cookie '{cookie_name}' 未设置 {', '.join(flags_missing)} 标志。"
                            "可能导致 Cookie 被窃取或滥用。\n"
                            f"The cookie '{cookie_name}' is missing {', '.join(flags_missing)} flag(s). "
                            "Without these, cookies are vulnerable to interception and XSS-based theft."
                        ),
                        "url": target_url,
                        "parameter": cookie_name,
                        "evidence": (
                            f"Set-Cookie: {cookie_str}\n"
                            f"Set-Cookie: {cookie_str}"
                        ),
                        "remediation": (
                            f"为 Cookie '{cookie_name}' 设置 "
                            f"{', '.join(flags_missing)} 属性。例如：SameSite=Lax; Secure; HttpOnly\n"
                            f"Set {', '.join(flags_missing)} flag(s) on cookie "
                            f"'{cookie_name}'. Example: SameSite=Lax; Secure; HttpOnly"
                        ),
                    })

        if progress_callback:
            await progress_callback(100, f"响应头审计完成 / Header audit complete — {len(findings)} issue(s) found")

        return findings
