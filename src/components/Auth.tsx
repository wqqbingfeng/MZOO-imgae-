import React, { useState } from 'react';
import { useAppStore } from '../store';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { KeyRound, User, Lock, ArrowRight } from 'lucide-react';

export default function Auth() {
  const login = useAppStore((state) => state.login);
  const [step, setStep] = useState(1);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;
    
    // Simulate checking if 2FA is needed. For demo, let's just say "admin" needs 2FA.
    if (username === 'admin') {
      setStep(2);
    } else {
      // Mock login for regular users, we use password as API key for this demo pure frontend
      login(username, password);
    }
  };

  const handle2FASubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (twoFactorCode.length >= 6) {
       login(username, password);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5] px-4 font-sans">
      <div className="w-full max-w-md space-y-8 bg-white p-10 border border-[#E5E5E1]">
        <div className="text-center flex flex-col items-center">
          <div className="w-10 h-10 bg-black flex items-center justify-center mb-6">
            <div className="w-5 h-5 border-2 border-white rotate-45"></div>
          </div>
          <h2 className="font-serif text-3xl font-bold tracking-tight text-black">
            Luchi <span className="font-sans font-normal text-2xl tracking-normal">· API</span>
          </h2>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#999]">
            IMAGE RELAY
          </p>
        </div>

        {step === 1 ? (
          <form className="mt-8 space-y-6" onSubmit={handleLoginSubmit}>
             <div className="space-y-6">
                 <div>
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#999] mb-4">登录中转站账号 (Station Login)</h3>
                    <p className="text-xs text-[#666] leading-relaxed">
                        登录后即可使用生图模型，生成成功后从你的中转站余额中按量扣费。
                        开启 2FA 的账号会自动弹出验证码表单。
                    </p>
                </div>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-[#999] h-4 w-4" />
                <Input
                  type="text"
                  required
                  className="pl-10 h-10"
                  placeholder="用户名 / Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 text-[#999] h-4 w-4" />
                <Input
                  type="password"
                  required
                  className="pl-10 h-10"
                  placeholder="密码或 API Key"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <Button type="submit" className="w-full">
              下一步 <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>
        ) : (
          <form className="mt-8 space-y-6" onSubmit={handle2FASubmit}>
             <div className="space-y-6">
                 <div>
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#999] mb-4">两步验证码 (Two-Factor)</h3>
                    <p className="text-xs text-[#666] leading-relaxed">
                        在 Authenticator / 1Password / 微信身份验证器中获取 6 位动态码，填入后完成登录。
                        验证码 30 秒刷新一次，如超时请重新获取。
                    </p>
                </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[#999] h-4 w-4" />
                <Input
                  type="text"
                  required
                  className="pl-10 h-10 text-center tracking-[0.5em] text-lg font-mono"
                  placeholder="------"
                  maxLength={6}
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  autoFocus
                />
              </div>
            </div>

            <div className="flex gap-4">
               <Button type="button" variant="outline" className="w-full" onClick={() => setStep(1)}>
                 返回 (Back)
               </Button>
               <Button type="submit" className="w-full" disabled={twoFactorCode.length < 6}>
                 验证登录
               </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
