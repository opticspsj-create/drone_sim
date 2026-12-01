import React from 'react';
import { DroneSettings } from '../types/drone';
import { X, Sliders, Shield, Volume2, Music, RotateCcw } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: DroneSettings;
  onUpdateSettings: (newSettings: Partial<DroneSettings>) => void;
  onResetMissions: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onResetMissions,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md overflow-y-auto select-none">
      <div className="relative w-full max-w-lg bg-[#faf6ee] text-slate-800 rounded-3xl shadow-2xl border-2 border-[#e6dbc8] overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-base sm:text-lg font-bold">드론 비행 환경설정</h3>
              <p className="text-[11px] text-slate-300">내 손에 맞는 조종 모드와 소리를 조절해보세요</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {/* 0. Device Mode (Phone vs Tablet) */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <label className="text-xs font-bold text-slate-800 block mb-1">화면 조종 인터페이스 버전</label>
            <p className="text-[11px] text-slate-500 mb-3">
              현재 플레이하는 기기(스마트폰 또는 태블릿)에 맞추어 터치 스틱 크기를 최적화합니다.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onUpdateSettings({ deviceMode: 'phone' })}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  settings.deviceMode === 'phone'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                📱 스마트폰 버전
                <span className="block text-[10px] font-normal opacity-85 mt-0.5">양손 엄지 반경 최적화</span>
              </button>
              <button
                onClick={() => onUpdateSettings({ deviceMode: 'tablet' })}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  settings.deviceMode === 'tablet'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                📟 태블릿 버전
                <span className="block text-[10px] font-normal opacity-85 mt-0.5">넓은 화면 & 대형 터치 스틱</span>
              </button>
            </div>
          </div>

          {/* 1. Control Mode (Mode 2 vs Mode 1) */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <label className="text-xs font-bold text-slate-800 block mb-1">조종기 모드 (Control Mode)</label>
            <p className="text-[11px] text-slate-500 mb-3">
              드론 레이싱 및 일반 촬영 드론은 <b>모드 2</b>를 권장합니다.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onUpdateSettings({ controlMode: 'mode2' })}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  settings.controlMode === 'mode2'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                모드 2 (표준 추천)
                <span className="block text-[10px] font-normal opacity-85 mt-0.5">왼손:고도 / 오른손:비행</span>
              </button>
              <button
                onClick={() => onUpdateSettings({ controlMode: 'mode1' })}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  settings.controlMode === 'mode1'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                모드 1 (클래식)
                <span className="block text-[10px] font-normal opacity-85 mt-0.5">오른손:고도 / 왼손:피치</span>
              </button>
            </div>
          </div>

          {/* 2. Control Sensitivity */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-bold text-slate-800">조종 스틱 민감도</label>
              <span className="text-xs font-mono font-bold text-emerald-700">
                {Math.round(settings.controlSensitivity * 100)}%
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mb-2">
              처음에는 70~100%로 천천히 익히는 것이 좋아요.
            </p>
            <input
              type="range"
              min="0.5"
              max="1.5"
              step="0.1"
              value={settings.controlSensitivity}
              onChange={(e) => onUpdateSettings({ controlSensitivity: parseFloat(e.target.value) })}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>

          {/* 3. Auto Altitude Hold (Beginner Assist) */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-slate-800">스마트 고도 자동 유지 (Altitude Hold)</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                손을 떼면 현재 고도를 자동으로 유지합니다. (초보자 필수)
              </p>
            </div>
            <button
              onClick={() => onUpdateSettings({ autoAltitudeHold: !settings.autoAltitudeHold })}
              className={`w-12 h-6 rounded-full p-1 transition-colors ${
                settings.autoAltitudeHold ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  settings.autoAltitudeHold ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 4. Audio Sliders */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-amber-600" /> 지브리 배경 음악 음량
                </span>
                <span className="text-xs font-mono font-bold text-slate-500">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.musicVolume}
                onChange={(e) => onUpdateSettings({ musicVolume: parseFloat(e.target.value) })}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600" /> 모터 소리 & 효과음 음량
                </span>
                <span className="text-xs font-mono font-bold text-slate-500">
                  {Math.round(settings.soundVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.soundVolume}
                onChange={(e) => onUpdateSettings({ soundVolume: parseFloat(e.target.value) })}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>
          </div>

          {/* Reset Missions button */}
          <div className="pt-2">
            <button
              onClick={() => {
                if (confirm('모든 미션 진행 상태를 처음으로 되돌릴까요?')) {
                  onResetMissions();
                  onClose();
                }
              }}
              className="w-full py-2.5 px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              미션 진행 상황 초기화
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
