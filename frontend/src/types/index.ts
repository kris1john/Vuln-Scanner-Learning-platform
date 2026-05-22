export type ScanStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export type ScanType = "full" | "xss" | "sqli" | "csrf" | "headers" | "ports";

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export interface Vulnerability {
  id: string;
  scan_task_id: string;
  plugin_name: string;
  vuln_type: string;
  severity: Severity;
  title: string;
  description: string;
  url: string;
  parameter: string | null;
  evidence: string;
  remediation: string;
  created_at: string;
}

export interface ScanLog {
  id: string;
  level: "info" | "success" | "warning" | "error";
  message: string;
  plugin_name: string | null;
  progress: number | null;
  created_at: string;
}

export interface ScanTask {
  id: string;
  target_url: string;
  scan_type: ScanType;
  status: ScanStatus;
  progress: number;
  current_step: string | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  vulnerabilities: Vulnerability[];
  logs: ScanLog[];
}

export interface TaskStats {
  total_scans: number;
  completed_scans: number;
  total_vulnerabilities: number;
  by_severity: Record<Severity, number>;
  by_type: Record<string, number>;
  recent_scans: {
    id: string;
    target_url: string;
    status: string;
    scan_type: string;
    created_at: string;
  }[];
}

export type WsMessage =
  | { type: "scan_started"; data: { target_url: string } }
  | { type: "progress"; data: { progress: number; current_step: string } }
  | { type: "vuln_found"; data: Partial<Vulnerability> }
  | { type: "plugin_start"; data: { plugin_name: string } }
  | { type: "plugin_complete"; data: { plugin_name: string; findings: number } }
  | { type: "scan_complete"; data: { status: string; total_findings: number } }
  | { type: "scan_error"; data: { error: string } }
  | { type: "plugin_error"; data: { plugin_name: string; error: string } }
  | { type: "scan_log"; data: ScanLog };
