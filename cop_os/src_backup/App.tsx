import { MCPProvider } from "./context/MCPContext";
import { AIProvider } from "./context/AIContext";
import { AudioStreamProvider } from "./context/AudioStreamContext";
import { WebDashboard } from "./components/WebDashboard";

export default function App() {
  return (
    <MCPProvider>
      <AIProvider>
        <AudioStreamProvider>
          <WebDashboard />
        </AudioStreamProvider>
      </AIProvider>
    </MCPProvider>
  );
}
