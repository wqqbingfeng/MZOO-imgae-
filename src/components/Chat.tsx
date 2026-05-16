import React, { useState, useRef, useEffect } from 'react';
import { useAppStore, Message } from '../store';
import { Send, Settings, Sparkles, UserCircle2, Download, DownloadCloud, Layers, PlusSquare, Image as ImageIcon, PlaySquare, Paperclip, Plus, Mic, ArrowUp, KeyRound, ChevronDown, X } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

const STYLES = ['无', '摄影', '电影感', '动漫', '3D', '水彩', '赛博朋克', '素描'];
const SIZES = [
  { label: '21:9', value: '2560x1080' },
  { label: '16:9', value: '1792x1024' },
  { label: '4:3', value: '1024x768' },
  { label: '1:1', value: '1024x1024' },
  { label: '3:4', value: '768x1024' },
  { label: '9:16', value: '1024x1792' },
];
const QUALITIES = ['1K', '2K', '4K'];
const COUNTS = [1, 2, 3, 4];

const SizeIcon = ({ ratio, className }: { ratio: string, className?: string }) => {
  let w = '12px', h = '12px';
  if (ratio === '21:9') { w = '18px'; h = '7px'; }
  else if (ratio === '16:9') { w = '16px'; h = '9px'; }
  else if (ratio === '4:3') { w = '14px'; h = '10px'; }
  else if (ratio === '3:4') { w = '10px'; h = '14px'; }
  else if (ratio === '9:16') { w = '9px'; h = '16px'; }
  
  return <div style={{ width: w, height: h }} className={`border-2 border-current rounded-[3px] shrink-0 ${className || ''}`} />;
}

