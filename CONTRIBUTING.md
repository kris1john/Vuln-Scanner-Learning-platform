# 贡献指南

感谢你愿意改进 VulnScanner。这个项目的目标是帮助学习 Web 安全、扫描器设计和插件开发。

## 可以贡献什么

- 新扫描插件
- 误报/漏报修复
- 扫描报告和过程日志优化
- 文档、示例和学习材料
- 前端交互和可视化改进
- 测试用例

## 本地开发

后端：

```bash
cd backend
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

前端：

```bash
cd frontend
npm install
npm run dev
```

提交前建议运行：

```bash
python -m compileall backend/app backend/alembic
cd frontend && npm run build
```

## 新增插件

1. 在 `backend/app/engine/plugins/` 新建插件文件。
2. 继承 `BasePlugin`。
3. 返回符合 `Vulnerability` 模型字段的字典。
4. 在 `backend/app/services/scan_service.py` 注册插件。
5. 在 `frontend/src/data/learning.ts` 补充学习说明。

更详细的插件接口见 [docs/plugin-development.md](docs/plugin-development.md)。

## 安全边界

请不要提交用于未授权攻击、持久化后门、凭据窃取或破坏性利用的功能。扫描 payload 应以学习和验证为目的，尽量保持低风险、可解释和可控。
