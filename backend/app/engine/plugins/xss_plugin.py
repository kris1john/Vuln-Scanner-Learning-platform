import re
from collections.abc import Callable, Coroutine
from typing import Any
from urllib.parse import urlencode, urlparse, parse_qs

import aiohttp
from bs4 import BeautifulSoup

from app.engine.base_plugin import BasePlugin
from app.engine.payloads.xss_payloads import XSS_PAYLOADS


class XssPlugin(BasePlugin):
    @property
    def name(self) -> str:
        return "xss"

    @property
    def description(self) -> str:
        return "反射型 XSS 检测 / Reflected XSS Detection"

    async def scan(
        self,
        target_url: str,
        session: aiohttp.ClientSession,
        progress_callback: Callable[[int, str], Coroutine[Any, Any, None]] | None = None,
    ) -> list[dict[str, Any]]:
        findings: list[dict[str, Any]] = []

        if progress_callback:
            await progress_callback(10, "正在获取目标页面用于XSS分析... / Fetching target page for XSS analysis...")

        try:
            async with session.get(target_url, timeout=aiohttp.ClientTimeout(total=15)) as resp:
                html = await resp.text()
        except Exception:
            return findings

        soup = BeautifulSoup(html, "html.parser")
        forms = soup.find_all("form")

        parsed_url = urlparse(target_url)
        params = parse_qs(parsed_url.query)
        param_names = set(params.keys())

        for form in forms:
            for inp in form.find_all("input"):
                name = inp.get("name")
                if name:
                    param_names.add(name)

        if not param_names:
            if progress_callback:
                await progress_callback(100, "XSS 扫描完成 — 未发现可测试参数 / XSS scan complete — no parameters found")
            return findings

        total_tests = len(param_names) * len(XSS_PAYLOADS)
        completed = 0

        if progress_callback:
            await progress_callback(20, f"正在对 {len(param_names)} 个参数进行 XSS 测试... / Testing {len(param_names)} parameter(s) for XSS...")

        for param in param_names:
            for payload in XSS_PAYLOADS:
                completed += 1
                if total_tests > 0:
                    pct = 20 + int((completed / total_tests) * 70)

                test_url = self._build_test_url(target_url, param, payload)
                try:
                    async with session.get(test_url, timeout=aiohttp.ClientTimeout(total=10)) as resp:
                        body = await resp.text()
                except Exception:
                    continue

                if self._is_reflected(body, payload):
                    findings.append({
                        "plugin_name": self.name,
                        "vuln_type": "反射型 XSS / Reflected XSS",
                        "severity": "high",
                        "title": (
                            f"参数 '{param}' 存在反射型 XSS 漏洞\n"
                            f"Reflected XSS in parameter '{param}'"
                        ),
                        "description": (
                            f"参数 '{param}' 未对用户输入进行过滤或转义，直接将注入内容输出到页面。"
                            f"测试载荷：{payload}\n"
                            f"The parameter '{param}' reflects user input without sanitization. "
                            f"Injected payload: {payload}"
                        ),
                        "url": test_url,
                        "parameter": param,
                        "evidence": (
                            f"载荷 '{payload}' 原样出现在响应页面中，未被 HTML 实体编码转义。\n"
                            f"Payload '{payload}' was reflected unescaped in the response body."
                        ),
                        "remediation": (
                            "对所有输出进行 HTML 实体编码。使用框架自带的安全模板引擎"
                            "（如 Jinja2 自动转义、React JSX 等）。配置 Content-Security-Policy 响应头。\n"
                            "Escape HTML special characters in all output. Use framework-specific "
                            "contextual escaping (e.g. Jinja2 auto-escaping, React JSX). "
                            "Apply Content-Security-Policy headers."
                        ),
                    })
                    break

                if completed % 10 == 0 and progress_callback:
                    await progress_callback(pct, f"XSS 测试中 / testing ({completed}/{total_tests})...")

        if progress_callback:
            await progress_callback(100, f"XSS 扫描完成 / XSS scan complete — {len(findings)} vulnerability(ies) found")

        return findings

    def _build_test_url(self, base_url: str, param: str, payload: str) -> str:
        parsed = urlparse(base_url)
        params = parse_qs(parsed.query)
        params[param] = [payload]
        new_query = urlencode(params, doseq=True)
        return f"{parsed.scheme}://{parsed.netloc}{parsed.path}?{new_query}"

    def _is_reflected(self, html: str, payload: str) -> bool:
        clean_html = html.lower()
        clean_payload = payload.lower()

        if clean_payload in clean_html:
            soup = BeautifulSoup(html, "html.parser")
            for text_node in soup.find_all(string=re.compile(re.escape(payload), re.IGNORECASE)):
                parent_name = text_node.parent.name if text_node.parent else ""
                if parent_name not in ("script", "style", "textarea", "pre", "code"):
                    return True

            if re.search(r"<\s*script", clean_html) and "script" in clean_payload:
                return True
            if re.search(r"""<\s*img\s+[^>]*onerror""", clean_html) and "onerror" in clean_payload:
                return True
            if re.search(r"""<\s*svg\s+[^>]*onload""", clean_html) and "onload" in clean_payload:
                return True

        return False
