# 插件开发说明

VulnScanner 的扫描能力由插件组成。每个插件负责一种检测逻辑，例如 XSS、SQL 注入或 HTTP 安全响应头审计。

## 插件接口

插件需要继承 `BasePlugin`：

```python
from app.engine.base_plugin import BasePlugin


class ExamplePlugin(BasePlugin):
    @property
    def name(self) -> str:
        return "example"

    @property
    def description(self) -> str:
        return "示例插件"

    async def scan(self, target_url, session, progress_callback=None):
        return []
```

## scan 参数

- `target_url`：用户提交的目标 URL
- `session`：共享的 `aiohttp.ClientSession`
- `progress_callback`：可选进度回调，调用后会更新任务进度和扫描日志

示例：

```python
if progress_callback:
    await progress_callback(30, "正在分析响应内容...")
```

## 漏洞返回格式

插件返回 `list[dict]`，每个字典需要包含：

```python
{
    "plugin_name": "example",
    "vuln_type": "示例类型",
    "severity": "medium",
    "title": "发现一个示例问题",
    "description": "问题说明",
    "url": target_url,
    "parameter": None,
    "evidence": "证据",
    "remediation": "修复建议",
}
```

严重度可选：

- `critical`
- `high`
- `medium`
- `low`
- `info`

## 注册插件

在 `backend/app/services/scan_service.py` 中导入插件并加入映射：

```python
from app.engine.plugins.example_plugin import ExamplePlugin

SUPPORTED_SCAN_TYPES = {"full", "example"}

plugin_map = {
    "example": [ExamplePlugin],
    "full": [XssPlugin, SqliPlugin, HeadersPlugin, ExamplePlugin],
}
```

如果这是一个新的扫描类型，还需要同步更新：

- `backend/app/schemas/scan_task.py`
- `frontend/src/types/index.ts`
- `frontend/src/data/learning.ts`
- `frontend/src/components/TaskForm.tsx`

## 插件设计建议

- 优先做低风险验证，避免破坏性 payload。
- 把检测依据写入 `evidence`，方便学习和报告导出。
- 给出可执行的修复建议，而不只是描述风险。
- 控制请求数量和超时，避免对目标造成压力。
- 对异常保持安静失败或记录日志，不要让整个扫描任务崩溃。
