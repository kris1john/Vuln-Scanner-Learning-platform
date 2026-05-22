import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createTask } from "../api/tasks";
import TaskForm from "../components/TaskForm";

export default function CreateTaskPage() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(targetUrl: string, scanType: string) {
    setLoading(true);
    try {
      const task = await createTask(targetUrl, scanType);
      navigate(`/tasks/${task.id}`);
    } catch (err) {
      console.error(err);
      alert("创建任务失败，请确认后端是否已启动。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 700, marginBottom: 6 }}>新建扫描</h1>
        <p style={{ color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
          建议只扫描你拥有授权的目标。这个平台默认拦截本机和内网地址，更适合公开测试站点或你自己的练习环境。
        </p>
      </div>
      <TaskForm onSubmit={handleSubmit} loading={loading} />
    </div>
  );
}
