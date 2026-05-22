# VulnScanner 学习型漏洞扫描平台

VulnScanner 是一个面向安全学习和插件开发练习的 Web 漏洞扫描平台。项目包含 FastAPI 后端、React 前端、SQLite 数据库、WebSocket 实时进度、扫描报告导出和可扩展插件机制。

> 本项目仅用于授权目标的安全学习、测试和加固参考。请勿用于未授权扫描。

## 功能特性

- 创建、查看、重试和删除扫描任务
- WebSocket 实时展示扫描进度
- 扫描过程日志，便于复盘“插件做了什么”
- Markdown 扫描报告导出
- XSS 反射检测
- SQL 注入基础检测
- HTTP 安全响应头审计
- 漏洞证据、风险说明和修复建议展示
- 学习路径、模块说明和结果解读
- 默认拦截 localhost、内网和保留地址，降低误用风险
- Alembic 数据库迁移

## 技术栈

- 后端：FastAPI、SQLAlchemy Async、SQLite、Alembic、aiohttp、BeautifulSoup
- 前端：React、TypeScript、Vite、Axios、Recharts
- 实时通信：WebSocket

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/kris1john/Vuln-Scanner-Learning-platform.git
cd Vuln-Scanner-Learning-platform
```

### 2. 后端安装与迁移

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

macOS/Linux 激活虚拟环境：

```bash
source .venv/bin/activate
```

### 3. 前端启动

```bash
cd frontend
npm install
npm run dev
```

访问：

```text
http://localhost:5173
```

Windows 用户也可以直接运行根目录下的 `start.ps1`。

## 环境变量

复制示例文件：

```bash
cp backend/.env.example backend/.env
```

常用配置：

- `DATABASE_URL`：数据库连接地址
- `CORS_ORIGINS`：允许访问后端的前端来源
- `SCAN_TIMEOUT`：单插件扫描超时时间
- `MAX_CONCURRENT_REQUESTS`：并发请求上限
- `ALLOW_PRIVATE_TARGETS`：是否允许扫描内网、本机和保留地址，默认 `false`

## 项目结构

```text
backend/
  app/
    engine/          # 扫描引擎、插件和 payload
    models/          # SQLAlchemy 模型
    routers/         # API 路由
    schemas/         # Pydantic 响应模型
    services/        # 扫描器创建和插件映射
    websocket/       # WebSocket 连接管理
  alembic/           # 数据库迁移
frontend/
  src/
    api/             # 前端 API 调用
    components/      # UI 组件
    data/            # 学习内容配置
    pages/           # 页面
docs/                # 开源文档
```

## 插件开发

插件继承 `BasePlugin`，实现 `name`、`description` 和 `scan()`，返回标准漏洞字典。详细说明见 [docs/plugin-development.md](docs/plugin-development.md)。

## 安全声明

本项目默认禁止扫描 localhost、内网地址和保留地址。如果你在本地靶场中学习，需要显式设置：

```env
ALLOW_PRIVATE_TARGETS=true
```

完整安全说明见 [docs/security.md](docs/security.md)。

## 贡献

欢迎提交插件、文档、测试和前端学习体验优化。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

## License

MIT License. See [LICENSE](LICENSE).
