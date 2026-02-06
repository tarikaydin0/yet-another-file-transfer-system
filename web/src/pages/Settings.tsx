import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import AnimatedContainer, { StaggerContainer, StaggerChild } from '../components/Common/AnimatedContainer';
import Button from '../components/Common/Button';

interface SettingsState {
  deviceName: string;
  port: number;
  enableTls: boolean;
  enableMdns: boolean;
  chunkSize: number; // MB
  theme: 'dark' | 'system';
}

export default function Settings() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<SettingsState>({
    deviceName: '',
    port: 7878,
    enableTls: true,
    enableMdns: true,
    chunkSize: 1,
    theme: 'dark',
  });

  const update = <K extends keyof SettingsState>(key: K, value: SettingsState[K]) =>
    setSettings((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="min-h-screen p-6 max-w-2xl mx-auto">
      <AnimatedContainer>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Settings</h1>
            <p className="text-sm text-slate-400 mt-1">Configure YAFTS preferences</p>
          </div>
          <Button variant="ghost" onClick={() => navigate(-1)}>
            ← Back
          </Button>
        </div>

        <StaggerContainer className="space-y-6" staggerDelay={0.08}>
          {/* Device Name */}
          <StaggerChild>
            <SettingCard title="Device Name" description="How this device appears to others">
              <input
                type="text"
                value={settings.deviceName}
                onChange={(e) => update('deviceName', e.target.value)}
                placeholder="Auto-detected"
                className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-primary-500 transition-colors"
              />
            </SettingCard>
          </StaggerChild>

          {/* Port */}
          <StaggerChild>
            <SettingCard title="Port" description="Server listening port">
              <input
                type="number"
                value={settings.port}
                onChange={(e) => update('port', parseInt(e.target.value) || 7878)}
                min={1024}
                max={65535}
                className="w-32 bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary-500 transition-colors"
              />
            </SettingCard>
          </StaggerChild>

          {/* TLS */}
          <StaggerChild>
            <SettingCard title="TLS Encryption" description="Encrypt all file transfers (recommended)">
              <ToggleSwitch
                checked={settings.enableTls}
                onChange={(v) => update('enableTls', v)}
              />
            </SettingCard>
          </StaggerChild>

          {/* mDNS */}
          <StaggerChild>
            <SettingCard title="Device Discovery" description="Broadcast this device via mDNS">
              <ToggleSwitch
                checked={settings.enableMdns}
                onChange={(v) => update('enableMdns', v)}
              />
            </SettingCard>
          </StaggerChild>

          {/* Chunk Size */}
          <StaggerChild>
            <SettingCard title="Chunk Size" description="Size of each transfer chunk (MB)">
              <select
                value={settings.chunkSize}
                onChange={(e) => update('chunkSize', parseInt(e.target.value))}
                className="bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary-500 transition-colors"
              >
                <option value={1}>1 MB</option>
                <option value={2}>2 MB</option>
                <option value={4}>4 MB</option>
                <option value={8}>8 MB</option>
                <option value={16}>16 MB</option>
              </select>
            </SettingCard>
          </StaggerChild>
        </StaggerContainer>

        {/* Version info */}
        <motion.div
          className="mt-12 text-center text-xs text-slate-600"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          YAFTS v0.1.0 — Yet Another File Transfer System
        </motion.div>
      </AnimatedContainer>
    </div>
  );
}

function SettingCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-light rounded-xl p-5 flex items-center justify-between gap-4">
      <div>
        <h3 className="text-sm font-medium text-white">{title}</h3>
        <p className="text-xs text-slate-400 mt-0.5">{description}</p>
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

function ToggleSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <motion.button
      onClick={() => onChange(!checked)}
      className={`relative w-12 h-7 rounded-full transition-colors ${
        checked ? 'bg-primary-500' : 'bg-slate-600'
      }`}
    >
      <motion.div
        className="absolute top-1 w-5 h-5 bg-white rounded-full shadow-md"
        animate={{ left: checked ? 24 : 4 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      />
    </motion.button>
  );
}
