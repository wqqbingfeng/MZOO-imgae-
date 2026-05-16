import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrls?: string[];
  status?: 'loading' | 'success' | 'error';
}

interface AppState {
  isAuthenticated: boolean;
  username: string;
  apiKey: string;
  baseUrl: string;
  selectedModel: string;
  stylePreset: string;
  sizePreset: string;
  qualityPreset: string;
  countPreset: number;
  messages: Message[];
  models: string[];
  login: (username: string, apiKey: string) => void;
  logout: () => void;
  setBaseUrl: (url: string) => void;
  setApiKey: (key: string) => void;
  setSelectedModel: (model: string) => void;
  setStylePreset: (style: string) => void;
  setSizePreset: (size: string) => void;
  setQualityPreset: (quality: string) => void;
  setCountPreset: (count: number) => void;
  addMessage: (message: Message) => void;
  updateMessage: (id: string, updates: Partial<Message>) => void;
  clearMessages: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      username: '',
      apiKey: '',
      baseUrl: 'https://api.openai.com/v1',
      selectedModel: 'dall-e-3',
      stylePreset: '无',
      sizePreset: '1024x1024',
      qualityPreset: '1K',
      countPreset: 1,
      messages: [],
      models: ['dall-e-3', 'dall-e-2', 'midjourney', 'stable-diffusion-xl'], // Mock models
      login: (username, apiKey) => set({ isAuthenticated: true, username, apiKey }),
      logout: () => set({ isAuthenticated: false, username: '', apiKey: '', messages: [] }),
      setBaseUrl: (baseUrl) => set({ baseUrl }),
      setApiKey: (apiKey) => set({ apiKey }),
      setSelectedModel: (selectedModel) => set({ selectedModel }),
      setStylePreset: (stylePreset) => set({ stylePreset }),
      setSizePreset: (sizePreset) => set({ sizePreset }),
      setQualityPreset: (qualityPreset) => set({ qualityPreset }),
      setCountPreset: (countPreset) => set({ countPreset }),
      addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
      updateMessage: (id, updates) => set((state) => ({
        messages: state.messages.map((msg) => msg.id === id ? { ...msg, ...updates } : msg)
      })),
      clearMessages: () => set({ messages: [] }),
    }),
    {
      name: 'luchi-clone-storage',
    }
  )
);
