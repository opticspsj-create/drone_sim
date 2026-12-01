import React from 'react';
import { DronePhoto } from '../types/drone';
import { X, Download, Trash2, Camera, Calendar, MapPin } from 'lucide-react';

interface PhotoAlbumModalProps {
  isOpen: boolean;
  onClose: () => void;
  photos: DronePhoto[];
  onDeletePhoto: (id: string) => void;
}

export const PhotoAlbumModal: React.FC<PhotoAlbumModalProps> = ({
  isOpen,
  onClose,
  photos,
  onDeletePhoto,
}) => {
  if (!isOpen) return null;

  const handleDownload = (photo: DronePhoto) => {
    const link = document.createElement('a');
    link.href = photo.dataUrl;
    link.download = `drone_photo_${photo.id}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md overflow-y-auto select-none">
      <div className="relative w-full max-w-2xl bg-[#faf6ee] text-slate-800 rounded-3xl shadow-2xl border-2 border-[#e6dbc8] overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-700 via-amber-600 to-amber-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-amber-200" />
            <div>
              <h3 className="text-base sm:text-lg font-bold">나의 드론 항공 사진첩</h3>
              <p className="text-[11px] text-amber-100">비행 중에 촬영한 지브리 풍경들 ({photos.length}장)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Photos Grid */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {photos.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Camera className="w-12 h-12 text-slate-400 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium">아직 촬영한 사진이 없어요!</p>
              <p className="text-xs text-slate-400 mt-1">
                비행 중에 상단 우측의 &apos;사진 촬영&apos; 버튼(📷)을 눌러 멋진 풍경을 담아보세요.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="bg-white p-3 rounded-2xl border-2 border-[#ede3d1] shadow-md hover:shadow-lg transition-shadow flex flex-col"
                >
                  {/* Photo Frame */}
                  <div className="relative rounded-xl overflow-hidden aspect-[4/3] bg-slate-900 border border-slate-200">
                    <img
                      src={photo.dataUrl}
                      alt={photo.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-[10px] text-white flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-300" />
                      <span>{photo.locationName}</span>
                    </div>
                  </div>

                  {/* Info & Actions */}
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <div>
                      <h4 className="font-bold text-slate-800">{photo.title}</h4>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        {photo.timestamp}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDownload(photo)}
                        className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                        title="기기에 사진 저장"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeletePhoto(photo.id)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                        title="사진 삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
