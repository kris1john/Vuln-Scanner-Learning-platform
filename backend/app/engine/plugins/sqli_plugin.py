import re
from collections.abc import Callable, Coroutine
from typing import Any
from urllib.parse import parse_qs, urlencode, urlparse

import aiohttp
from bs4 import BeautifulSoup

from app.engine.base_plugin import BasePlugin
from app.engine.payloads.sqli_payloads import SQLI_PAYLOADS

SQL_ERROR_PATTERNS = [
    r"SQL syntax.*MySQL",
    r"Warning.*mysql_",
    r"valid MySQL result",
    r"MySqlClient\.",
    r"PostgreSQL.*ERROR",
    r"Warning.*pg_",
    r"SQLite/JDBCDriver",
    r"SQLite\.Exception",
    r"System\.Data\.SqlClient\.SqlException",
    r"Unclosed quotation mark after the character string",
    r"Microsoft OLE DB Provider for SQL Server",
    r"ORA-\d{5}",
    r"ODBC SQL Server Driver",
    r"syntax error",
]


class SqliPlugin(BasePlugin):
    @property
    def name(self) -> str:
        return "sqli"

    @property
    def description(self) -> str:
        return "SQL 注入检测 / SQL Injection Detection"

    async def scan(
        self,
        target_url: str,
        session: aiohttp.ClientSession,
        progress_callback: Callable[[int, str], Coroutine[Any, Any, None]] | None = None,
    ) -> list[dict[str, Any]]:
        findings: list[dict[str, Any]] = []

        if progress_callback:
            await progress_callback(10, "正在获取目标页面用于 SQL 注入分析...")

        try:
            async with session.get(target_url, timeout=aiohttp.ClientTimeout(total=15)) as resp:
                baseline = await resp.text()
        except Exception:
            return findings

        param_names = await self._collect_params(target_url, baseline)
        if not param_names:
            if progress_callback:
                await progress_callback(100, "SQL 注入检测完成：未发现可测试参数")
            return findings

        total_tests = len(param_names) * len(SQLI_PAYLOADS)
        completed = 0

        for param in param_names:
            if progress_callback:
                await progress_callback(20, f"正在测试参数 {param} 的 SQL 注入风险...")

            error_finding = await self._test_error_based(target_url, param, session)
            completed += len(SQLI_PAYLOADS)
            if error_finding:
                findings.append(error_finding)
                continue

            boolean_finding = await self._test_boolean_based(target_url, param, baseline, session)
            if boolean_finding:
                findings.append(boolean_finding)

            if progress_callback and total_tests:
                await progress_callback(
                    min(95, 20 + int((completed / total_tests) * 70)),
                    f"SQL 注入检测进行中 ({completed}/{total_tests})...",
                )

        if progress_callback:
            await progress_callback(100, f"SQL 注入检测完成：发现 {len(findings)} 个问题")

        return findings

    async def _collect_params(self, target_url: str, html: str) -> set[str]:
        parsed_url = urlparse(target_url)
        params = set(parse_qs(parsed_url.query).keys())

        soup = BeautifulSoup(html, "html.parser")
        for form in soup.find_all("form"):
            for inp in form.find_all(["input", "textarea", "select"]):
                name = inp.get("name")
                if name:
                    params.add(name)
        return params

    async def _test_error_based(
        self,
        target_url: str,
        param: str,
        session: aiohttp.ClientSession,
    ) -> dict[str, Any] | None:
        for payload in SQLI_PAYLOADS:
            test_url = self._build_test_url(target_url, param, payload)
            try:
                async with session.get(test_url, timeout=aiohttp.ClientTimeout(total=10)) as resp:
                    body = await resp.text()
            except Exception:
                continue

            matched = self._match_sql_error(body)
            if matched:
                return self._finding(
                    param=param,
                    test_url=test_url,
                    severity="high",
                    title=f"参数 '{param}' 可能存在错误回显型 SQL 注入",
                    description=(
                        f"参数 '{param}' 在注入 SQL 特殊字符后触发了疑似数据库错误信息。"
                        "这通常说明用户输入进入了 SQL 查询语句，且异常信息被返回给客户端。"
                    ),
                    evidence=f"Payload: {payload}\nMatched SQL error pattern: {matched}",
                    remediation=(
                        "使用参数化查询或 ORM 参数绑定，避免字符串拼接 SQL。"
                        "生产环境应隐藏数据库错误详情，并对输入进行类型、长度和格式校验。"
                    ),
                )
        return None

    async def _test_boolean_based(
        self,
        target_url: str,
        param: str,
        baseline: str,
        session: aiohttp.ClientSession,
    ) -> dict[str, Any] | None:
        true_payload = "' AND '1'='1"
        false_payload = "' AND '1'='2"
        true_url = self._build_test_url(target_url, param, true_payload)
        false_url = self._build_test_url(target_url, param, false_payload)

        try:
            async with session.get(true_url, timeout=aiohttp.ClientTimeout(total=10)) as resp:
                true_body = await resp.text()
            async with session.get(false_url, timeout=aiohttp.ClientTimeout(total=10)) as resp:
                false_body = await resp.text()
        except Exception:
            return None

        true_similarity = self._similarity(baseline, true_body)
        false_similarity = self._similarity(baseline, false_body)
        if true_similarity > 0.85 and false_similarity < 0.65:
            return self._finding(
                param=param,
                test_url=false_url,
                severity="medium",
                title=f"参数 '{param}' 可能存在布尔盲注特征",
                description=(
                    f"参数 '{param}' 对真假 SQL 条件返回了明显不同的响应。"
                    "这可能表示查询条件被注入语句影响。"
                ),
                evidence=(
                    f"True payload similarity: {true_similarity:.2f}\n"
                    f"False payload similarity: {false_similarity:.2f}"
                ),
                remediation=(
                    "使用参数化查询，限制参数类型，避免把用户输入直接拼接进 WHERE 条件。"
                    "对异常响应做统一处理，减少可被差异化观察的行为。"
                ),
            )
        return None

    def _build_test_url(self, base_url: str, param: str, payload: str) -> str:
        parsed = urlparse(base_url)
        params = parse_qs(parsed.query)
        params[param] = [payload]
        new_query = urlencode(params, doseq=True)
        return f"{parsed.scheme}://{parsed.netloc}{parsed.path}?{new_query}"

    def _match_sql_error(self, html: str) -> str | None:
        for pattern in SQL_ERROR_PATTERNS:
            if re.search(pattern, html, re.IGNORECASE):
                return pattern
        return None

    def _similarity(self, left: str, right: str) -> float:
        if not left and not right:
            return 1.0
        left_tokens = set(re.findall(r"\w+", left.lower()))
        right_tokens = set(re.findall(r"\w+", right.lower()))
        if not left_tokens or not right_tokens:
            return 0.0
        return len(left_tokens & right_tokens) / len(left_tokens | right_tokens)

    def _finding(
        self,
        param: str,
        test_url: str,
        severity: str,
        title: str,
        description: str,
        evidence: str,
        remediation: str,
    ) -> dict[str, Any]:
        return {
            "plugin_name": self.name,
            "vuln_type": "SQL 注入 / SQL Injection",
            "severity": severity,
            "title": title,
            "description": description,
            "url": test_url,
            "parameter": param,
            "evidence": evidence,
            "remediation": remediation,
        }