export default function Chat() {
  const { 
    messages, addMessage, updateMessage, username, apiKey, baseUrl, setBaseUrl, setApiKey: storeSetApiKey, selectedModel, setSelectedModel, models,
    stylePreset, setStylePreset, sizePreset, setSizePreset, qualityPreset, setQualityPreset, countPreset, setCountPreset 
  } = useAppStore();
  const [input, setInput] = useState('');
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [activePopup, setActivePopup] = useState<string | null>(null);
  const [localBaseUrl, setLocalBaseUrl] = useState(baseUrl);
  const [localApiKey, setLocalApiKey] = useState(apiKey);

  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isChatStarted = messages.length > 0;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const allImages = messages.flatMap(msg => 
    msg.imageUrls?.map((url, idx) => ({ url, msgId: msg.id, idx })) || []
  ).reverse();

  const handleDownloadAll = async () => {
    if (allImages.length === 0) return;
    const zip = new JSZip();
    for (let i = 0; i < allImages.length; i++) {
      try {
        const res = await fetch(allImages[i].url);
        const blob = await res.blob();
        zip.file(`image_${allImages[i].msgId}_${i}.png`, blob);
      } catch (e) {
        console.error('Failed to fetch image', e);
      }
    }
    const content = await zip.generateAsync({ type: 'blob' });
    saveAs(content, 'mzoo_history.zip');
  };

  const downloadSingle = async (url: string, prefix: string) => {
    try {
        const res = await fetch(url);
        const blob = await res.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `${prefix}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(blobUrl);
    } catch(e) {
        window.open(url, '_blank');
    }
  };

  const handlePresetClick = (prompt: string, sizeLabel: string) => {
    setInput(prompt);
    const szObj = SIZES.find(s => s.label === sizeLabel);
    if (szObj) setSizePreset(szObj.value);
  };

  const handleSaveApiKeys = () => {
    setBaseUrl(localBaseUrl);
    storeSetApiKey(localApiKey);
    setIsApiKeyOpen(false);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf('image') !== -1) {
        const file = item.getAsFile();
        if (file) {
          const url = URL.createObjectURL(file);
          setUploadedImages(prev => [...prev, url]);
        }
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newImages = Array.from(e.target.files).map(file => URL.createObjectURL(file as File));
      setUploadedImages(prev => [...prev, ...newImages]);
    }
    // reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeUploadedImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      const files = Array.from(e.dataTransfer.files) as File[];
      const newImages = files
        .filter(f => f.type.startsWith('image/'))
        .map(file => URL.createObjectURL(file));
      setUploadedImages(prev => [...prev, ...newImages]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => e.preventDefault();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && uploadedImages.length === 0) || isGenerating) return;

    let fullPrompt = input.trim();
    if (stylePreset !== '无' && stylePreset !== 'None') {
      fullPrompt = `提示词: ${input.trim()}, 风格: ${stylePreset}`;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: fullPrompt || '[图片]',
      // 这里可以加上 imageUrls，方便后续在历史记录里显示用户的图
      imageUrls: uploadedImages.length > 0 ? [...uploadedImages] : undefined
    };
    
    addMessage(userMessage);
    setInput('');
    setUploadedImages([]);
    setIsGenerating(true);

    const botMessageId = (Date.now() + 1).toString();
    const botMessage: Message = {
      id: botMessageId,
      role: 'assistant',
      content: '正在生成图片...',
      status: 'loading'
    };
    addMessage(botMessage);

    try {
      const endpoint = `${baseUrl.replace(/\/$/, '')}/images/generations`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: selectedModel,
          prompt: fullPrompt,
          n: countPreset,
          size: sizePreset,
          quality: qualityPreset === '4K' || qualityPreset === 'hd' ? 'hd' : 'standard'
        })
      });

      if (!response.ok) {
        throw new Error(await response.text() || response.statusText);
      }

      const data = await response.json();
      const imageUrls = data.data.map((item: any) => item.url);

      updateMessage(botMessageId, {
        content: '生成完成。',
        imageUrls,
        status: 'success'
      });
    } catch (error: any) {
      console.error("Generate error:", error);
      updateMessage(botMessageId, {
        content: `生成失败: ${error.message}`,
        status: 'error'
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#F7F7F5] font-sans text-[#333] overflow-hidden">
      
      {/* 全局点击关闭弹窗 */}
      {activePopup && (
         <div className="fixed inset-0 z-40" onClick={() => setActivePopup(null)} />
      )}

      {/* 极简左侧栏 */}
      <aside className="w-[68px] border-r border-[#E5E5E1] bg-white flex flex-col items-center py-6 shrink-0 z-30">
        <div className="w-8 h-8 rounded-md bg-black flex items-center justify-center cursor-pointer mb-6">
          <div className="w-4 h-4 border-2 border-white rotate-45"></div>
        </div>
        <div className="flex flex-col gap-6 items-center">
            <button className="text-black transition-colors" title="新对话">
               <PlusSquare className="w-5 h-5"/>
            </button>
            <button className={`${isHistoryOpen ? 'text-black' : 'text-[#999] hover:text-black'} transition-colors relative`} onClick={() => setIsHistoryOpen(!isHistoryOpen)} title="历史记录">
               <ImageIcon className="w-5 h-5"/>
               {allImages.length > 0 && <span className="absolute top-0 right-0 w-1.5 h-1.5 bg-red-500 rounded-full border border-white" />}
            </button>
            <button className="text-[#999] hover:text-black transition-colors" title="视频生成">
               <PlaySquare className="w-5 h-5"/>
            </button>
            <button className="text-[#999] hover:text-black transition-colors" title="附件" onClick={() => fileInputRef.current?.click()}>
               <Paperclip className="w-5 h-5"/>
            </button>
        </div>
        <div className="mt-auto">
            <button className="text-[#999] hover:text-black transition-colors bg-[#E5E5E1] w-8 h-8 rounded-full flex items-center justify-center">
               <UserCircle2 className="w-5 h-5 text-[#666]"/>
            </button>
        </div>
      </aside>

      {/* 历史记录浮层 */}
      {isHistoryOpen && (
        <aside className="absolute left-[68px] top-0 bottom-0 w-[300px] bg-white shadow-2xl flex flex-col z-20 border-r border-[#E5E5E1] animate-in slide-in-from-left-8">
            <div className="h-[68px] border-b border-[#E5E5E1] flex items-center justify-between px-6 shrink-0">
                <h3 className="font-bold text-sm text-black">历史记录</h3>
                <div className="flex items-center gap-3">
                    <button 
                      onClick={handleDownloadAll}
                      disabled={allImages.length === 0}
                      className="text-[#666] hover:text-black disabled:opacity-50"
                      title="打包下载"
                    >
                        <DownloadCloud className="w-4 h-4" />
                    </button>
                    <button onClick={() => setIsHistoryOpen(false)} className="text-[#999] hover:text-black">
                        <X className="w-5 h-5" />
                    </button>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                {allImages.length === 0 ? (
                    <div className="text-center text-[#999] mt-10">
                        <p className="text-xs">暂无生成图片</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-3">
                        {allImages.map((img, i) => (
                            <div key={`${img.msgId}-${img.idx}`} className="bg-white border border-[#E5E5E1] p-1 flex flex-col group relative cursor-pointer hover:border-black transition-colors rounded-lg overflow-hidden">
                                <img src={img.url} alt={`历史 ${i}`} className="aspect-square object-cover bg-[#EEEEEC] rounded-md" />
                                <button
                                    onClick={() => downloadSingle(img.url, `mzoo_hist_${img.msgId}`)}
                                    className="absolute inset-0 bg-white/80 text-black opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all m-1 rounded-md"
                                >
                                    <Download className="w-5 h-5" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </aside>
      )}

      {/* 主内容区域 */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#F7F7F5] relative">
        <header className="h-[68px] flex items-center justify-between px-8 shrink-0 z-10 w-full">
           <h1 className="font-serif italic text-2xl font-bold tracking-tight text-black">MZOO Image</h1>
           <div className="flex items-center gap-4 text-sm font-medium">
               <span className="text-[#666] ml-4 bg-white px-3 py-1.5 rounded-full border border-border shadow-sm text-xs">
                 余额: ¥88.00
               </span>
           </div>
        </header>

        <div className={`flex-1 overflow-y-auto w-full flex justify-center scrollbar-hide ${!isChatStarted ? 'items-center' : 'items-start py-6'}`}>
             <div className="w-full max-w-4xl flex flex-col px-4">
                 {!isChatStarted ? (
                    <div className="flex flex-col items-center w-full px-4 -mt-20">
                       <h2 className="text-3xl sm:text-4xl font-bold mb-6 tracking-tight text-black">想生成什么图片？</h2>
                       <p className="text-sm text-[#666] mb-12 max-w-lg text-center leading-relaxed">
                         输入一句画面描述，选择模型、比例和质量，MZOO 会通过中转站为你生成图片并同步余额。
                       </p>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full px-4">
                          <div onClick={() => handlePresetClick('为一款高端咖啡豆包装生成 1:1 主图，干净背景，商业摄影', '1:1')} className="border border-[#E5E5E1] p-5 text-sm text-[#333] hover:border-black cursor-pointer bg-white transition-colors leading-relaxed rounded-2xl shadow-sm hover:shadow-md">
                             为一款高端咖啡豆包装生成 1:1 主图，干净背景，商业摄影
                          </div>
                          <div onClick={() => handlePresetClick('雨夜未来城市里的中式茶馆，电影感，16:9 宽画幅', '16:9')} className="border border-[#E5E5E1] p-5 text-sm text-[#333] hover:border-black cursor-pointer bg-white transition-colors leading-relaxed rounded-2xl shadow-sm hover:shadow-md">
                             雨夜未来城市里的中式茶馆，电影感，16:9 宽画幅
                          </div>
                          <div onClick={() => handlePresetClick('一套适合小红书封面的护肤品海报，柔和光线，留白高级', '9:16')} className="border border-[#E5E5E1] p-5 text-sm text-[#333] hover:border-black cursor-pointer bg-white transition-colors leading-relaxed rounded-2xl shadow-sm hover:shadow-md">
                             一套适合小红书封面的护肤品海报，柔和光线，留白高级
                          </div>
                          <div onClick={() => handlePresetClick('机械键盘新品主视觉，黑色桌面，微距产品摄影', '16:9')} className="border border-[#E5E5E1] p-5 text-sm text-[#333] hover:border-black cursor-pointer bg-white transition-colors leading-relaxed rounded-2xl shadow-sm hover:shadow-md">
                             机械键盘新品主视觉，黑色桌面，微距产品摄影
                          </div>
                       </div>
                    </div>
                 ) : (
                    <div className="space-y-6 w-full pb-8">
                      {messages.map((msg) => (
                        <div key={msg.id} className={`flex gap-4 w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          {msg.role === 'assistant' && (
                             <div className="w-8 h-8 shrink-0 bg-black flex items-center justify-center text-white rounded-full mt-2">
                                <Sparkles className="w-4 h-4" />
                             </div>
                          )}
                          
                          <div className={`flex flex-col gap-2 max-w-[85%] md:max-w-[75%] ${
                              msg.role === 'user' ? 'bg-[#EEEEEC] p-4 text-[#333] rounded-2xl rounded-tr-sm' : 'bg-white border border-[#E5E5E1] p-6 shadow-sm text-[#333] rounded-3xl rounded-tl-sm'
                            }`}
                          >
                            <p className={`text-sm ${msg.role === 'assistant' && msg.status === 'error' ? 'text-red-600' : ''} flex items-start break-words whitespace-pre-wrap leading-relaxed`}>
                              {msg.status === 'loading' && <span className="text-[10px] uppercase font-bold tracking-widest text-[#999] mr-2 shrink-0 border border-[#ddd] px-1 rounded">处理中</span>}
                              {msg.content}
                            </p>

                            {/* 显示用户上传的图 */}
                            {msg.role === 'user' && msg.imageUrls && msg.imageUrls.length > 0 && (
                               <div className="mt-2 flex gap-2 flex-wrap">
                                  {msg.imageUrls.map((url, idx) => (
                                     <img key={idx} src={url} alt="上传图" className="w-16 h-16 object-cover rounded-md border border-[#ccc]" />
                                  ))}
                               </div>
                            )}
                            
                            {/* 显示助手生成的图 */}
                            {msg.role === 'assistant' && msg.imageUrls && msg.imageUrls.length > 0 && (
                              <div className="mt-4 grid gap-4 grid-cols-1 sm:grid-cols-2">
                                {msg.imageUrls.map((url, idx) => (
                                  <div key={idx} className="relative group p-1 border border-[#E5E5E1] bg-[#FAFAFA] rounded-2xl">
                                      <img 
                                        src={url} 
                                        alt="Generated" 
                                        referrerPolicy="no-referrer"
                                        className="w-full h-auto object-cover rounded-xl cursor-pointer bg-[#EEEEEC]" 
                                        onClick={() => window.open(url, '_blank')}
                                      />
                                      <button
                                          onClick={() => downloadSingle(url, `mzoo_${msg.id}`)}
                                          className="absolute bottom-3 right-3 bg-white text-black p-2 border border-[#E5E5E1] rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:border-black shadow-sm"
                                      >
                                          <Download className="w-4 h-4" />
                                      </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {msg.role === 'user' && (
                             <div className="w-8 h-8 shrink-0 bg-[#E5E5E1] flex items-center justify-center rounded-full mt-2">
                                <UserCircle2 className="w-5 h-5 text-[#999]" />
                             </div>
                          )}
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                 )}
             </div>
        </div>

        {/* 聊天输入框区域 */}
        <div className={`px-4 md:px-6 w-full flex flex-col items-center bg-transparent relative z-50 shrink-0 pb-2 ${isChatStarted ? '' : 'mb-[4vh]'}`}>
           <form onSubmit={handleSubmit} onPaste={handlePaste} onDrop={handleDrop} onDragOver={handleDragOver} className="w-full max-w-4xl bg-white border border-[#E5E5E1] rounded-[24px] flex flex-col relative shadow-[0_4px_24px_rgba(0,0,0,0.03)] focus-within:border-[#ccc] focus-within:shadow-md transition-all z-50">
              
              {/* 如果有图片上传，先显示图片缩略图 */}
              {uploadedImages.length > 0 && (
                <div className="px-6 pt-4 flex gap-3 flex-wrap">
                    {uploadedImages.map((img, i) => (
                        <div key={i} className="relative w-16 h-16 rounded-md overflow-hidden border border-[#E5E5E1]">
                            <img src={img} alt="preview" className="w-full h-full object-cover" />
                            <div className="absolute top-1 right-1 cursor-pointer bg-black/60 rounded-full p-0.5 text-white hover:bg-black" onClick={() => removeUploadedImage(i)}>
                                <X className="w-3 h-3" />
                            </div>
                        </div>
                    ))}
                </div>
              )}

              {/* 主输入行 */}
              <div className="flex items-center min-h-[64px] px-4 md:px-6">
                 <input 
                   type="file" 
                   accept="image/*" 
                   multiple 
                   className="hidden" 
                   ref={fileInputRef} 
                   onChange={handleFileChange} 
                 />
                 <button type="button" onClick={() => fileInputRef.current?.click()} className="text-[#999] hover:text-black cursor-pointer mr-3 shrink-0"><Plus className="w-5 h-5"/></button>
                 <input 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-[#BBB] h-full py-4 text-[#333]" 
                    placeholder="描述你想生成的图片 (支持粘贴图片)"
                    disabled={isGenerating}
                 />
                 <button type="button" className="text-[#999] hover:text-black cursor-pointer mx-3 shrink-0 hidden sm:block"><Mic className="w-5 h-5"/></button>
                 <button type="submit" disabled={(!input.trim() && uploadedImages.length === 0) || isGenerating} className="w-9 h-9 flex items-center justify-center bg-black text-white hover:bg-[#333] rounded-full shrink-0 transition-colors disabled:opacity-50 disabled:bg-[#ccc]">
                    <ArrowUp className="w-4 h-4"/>
                 </button>
              </div>

              {/* 选项栏 */}
              <div className="flex items-center gap-3 flex-wrap px-4 md:px-6 pb-4 pt-1 text-[12px] text-[#666] font-medium tracking-wide">
                 
                 <div className="flex items-center gap-2 pr-4 border-r border-[#E5E5E1] relative">
                    <span className="hidden sm:inline-block text-[#999]">KEY</span>
                    <button type="button" onClick={() => setActivePopup(activePopup === 'apikey' ? null : 'apikey')} className={`flex items-center gap-1.5 px-3 py-1.5 border hover:bg-[#fafafa] transition-colors rounded-full text-black ${activePopup === 'apikey' ? 'border-black bg-[#fafafa]' : 'bg-white border-[#E5E5E1] hover:border-black'}`}>
                       <KeyRound className="w-3.5 h-3.5"/> API Key <ChevronDown className="w-3.5 h-3.5 opacity-50"/>
                    </button>
                    {/* 上翻列表：API KEY 设置 */}
                    {activePopup === 'apikey' && (
                        <div className="absolute bottom-full left-0 mb-3 w-[280px] bg-white border border-[#E5E5E1] shadow-2xl p-5 rounded-2xl flex flex-col gap-4 z-50 animate-in slide-in-from-bottom-2 fade-in">
                            <div>
                                <label className="text-xs text-[#999] mb-1.5 block">接口地址 (Base URL)</label>
                                <Input value={localBaseUrl} onChange={e => setLocalBaseUrl(e.target.value)} className="h-9 text-xs rounded-lg bg-[#fafafa]" />
                            </div>
                            <div>
                                <label className="text-xs text-[#999] mb-1.5 block">API Key</label>
                                <Input type="password" value={localApiKey} onChange={e => setLocalApiKey(e.target.value)} className="h-9 text-xs rounded-lg bg-[#fafafa]" placeholder="sk-..." />
                            </div>
                            <Button onClick={() => { handleSaveApiKeys(); setActivePopup(null); }} className="w-full h-9 text-xs rounded-full bg-black text-white hover:bg-[#333]">保存设置</Button>
                        </div>
                    )}
                 </div>

                 <div className="flex items-center gap-2 relative">
                    <span className="hidden sm:inline-block text-[#999]">模型</span>
                    <button type="button" onClick={() => setActivePopup(activePopup === 'model' ? null : 'model')} className={`flex items-center gap-1.5 px-3 py-1.5 border hover:bg-[#fafafa] transition-colors rounded-full text-black ${activePopup === 'model' ? 'border-black bg-[#fafafa]' : 'bg-white border-transparent'}`}>
                        {selectedModel} <ChevronDown className="w-3.5 h-3.5 opacity-50"/>
                    </button>
                    {activePopup === 'model' && (
                        <div className="absolute bottom-full left-0 mb-3 bg-white border border-[#E5E5E1] shadow-2xl p-2 rounded-2xl flex flex-col min-w-[140px] z-50 animate-in slide-in-from-bottom-2 fade-in">
                            {models.map(m => (
                                <div key={m} onClick={() => { setSelectedModel(m); setActivePopup(null); }} className={`px-4 py-2 hover:bg-[#fafafa] rounded-xl cursor-pointer ${selectedModel === m ? 'bg-[#fafafa] font-bold' : ''}`}>
                                    {m}
                                </div>
                            ))}
                        </div>
                    )}
                 </div>

                 <div className="flex items-center gap-2 relative">
                    <span className="hidden sm:inline-block text-[#999]">比例</span>
                    <button type="button" onClick={() => setActivePopup(activePopup === 'size' ? null : 'size')} className={`flex items-center gap-1.5 px-3 py-1.5 border hover:bg-[#fafafa] transition-colors rounded-full text-black ${activePopup === 'size' ? 'border-black bg-[#fafafa]' : 'bg-white border-transparent'}`}>
                        <SizeIcon ratio={SIZES.find(s=>s.value===sizePreset)?.label || '1:1'} />
                        {SIZES.find(s=>s.value===sizePreset)?.label || '1:1'}
                        <ChevronDown className="w-3.5 h-3.5 opacity-50"/>
                    </button>
                    {activePopup === 'size' && (
                        <div className="absolute bottom-full left-0 mb-3 bg-white border border-[#E5E5E1] shadow-2xl p-2 rounded-2xl flex gap-1 z-50 animate-in slide-in-from-bottom-2 fade-in">
                            {SIZES.map(s => (
                                <div key={s.label} onClick={() => { setSizePreset(s.value); setActivePopup(null); }} className={`flex flex-col items-center justify-center gap-2 w-[64px] h-[64px] rounded-xl cursor-pointer hover:bg-[#fafafa] ${sizePreset === s.value ? 'bg-[#fafafa] text-black font-bold' : 'text-[#666]'}`}>
                                    <SizeIcon ratio={s.label} className={sizePreset === s.value ? 'text-black' : 'text-[#999]'} />
                                    <span>{s.label}</span>
                                </div>
                            ))}
                        </div>
                    )}
                 </div>

                 <div className="flex items-center gap-2 relative">
                    <span className="hidden sm:inline-block text-[#999]">质量</span>
                    <button type="button" onClick={() => setActivePopup(activePopup === 'quality' ? null : 'quality')} className={`flex items-center gap-1.5 px-3 py-1.5 border hover:bg-[#fafafa] transition-colors rounded-full text-black ${activePopup === 'quality' ? 'border-black bg-[#fafafa]' : 'bg-white border-transparent'}`}>
                        {QUALITIES.includes(qualityPreset) ? qualityPreset : '1K'} <ChevronDown className="w-3.5 h-3.5 opacity-50"/>
                    </button>
                    {activePopup === 'quality' && (
                        <div className="absolute bottom-full left-0 mb-3 bg-white border border-[#E5E5E1] shadow-2xl p-2 rounded-2xl flex flex-col min-w-[80px] z-50 animate-in slide-in-from-bottom-2 fade-in">
                            {QUALITIES.map(q => (
                                <div key={q} onClick={() => { setQualityPreset(q); setActivePopup(null); }} className={`px-4 py-2 hover:bg-[#fafafa] text-center rounded-xl cursor-pointer ${qualityPreset === q || (!QUALITIES.includes(qualityPreset) && q === '1K') ? 'bg-[#fafafa] font-bold text-black' : ''}`}>
                                    {q}
                                </div>
                            ))}
                        </div>
                    )}
                 </div>

                 <div className="flex items-center gap-2 relative">
                    <span className="hidden sm:inline-block text-[#999]">数量</span>
                    <button type="button" onClick={() => setActivePopup(activePopup === 'count' ? null : 'count')} className={`flex items-center gap-1.5 px-3 py-1.5 border hover:bg-[#fafafa] transition-colors rounded-full text-black ${activePopup === 'count' ? 'border-black bg-[#fafafa]' : 'bg-white border-transparent'}`}>
                        {countPreset} 张 <ChevronDown className="w-3.5 h-3.5 opacity-50"/>
                    </button>
                    {activePopup === 'count' && (
                        <div className="absolute bottom-full left-0 mb-3 bg-white border border-[#E5E5E1] shadow-2xl p-2 rounded-2xl flex flex-col min-w-[80px] z-50 animate-in slide-in-from-bottom-2 fade-in">
                            {COUNTS.map(c => (
                                <div key={c} onClick={() => { setCountPreset(c); setActivePopup(null); }} className={`px-4 py-2 hover:bg-[#fafafa] text-center rounded-xl cursor-pointer ${countPreset === c ? 'bg-[#fafafa] font-bold text-black' : ''}`}>
                                    {c} 张
                                </div>
                            ))}
                        </div>
                    )}
                 </div>

                 <div className="flex items-center gap-2 relative">
                    <span className="hidden sm:inline-block text-[#999]">风格</span>
                    <button type="button" onClick={() => setActivePopup(activePopup === 'style' ? null : 'style')} className={`flex items-center gap-1.5 px-3 py-1.5 border hover:bg-[#fafafa] transition-colors rounded-full text-black justify-between shrink-0 ${activePopup === 'style' ? 'border-black bg-[#fafafa]' : 'bg-white border-transparent'}`}>
                        {stylePreset} <ChevronDown className="w-3.5 h-3.5 opacity-50"/>
                    </button>
                    {activePopup === 'style' && (
                        <div className="absolute bottom-full left-0 md:left-auto md:-right-8 mb-3 w-[260px] bg-white border border-[#E5E5E1] shadow-2xl p-3 rounded-2xl grid grid-cols-3 gap-2 z-50 animate-in slide-in-from-bottom-2 fade-in">
                            {STYLES.map(s => (
                                <div key={s} onClick={() => { setStylePreset(s); setActivePopup(null); }} className={`px-2 py-2 hover:bg-[#fafafa] text-center rounded-xl cursor-pointer ${stylePreset === s ? 'bg-[#fafafa] font-bold text-black' : ''}`}>
                                    {s}
                                </div>
                            ))}
                        </div>
                    )}
                 </div>

              </div>
           </form>
           {/* 底部的文字已经被删除了 */}
        </div>
      </main>
    </div>
  );
}
