import React, { useState, useRef } from 'react';
import { generateVideo } from '../services/geminiService';

interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VideoModal: React.FC<VideoModalProps> = ({ isOpen, onClose }) => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setSelectedImage(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!prompt && !selectedImage) return;
    setIsLoading(true);
    setError('');
    setVideoUrl(null);
    try {
      // Remove header from base64 if present for image
      const rawImage = selectedImage ? selectedImage.split(',')[1] : undefined;
      const url = await generateVideo(prompt, rawImage);
      setVideoUrl(url);
    } catch (e) {
      setError('Failed to generate video. Ensure you have selected a paid API key.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setPrompt('');
    setSelectedImage(null);
    setVideoUrl(null);
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="bg-chef-500 p-4 flex justify-between items-center">
          <h3 className="text-white font-serif font-bold text-xl">Veo Video Studio</h3>
          <button onClick={handleClose} className="text-white hover:text-chef-100 text-2xl">&times;</button>
        </div>
        
        <div className="p-6 space-y-4">
          <p className="text-gray-600 text-sm">
            Create a short cooking visualization using <strong>Veo 3.1</strong>.
            You can describe a scene or upload an image to animate it.
          </p>

          {!videoUrl && (
            <div className="space-y-4">
              {/* Image Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Reference Image (Optional)</label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer hover:border-chef-400 transition"
                >
                  {selectedImage ? (
                    <div className="relative w-full h-32">
                       <img src={selectedImage} alt="Ref" className="w-full h-full object-cover rounded" />
                       <button 
                         onClick={(e) => { e.stopPropagation(); setSelectedImage(null); }}
                         className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 text-xs"
                       >
                         &times;
                       </button>
                    </div>
                  ) : (
                    <div className="text-gray-400 text-center">
                      <span className="text-2xl block mb-1">📷</span>
                      <span className="text-xs">Click to upload image</span>
                    </div>
                  )}
                  <input type="file" ref={fileInputRef} accept="image/*" className="hidden" onChange={handleFileSelect} />
                </div>
              </div>

              {/* Text Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Video Prompt</label>
                <textarea 
                  className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-chef-500 focus:outline-none"
                  rows={3}
                  placeholder="A cinematic slow-motion shot of pouring glaze over a chocolate cake..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </div>
            </div>
          )}

          {error && <div className="text-red-500 text-sm bg-red-50 p-2 rounded">{error}</div>}

          {isLoading && (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-chef-600 mb-2"></div>
              <p className="text-chef-600 animate-pulse">Cooking up your video (this takes ~1 min)...</p>
            </div>
          )}

          {videoUrl && (
            <div className="rounded-lg overflow-hidden border border-gray-200 bg-black">
              <video controls autoPlay className="w-full aspect-video" src={videoUrl} />
            </div>
          )}
        </div>

        <div className="p-4 bg-gray-50 flex justify-end gap-2">
           <button 
             onClick={handleClose}
             className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg transition"
           >
             Close
           </button>
           {!videoUrl && !isLoading && (
             <button 
               onClick={handleGenerate}
               disabled={!prompt && !selectedImage}
               className="px-4 py-2 bg-chef-600 text-white rounded-lg hover:bg-chef-700 transition disabled:opacity-50"
             >
               Generate Video
             </button>
           )}
           {videoUrl && (
             <button 
               onClick={() => { setVideoUrl(null); setPrompt(''); setSelectedImage(null); }}
               className="px-4 py-2 bg-chef-600 text-white rounded-lg hover:bg-chef-700 transition"
             >
               New Video
             </button>
           )}
        </div>
      </div>
    </div>
  );
};
