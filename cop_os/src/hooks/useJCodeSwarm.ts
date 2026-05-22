import { useState, useCallback, useMemo } from "react";

export interface SwarmAgent {
  id: string;
  name: string;
  role: string;
  status: "idle" | "busy" | "offline";
  currentTask?: string;
}

export interface SwarmTask {
  id: string;
  agentId: string;
  command: string;
  status: "pending" | "running" | "completed" | "failed";
  output?: string;
  timestamp: number;
}

export interface SwarmExecutionState {
  agents: Record<string, SwarmAgent>;
  tasks: SwarmTask[];
  isExecuting: boolean;
}

export function useJCodeSwarm() {
  const [state, setState] = useState<SwarmExecutionState>({
    agents: {
      coordinator: { id: "coordinator", name: "COP Coordinator", role: "Orchestration & Routing", status: "idle" },
      coder: { id: "coder", name: "JCode Compiler", role: "Safe Sandbox Execution", status: "idle" },
      monitor: { id: "monitor", name: "Security Sentinel", role: "Anomaly Detection", status: "idle" },
    },
    tasks: [],
    isExecuting: false,
  });

  const runSwarmCommand = useCallback(async (agentId: string, command: string): Promise<string> => {
    const taskId = `task_${Date.now()}`;
    const newTask: SwarmTask = {
      id: taskId,
      agentId,
      command,
      status: "running",
      timestamp: Date.now(),
    };

    setState((prev) => {
      const updatedAgents = { ...prev.agents };
      if (updatedAgents[agentId]) {
        updatedAgents[agentId] = {
          ...updatedAgents[agentId],
          status: "busy",
          currentTask: command,
        };
      }
      return {
        ...prev,
        isExecuting: true,
        tasks: [newTask, ...prev.tasks],
        agents: updatedAgents,
      };
    });

    // Mock swarm orchestration delay
    await new Promise((resolve) => window.setTimeout(resolve, 1500));

    const success = Math.random() > 0.15;
    const output = success
      ? `[Swarm Output] Command "${command}" executed successfully by ${agentId}. Status Code: 0.`
      : `[Swarm Error] Command "${command}" failed on ${agentId}. Code 1: Permission Violation.`;

    setState((prev) => {
      const updatedAgents = { ...prev.agents };
      if (updatedAgents[agentId]) {
        updatedAgents[agentId] = {
          ...updatedAgents[agentId],
          status: "idle",
          currentTask: undefined,
        };
      }
      const updatedTasks = prev.tasks.map((task) =>
        task.id === taskId
          ? { ...task, status: (success ? "completed" : "failed") as any, output }
          : task
      );
      return {
        ...prev,
        isExecuting: prev.tasks.filter((t) => t.id !== taskId && t.status === "running").length > 0,
        tasks: updatedTasks,
        agents: updatedAgents,
      };
    });

    if (!success) {
      throw new Error(output);
    }
    return output;
  }, []);

  const clearTaskHistory = useCallback(() => {
    setState((prev) => ({ ...prev, tasks: [] }));
  }, []);

  const value = useMemo(() => ({
    agents: state.agents,
    tasks: state.tasks,
    isExecuting: state.isExecuting,
    runSwarmCommand,
    clearTaskHistory,
  }), [state, runSwarmCommand, clearTaskHistory]);

  return value;
}
