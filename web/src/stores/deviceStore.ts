import { create } from 'zustand';
import type { DeviceInfo, DeviceId, SessionId } from '../types';

interface DeviceState {
  devices: DeviceInfo[];
  myDeviceId: DeviceId | null;
  myDeviceName: string | null;
  sessionId: SessionId | null;
  connected: boolean;
  setDevices: (devices: DeviceInfo[]) => void;
  addDevice: (device: DeviceInfo) => void;
  removeDevice: (deviceId: DeviceId) => void;
  setSessionInfo: (sessionId: SessionId, deviceId: DeviceId, deviceName: string) => void;
  setConnected: (connected: boolean) => void;
}

export const useDeviceStore = create<DeviceState>((set) => ({
  devices: [],
  myDeviceId: null,
  myDeviceName: null,
  sessionId: null,
  connected: false,

  setDevices: (devices) => set({ devices }),

  addDevice: (device) =>
    set((state) => {
      const exists = state.devices.some(
        (d) => d.device_id === device.device_id
      );
      if (exists) return state;
      return { devices: [...state.devices, device] };
    }),

  removeDevice: (deviceId) =>
    set((state) => ({
      devices: state.devices.filter((d) => d.device_id !== deviceId),
    })),

  setSessionInfo: (sessionId, deviceId, deviceName) =>
    set({ sessionId, myDeviceId: deviceId, myDeviceName: deviceName }),

  setConnected: (connected) => set({ connected }),
}));
