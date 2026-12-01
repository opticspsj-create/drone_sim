import React, { useState } from 'react';
import { Play, Sparkles, Compass, ShieldCheck, ChevronRight, X, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw, RotateCw } from 'lucide-react';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartFlight: () => void;
  isInitialScreen?: boolean;
}

export const TutorialModal: React.FC<TutorialModalProps> = ({
  isOpen,
  onClose,
  onStartFlight,
  isInitialScreen = false,
}) => {
  const [activeTab, setActiveTab] = useState<'sticks' | 'rules' | 'missions'>('sticks');
  const [demoStick, setDemoStick] = useState<'throttle' | 'yaw' | 'pitch' | 'roll'>('throttle');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md overflow-y-auto select-none">
      <div className="relative w-full max-w-2xl bg-gradient-to-b from-[#fbf8f2] to-[#f4ede1] text-slate-800 rounded-3xl shadow-2xl border-2 border-[#e6dbc8] overflow-hidden my-auto max-h-[92dvh] flex flex-col [word-break:keep-all]">
        {/* Ghibli style Header Banner (High-Contrast) */}
        <div className="relative bg-gradient-to-r from-[#1d4b42] via-[#245c51] to-[#2b6b5e] p-4 sm:p-6 text-white text-center border-b border-emerald-950/30">
          {/* Close button if not initial screen */}
          {!isInitialScreen && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-950/35 hover:bg-slate-950/55 border border-white/25 flex items-center justify-center text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/35 border border-white/25 text-xs font-bold backdrop-blur-sm mb-2 text-white shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>초보자 & 학생을 위한 드론 교실</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white drop-shadow-md">
            스카이 버디 (Sky Buddy) 조종 가이드
          </h2>
          <p className="text-xs sm:text-sm text-white/95 font-medium mt-1 drop-shadow-sm leading-snug">
            스마트폰 양손 터치로 누구나 3분 만에
            <br className="sm:hidden" /> 드론 조종사가 될 수 있어요!
          </p>

          {/* Navigation Tabs */}
          <div className="flex justify-center gap-1.5 mt-4 p-1.5 bg-slate-950/45 border border-white/20 rounded-xl max-w-xl w-full mx-auto shadow-inner">
            <button
              onClick={() => setActiveTab('sticks')}
              className={`flex-1 py-2 px-2 text-xs sm:text-[13px] font-black rounded-lg transition-all flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 leading-tight ${
                activeTab === 'sticks'
                  ? 'bg-white text-slate-950 shadow-md ring-2 ring-amber-300/80'
                  : 'text-white bg-white/10 hover:bg-white/20'
              }`}
            >
              <span className="whitespace-nowrap">🎮 양손 조종법</span>
              <span className="text-[11px] font-bold opacity-85 whitespace-nowrap">(모드 2)</span>
            </button>
            <button
              onClick={() => setActiveTab('rules')}
              className={`flex-1 py-2 px-2 text-xs sm:text-[13px] font-black rounded-lg transition-all flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 leading-tight ${
                activeTab === 'rules'
                  ? 'bg-white text-slate-950 shadow-md ring-2 ring-amber-300/80'
                  : 'text-white bg-white/10 hover:bg-white/20'
              }`}
            >
              <span className="whitespace-nowrap">🛡️ 안전</span>
              <span className="whitespace-nowrap">3대 수칙</span>
            </button>
            <button
              onClick={() => setActiveTab('missions')}
              className={`flex-1 py-2 px-2 text-xs sm:text-[13px] font-black rounded-lg transition-all flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 leading-tight ${
                activeTab === 'missions'
                  ? 'bg-white text-slate-950 shadow-md ring-2 ring-amber-300/80'
                  : 'text-white bg-white/10 hover:bg-white/20'
              }`}
            >
              <span className="whitespace-nowrap">🏆 비행</span>
              <span className="whitespace-nowrap">미션 안내</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Mode 2 Stick Controls */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 text-slate-900">
          {activeTab === 'sticks' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-emerald-100/85 border border-emerald-300 rounded-2xl flex items-start sm:items-center gap-3">
                <span className="text-2xl shrink-0">🌱</span>
                <p className="text-xs sm:text-sm text-slate-900 leading-relaxed font-semibold">
                  전 세계 드론에서 가장 널리 쓰이는 <b className="text-emerald-950">모드 2(Mode 2)</b> 방식입니다.
                  <br className="hidden sm:inline" /> 왼손은 높이와 방향, 오른손은 앞뒤·좌우 이동을 담당해요!
                </p>
              </div>

              {/* Two Hands Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Left Stick Card */}
                <div className="p-4 rounded-2xl bg-white border-2 border-emerald-200 shadow-sm relative overflow-hidden flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-3">
                    <span className="text-xs font-black text-emerald-950 bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 rounded-md whitespace-nowrap">
                      왼손 (Left Stick)
                    </span>
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">고도 &amp; 제자리 회전</span>
                  </div>

                  {/* Non-overlapping Cross Stick Diagram */}
                  <div className="flex flex-col items-center justify-center gap-1.5 my-2 py-2 px-2 rounded-xl bg-slate-50 border border-slate-200/90">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-300 text-[11px] font-black text-emerald-950 whitespace-nowrap">
                      ▲ 상승
                    </span>
                    <div className="flex items-center justify-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[11px] font-black text-slate-800 shadow-xs whitespace-nowrap">
                        ◀ 좌회전
                      </span>
                      <div className="relative w-20 h-20 rounded-full bg-white border-2 border-emerald-600/60 flex items-center justify-center shadow-inner shrink-0">
                        <div className="absolute inset-x-2 top-1/2 h-px bg-emerald-200/80" />
                        <div className="absolute inset-y-2 left-1/2 w-px bg-emerald-200/80" />
                        <div className="relative z-10 w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center font-black text-xs shadow-md ring-2 ring-white">
                          왼손
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[11px] font-black text-slate-800 shadow-xs whitespace-nowrap">
                        우회전 ▶
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[11px] font-black text-slate-800 shadow-xs whitespace-nowrap">
                      ▼ 하강
                    </span>
                  </div>

                  <ul className="text-xs space-y-2 text-slate-800 font-medium mt-2">
                    <li className="flex items-start gap-2">
                      <ArrowUp className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <div className="leading-snug">
                        <span className="font-black text-slate-950">위로 밀기 (Throttle)</span>
                        <span className="block text-slate-700 font-semibold">하늘 위로 수직 상승</span>
                      </div>
                    </li>
                    <li className="flex items-start gap-2">
                      <ArrowDown className="w-3.5 h-3.5 text-slate-700 shrink-0 mt-0.5" />
                      <div className="leading-snug">
                        <span className="font-black text-slate-950">아래로 당기기</span>
                        <span className="block text-slate-700 font-semibold">바닥으로 하강 및 착륙</span>
                      </div>
                    </li>
                    <li className="flex items-start gap-2">
                      <RotateCcw className="w-3.5 h-3.5 text-slate-700 shrink-0 mt-0.5" />
                      <div className="leading-snug">
                        <span className="font-black text-slate-950">좌/우 밀기 (Yaw)</span>
                        <span className="block text-slate-700 font-semibold">드론 기수(머리) 제자리 회전</span>
                      </div>
                    </li>
                  </ul>
                </div>

                {/* Right Stick Card */}
                <div className="p-4 rounded-2xl bg-white border-2 border-amber-200 shadow-sm relative overflow-hidden flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-3">
                    <span className="text-xs font-black text-amber-950 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-md whitespace-nowrap">
                      오른손 (Right Stick)
                    </span>
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">전후좌우 비행</span>
                  </div>

                  {/* Non-overlapping Cross Stick Diagram */}
                  <div className="flex flex-col items-center justify-center gap-1.5 my-2 py-2 px-2 rounded-xl bg-slate-50 border border-slate-200/90">
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-[11px] font-black text-amber-950 whitespace-nowrap">
                      ▲ 전진
                    </span>
                    <div className="flex items-center justify-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[11px] font-black text-slate-800 shadow-xs whitespace-nowrap">
                        ◀ 좌이동
                      </span>
                      <div className="relative w-20 h-20 rounded-full bg-white border-2 border-amber-600/60 flex items-center justify-center shadow-inner shrink-0">
                        <div className="absolute inset-x-2 top-1/2 h-px bg-amber-200/80" />
                        <div className="absolute inset-y-2 left-1/2 w-px bg-amber-200/80" />
                        <div className="relative z-10 w-10 h-10 rounded-full bg-amber-700 text-white flex items-center justify-center font-black text-[11px] shadow-md ring-2 ring-white">
                          오른손
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[11px] font-black text-slate-800 shadow-xs whitespace-nowrap">
                        우이동 ▶
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[11px] font-black text-slate-800 shadow-xs whitespace-nowrap">
                      ▼ 후진
                    </span>
                  </div>

                  <ul className="text-xs space-y-2 text-slate-800 font-medium mt-2">
                    <li className="flex items-start gap-2">
                      <ArrowUp className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                      <div className="leading-snug">
                        <span className="font-black text-slate-950">앞으로 밀기 (Pitch)</span>
                        <span className="block text-slate-700 font-semibold">바라보는 방향으로 전진</span>
                      </div>
                    </li>
                    <li className="flex items-start gap-2">
                      <ArrowDown className="w-3.5 h-3.5 text-slate-700 shrink-0 mt-0.5" />
                      <div className="leading-snug">
                        <span className="font-black text-slate-950">뒤로 당기기</span>
                        <span className="block text-slate-700 font-semibold">뒤쪽으로 안전하게 후진</span>
                      </div>
                    </li>
                    <li className="flex items-start gap-2">
                      <ArrowLeft className="w-3.5 h-3.5 text-slate-700 shrink-0 mt-0.5" />
                      <div className="leading-snug">
                        <span className="font-black text-slate-950">좌/우 밀기 (Roll)</span>
                        <span className="block text-slate-700 font-semibold">좌우로 부드럽게 평행 이동</span>
                      </div>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Safety Rules */}
          {activeTab === 'rules' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-white border border-slate-300 shadow-sm flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-black text-sm shrink-0">
                  1
                </span>
                <div>
                  <h4 className="text-sm font-black text-slate-950">손가락은 부드럽게 살짝만 밀기</h4>
                  <p className="text-xs text-slate-700 font-medium mt-1 leading-relaxed">
                    처음 조종할 때 스틱을 끝까지 팍 밀면 드론이 너무 빠르게 움직여 부딪힐 수 있어요. 손가락 끝으로 살짝만 기울여보세요!
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-300 shadow-sm flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center font-black text-sm shrink-0">
                  2
                </span>
                <div>
                  <h4 className="text-sm font-black text-slate-950">당황할 땐 손을 놓으면 자동 호버링!</h4>
                  <p className="text-xs text-slate-700 font-medium mt-1 leading-relaxed">
                    방향을 헷갈리거나 벽에 가까워지면 손을 떼세요. 스카이 버디 드론은 스마트 고도 유지 센서로 공중에 피봇 정지(호버링)합니다.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-300 shadow-sm flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl bg-sky-100 text-sky-900 flex items-center justify-center font-black text-sm shrink-0">
                  3
                </span>
                <div>
                  <h4 className="text-sm font-black text-slate-950">땅에 비치는 실시간 드론 그림자 활용하기</h4>
                  <p className="text-xs text-slate-700 font-medium mt-1 leading-relaxed">
                    착륙할 때 드론 아래 땅에 생기는 <b>동적 그림자</b>와 <b>초록색 착륙 링</b>을 확인하세요. 헬리패드(H) 정중앙에 그림자를 맞추면 100점 만점으로 착륙할 수 있어요!
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-300 shadow-sm flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl bg-purple-100 text-purple-900 flex items-center justify-center font-black text-sm shrink-0">
                  4
                </span>
                <div>
                  <h4 className="text-sm font-black text-slate-950">스마트폰 & 태블릿 2가지 버전 지원</h4>
                  <p className="text-xs text-slate-700 font-medium mt-1 leading-relaxed">
                    상단 중앙의 <b>[📱 스마트폰 | 📟 태블릿]</b> 탭을 누르면 사용하는 화면 크기에 맞게 터치 조종 스틱 크기와 반경이 자동으로 최적화됩니다.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-300 shadow-sm flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center font-black text-sm shrink-0">
                  5
                </span>
                <div>
                  <h4 className="text-sm font-black text-slate-950">원터치 홈버튼 (RTH: Return to Home)</h4>
                  <p className="text-xs text-slate-700 font-medium mt-1 leading-relaxed">
                    길을 잃거나 복귀하고 싶을 때 하단 중앙이나 상단의 <b>[🏠 홈버튼(RTH)]</b>을 누르세요! 드론이 안전 고도로 상승 후 출발 헬리패드로 자동 비행하여 착륙합니다.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-300 shadow-sm flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-900 flex items-center justify-center font-black text-sm shrink-0">
                  6
                </span>
                <div>
                  <h4 className="text-sm font-black text-slate-950">최대 비행시간 5분 (300초 실시간 타이머)</h4>
                  <p className="text-xs text-slate-700 font-medium mt-1 leading-relaxed">
                    실제 비행 안전 기준에 따라 1회 비행은 <b>최대 5분</b>으로 제한됩니다. 상단 계측창에 남은 비행시간이 표시되며, 5분이 경과하면 안전하게 홈으로 자동 복귀합니다.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Missions Overview (8 Diverse Stages) */}
          {activeTab === 'missions' && (
            <div className="space-y-2.5">
              <div className="p-3 bg-white rounded-2xl border border-slate-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center font-black text-xs shrink-0">
                    M1
                  </span>
                  <div>
                    <h5 className="text-xs font-black text-slate-950">이륙과 호버링 (4초 안정 정지)</h5>
                    <p className="text-[11px] font-medium text-slate-700">2.5m 상공 황금 링 안에 가만히 머무르기</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-800 shrink-0">🏅 호버링 마스터</span>
              </div>

              <div className="p-3 bg-white rounded-2xl border border-slate-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-sky-100 text-sky-900 flex items-center justify-center font-black text-xs shrink-0">
                    M2
                  </span>
                  <div>
                    <h5 className="text-xs font-black text-slate-950">초원 아치 게이트 통과</h5>
                    <p className="text-[11px] font-medium text-slate-700">앞쪽으로 3개의 관문 링 순서대로 통과하기</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-sky-800 shrink-0">🌟 바람길 조종사</span>
              </div>

              <div className="p-3 bg-white rounded-2xl border border-slate-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center font-black text-xs shrink-0">
                    M3
                  </span>
                  <div>
                    <h5 className="text-xs font-black text-slate-950">풍차 언덕 슬라롬 선회</h5>
                    <p className="text-[11px] font-medium text-slate-700">풍차 날개를 피하며 기수(Yaw)를 돌려 곡선 비행</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-amber-800 shrink-0">🧭 네비게이터</span>
              </div>

              <div className="p-3 bg-white rounded-2xl border border-slate-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-900 flex items-center justify-center font-black text-xs shrink-0">
                    M4
                  </span>
                  <div>
                    <h5 className="text-xs font-black text-slate-950">거대 열기구 탐색 (노을 상공 14m)</h5>
                    <p className="text-[11px] font-medium text-slate-700">붉은 열기구 옆쪽에 둘러진 황금 링 3개 통과하기</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-orange-800 shrink-0">🎈 천공의 탐험가</span>
              </div>

              <div className="p-3 bg-white rounded-2xl border border-slate-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-900 flex items-center justify-center font-black text-xs shrink-0">
                    M5
                  </span>
                  <div>
                    <h5 className="text-xs font-black text-slate-950">반딧불이 호수 야간 비행 (밤)</h5>
                    <p className="text-[11px] font-medium text-slate-700">반딧불이가 춤추는 물가와 나룻배 링 3개 통과</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-indigo-800 shrink-0">🌙 반딧불이 길잡이</span>
              </div>

              <div className="p-3 bg-white rounded-2xl border border-slate-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-rose-100 text-rose-900 flex items-center justify-center font-black text-xs shrink-0">
                    M6
                  </span>
                  <div>
                    <h5 className="text-xs font-black text-slate-950">하늘 푸드 슈팅 게임 (음식 타겟)</h5>
                    <p className="text-[11px] font-medium text-slate-700">공중에 뜬 피자·버거·도넛·치킨·케이크 5개를 슈팅 버튼으로 명중!</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-rose-800 shrink-0">🍔 푸드 슈팅 챔피언</span>
              </div>

              <div className="p-3 bg-white rounded-2xl border border-slate-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-rose-100 text-rose-900 flex items-center justify-center font-black text-xs shrink-0">
                    M7
                  </span>
                  <div>
                    <h5 className="text-xs font-black text-slate-950">천공의 부유섬 정밀 착륙 (고도 16.5m)</h5>
                    <p className="text-[11px] font-medium text-slate-700">하늘에 뜬 바위섬 착륙장에 그림자를 맞춰 착지</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-rose-800 shrink-0">🏰 천공의 착륙왕</span>
              </div>

              <div className="p-3 bg-white rounded-2xl border border-slate-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center font-black text-xs shrink-0">
                    M8
                  </span>
                  <div>
                    <h5 className="text-xs font-black text-slate-950">움직이는 선물상자·풍선 & 최종 보스 슈팅</h5>
                    <p className="text-[11px] font-medium text-slate-700">선물상자·풍선 10개 격추 후 초대형 보스 상자를 터트리면 대폭죽!</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-amber-800 shrink-0">👑 불꽃 슈팅 마스터</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Action Button */}
        <div className="p-4 sm:p-5 bg-[#eae0cd] border-t border-[#d7c6ab] flex items-center justify-between gap-3">
          <div className="text-xs font-semibold text-slate-800 hidden sm:block">
            키보드: <kbd className="px-1.5 py-0.5 bg-white text-slate-900 font-bold rounded border border-slate-300 text-[11px]">W/A/S/D</kbd> (왼손) + <kbd className="px-1.5 py-0.5 bg-white text-slate-900 font-bold rounded border border-slate-300 text-[11px]">방향키</kbd> (오른손)
          </div>

          <button
            onClick={onStartFlight}
            className="flex-1 sm:flex-none sm:min-w-[220px] h-12 px-6 rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-600 hover:to-teal-600 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/25 active:scale-95 transition-all"
          >
            <span>시뮬레이션 조종 시작하기!</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
