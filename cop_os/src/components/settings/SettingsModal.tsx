import { useEffect, useState } from 'react';


interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

type SettingsTab = 'general' | 'ai' | 'agents' | 'memory' | 'integrations';

export default function SettingsModal({ open, onClose }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [geminiKey, setGeminiKey] = useState('');
  const [openRouterKey, setOpenRouterKey] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-3.1-pro-high');

  useEffect(() => {
    if (open) {
      setGeminiKey(localStorage.getItem('COP_GEMINI_API_KEY') || '');
      setOpenRouterKey(localStorage.getItem('COP_OPENROUTER_API_KEY') || '');
      setSelectedModel(localStorage.getItem('COP_SELECTED_MODEL') || 'gemini-3.1-pro-high');
    }
  }, [open]);

  if (!open) return null;

  const handleSaveKeys = () => {
    localStorage.setItem('COP_GEMINI_API_KEY', geminiKey.trim());
    localStorage.setItem('COP_OPENROUTER_API_KEY', openRouterKey.trim());
    localStorage.setItem('COP_SELECTED_MODEL', selectedModel);
  };

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'general',
      label: 'General',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
    },
    {
      id: 'ai',
      label: 'AI Models & API',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      ),
    },
    {
      id: 'agents',
      label: 'Agents',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
    },
    {
      id: 'memory',
      label: 'Memory & Privacy',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
    },
    {
      id: 'integrations',
      label: 'Integrations & MCP',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 010 5.656l-2 2a4 4 0 01-5.656-5.656l1-1m5-5a4 4 0 015.656 5.656l-1 1m-5 5l5-5" />
        </svg>
      ),
    },
  ];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 sm:p-6 lg:p-8 animate-fade-in">
      <div className="w-full max-w-5xl h-[80vh] flex flex-col md:flex-row rounded-2xl border border-border bg-surface shadow-strong animate-fade-up overflow-hidden">
        
        {/* Sidebar Navigation */}
        <div className="w-full md:w-64 flex-shrink-0 border-r border-border bg-surface-elevated flex flex-col">
          <div className="p-4 border-b border-border flex justify-between items-center">
            <h2 className="text-sm font-semibold tracking-wide text-text-secondary uppercase">
              Settings
            </h2>
            <button
              onClick={onClose}
              className="md:hidden text-text-muted hover:text-text-primary p-1">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400'
                    : 'text-text-secondary hover:bg-hover hover:text-text-primary'
                }`}>
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col bg-surface relative overflow-hidden">
          <div className="absolute top-4 right-4 hidden md:block">
            <button
              onClick={onClose}
              className="text-text-muted hover:text-text-primary p-2 rounded-lg hover:bg-hover transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 md:p-8 lg:p-10">
            {activeTab === 'general' && (
              <div className="max-w-2xl space-y-6">
                <h3 className="text-2xl font-bold text-text-primary mb-6">General</h3>
                
                <div className="space-y-4">
                  <div className="card-elevated p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-semibold text-text-primary">Theme Options</h4>
                        <p className="text-sm text-text-muted mt-1">Configure your workspace appearance.</p>
                      </div>
                      <div className="h-8 w-24 bg-surface-elevated rounded border border-border flex items-center justify-center text-xs text-text-muted">
                        Placeholder
                      </div>
                    </div>
                  </div>
                  
                  <div className="card-elevated p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-semibold text-text-primary">Desktop Pet</h4>
                        <p className="text-sm text-text-muted mt-1">Toggle the visibility of your AI companion.</p>
                      </div>
                      <div className="h-6 w-10 bg-primary-500 rounded-full border border-border"></div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="max-w-2xl space-y-6">
                <h3 className="text-2xl font-bold text-text-primary mb-6">AI Models & API</h3>
                <p className="text-sm text-text-secondary mb-6">
                  COP_OS runs completely locally. Set your API keys below to enable the AI brain. Keys are only saved to your browser.
                </p>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-text-primary">
                      Gemini API Key
                    </label>
                    <input
                      type="password"
                      placeholder="AIzaSy..."
                      value={geminiKey}
                      onChange={e => setGeminiKey(e.target.value)}
                      className="input-elevated"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-text-primary">
                      OpenRouter API Key
                    </label>
                    <input
                      type="password"
                      placeholder="sk-or-v1-..."
                      value={openRouterKey}
                      onChange={e => setOpenRouterKey(e.target.value)}
                      className="input-elevated"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-text-primary">
                      Model Selection
                    </label>
                    <select
                      value={selectedModel}
                      onChange={e => setSelectedModel(e.target.value)}
                      className="input-elevated cursor-pointer">
                      <option value="gemini-3.1-pro-high">Gemini 3.1 Pro (High)</option>
                      <option value="gemini-3.1-pro-low">Gemini 3.1 Pro (Low)</option>
                      <option value="openrouter-claude-3-5-sonnet">Claude 3.5 Sonnet (OpenRouter)</option>
                      <option value="openrouter-gpt-4o">GPT-4o (OpenRouter)</option>
                      <option value="local-llama-3">Local Llama 3</option>
                    </select>
                  </div>
                  
                  <button
                    onClick={handleSaveKeys}
                    className="btn-premium">
                    Save AI Settings
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'agents' && (
              <div className="max-w-2xl space-y-6">
                <h3 className="text-2xl font-bold text-text-primary mb-6">Agent Management</h3>
                <p className="text-sm text-text-secondary mb-6">
                  Configure the specialized agents active in your workspace.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {['Coder', 'Research', 'Cyber', 'Tutor'].map(agent => (
                    <div key={agent} className="card-interactive flex items-center justify-between p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-surface-elevated border border-border flex items-center justify-center font-bold text-text-secondary">
                          {agent[0]}
                        </div>
                        <span className="font-medium text-text-primary">{agent}</span>
                      </div>
                      <div className="h-5 w-9 bg-primary-500 rounded-full"></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'memory' && (
              <div className="max-w-2xl space-y-6">
                <h3 className="text-2xl font-bold text-text-primary mb-6">Memory & Privacy</h3>
                <div className="card-elevated p-6 space-y-4">
                  <h4 className="text-sm font-semibold text-text-primary">Local Storage</h4>
                  <p className="text-sm text-text-secondary">
                    Your data is stored locally in IndexedDB. You can clear your memory at any time.
                  </p>
                  <button className="btn-outline text-error border-error/50 hover:bg-error/10 hover:border-error">
                    Clear Workspace Memory
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'integrations' && (
              <div className="max-w-2xl space-y-6">
                <h3 className="text-2xl font-bold text-text-primary mb-6">Integrations & MCP</h3>
                <div className="card-elevated p-6 border-dashed border-2 flex flex-col items-center justify-center text-center space-y-3">
                  <svg className="w-8 h-8 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  <div>
                    <h4 className="text-sm font-semibold text-text-primary">Add MCP Server</h4>
                    <p className="text-sm text-text-muted mt-1">Connect local tools and integrations via MCP.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

