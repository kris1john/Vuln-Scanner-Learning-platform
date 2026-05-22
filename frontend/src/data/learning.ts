import type { ScanType } from "../types";

export const scanLessons: Record<
  Extract<ScanType, "full" | "xss" | "sqli" | "headers">,
  {
    title: string;
    shortTitle: string;
    summary: string;
    modules: string[];
    learns: string[];
    signals: string[];
  }
> = {
  full: {
    title: "全面扫描",
    shortTitle: "全面",
    summary: "组合当前已实现的插件，帮助你建立一个目标站点的基础安全画像。",
    modules: ["XSS 反射检测", "SQL 注入检测", "HTTP 安全响应头审计"],
    learns: ["不同插件如何收集证据", "风险如何按严重度归类", "扫描结果如何转成修复建议"],
    signals: ["漏洞数量", "风险分布", "插件覆盖范围"],
  },
  xss: {
    title: "XSS 检测",
    shortTitle: "XSS",
    summary: "向 URL 参数和表单字段注入测试载荷，观察响应是否把输入原样反射回来。",
    modules: ["参数发现", "测试载荷注入", "响应内容分析"],
    learns: ["输入和输出不是同一个安全边界", "HTML 实体编码为什么重要", "CSP 如何降低脚本执行风险"],
    signals: ["反射位置", "触发参数", "响应中的证据片段"],
  },
  sqli: {
    title: "SQL 注入检测",
    shortTitle: "SQLi",
    summary: "通过错误回显和布尔条件差异观察参数是否影响后端 SQL 查询。",
    modules: ["参数发现", "错误回显检测", "布尔条件差异分析"],
    learns: ["参数化查询为什么能阻断注入", "数据库错误信息为什么会泄露实现细节", "响应差异如何暴露查询逻辑"],
    signals: ["数据库错误模式", "真假条件响应差异", "触发参数"],
  },
  headers: {
    title: "HTTP 头审计",
    shortTitle: "响应头",
    summary: "检查浏览器安全策略相关响应头，理解配置缺失可能带来的攻击面。",
    modules: ["CSP 检查", "HSTS 检查", "点击劫持防护", "Cookie 安全标志"],
    learns: ["浏览器如何执行安全策略", "响应头和前端安全的关系", "信息泄露为什么会增加攻击成功率"],
    signals: ["缺失的响应头", "暴露的服务端指纹", "Cookie 标志配置"],
  },
};

export const learningPath = [
  "先用 HTTP 头审计理解浏览器侧防护基线。",
  "再用 XSS 检测观察输入、输出和上下文转义之间的关系。",
  "最后查看每条漏洞的证据与修复建议，把现象和防护手段对应起来。",
];
