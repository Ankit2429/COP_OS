import { useMCP } from "../context/MCPContext";

export function useMCPIntegrations() {
  const mcp = useMCP();
  return {
    servers: mcp.servers,
    globalProcessingCount: mcp.globalProcessingCount,
    connectServer: mcp.connectServer,
    disconnectServer: mcp.disconnectServer,
    executeMCPTool: mcp.executeMCPTool,
    registerServer: mcp.registerServer,
  };
}
