import React from 'react';
import { useAppStore } from '../store';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { X } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { baseUrl, setBaseUrl, selectedModel, setSelectedModel, models, logout } = useAppStore();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F7F7F5]/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white border border-[#E5E5E1] p-10 relative shadow-2xl">
        <button 
          onClick={onClose}
          className="absolute right-6 top-6 text-[#999] hover:text-black transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
        
        <h2 className="font-serif text-2xl font-bold tracking-tight text-black mb-8">Configuration</h2>
        
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold text-black block tracking-widest">Endpoint (Base URL)</label>
            <Input 
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.openai.com/v1"
            />
            <p className="text-[10px] text-[#999] uppercase tracking-wider font-medium">Connect to NEW API or OpenAI format standard endpoints.</p>
          </div>
          
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold text-black block tracking-widest">Model</label>
            <select 
              className="flex h-10 w-full rounded-none border border-input bg-[#F7F7F5] font-mono px-3 py-2 text-[11px] sm:text-[12px] ring-offset-background focus-visible:outline-none focus-visible:border-black disabled:cursor-not-allowed disabled:opacity-50"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
            >
              {models.map(model => (
                <option key={model} value={model}>{model}</option>
              ))}
            </select>
            <p className="text-[10px] text-[#999] uppercase tracking-wider font-medium">Select an active model from your station account.</p>
          </div>

          <div className="pt-6 mt-6 flex flex-col gap-4">
            <Button onClick={onClose} className="w-full">Save Changes</Button>
            <Button variant="outline" onClick={() => {
                logout();
                onClose();
            }} className="w-full">Logout</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
