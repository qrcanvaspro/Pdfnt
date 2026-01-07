
import React, { useState, useCallback, useRef } from 'react';
import { UploadedImage, PdfOptions, AiAnalysisResult } from './types';
import { ICONS } from './constants';
import { generatePdf } from './services/pdfService';
import { analyzeImages, removeBackground } from './services/geminiService';

const App: React.FC = () => {
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [options, setOptions] = useState<PdfOptions>({
    title: 'My Document',
    author: '',
    quality: 0.8,
    pageSize: 'a4',
    orientation: 'p',
    margins: 10,
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [analysis, setAnalysis] = useState<AiAnalysisResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const filesArray = Array.from(files) as File[];
    const newImages: UploadedImage[] = filesArray.map((file, index) => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      previewUrl: URL.createObjectURL(file),
      name: file.name,
      size: file.size,
      type: file.type,
      order: images.length + index,
    }));

    setImages(prev => [...prev, ...newImages]);
  }, [images.length]);

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };

  const moveImage = (index: number, direction: 'up' | 'down') => {
    const newImages = [...images];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newImages.length) return;
    
    [newImages[index], newImages[targetIndex]] = [newImages[targetIndex], newImages[index]];
    setImages(newImages);
  };

  const handleSmartAnalyze = async () => {
    if (images.length === 0) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeImages(images.map(img => img.previewUrl));
      setAnalysis(result);
      setOptions(prev => ({ ...prev, title: result.suggestedTitle }));
    } catch (error) {
      console.error("AI Analysis failed:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRemoveBackground = async (id: string) => {
    const targetImg = images.find(img => img.id === id);
    if (!targetImg) return;

    setProcessingIds(prev => new Set(prev).add(id));
    try {
      const cleanedUrl = await removeBackground(targetImg.previewUrl);
      setImages(prev => prev.map(img => img.id === id ? { ...img, previewUrl: cleanedUrl } : img));
    } catch (error) {
      console.error("Background removal failed:", error);
      alert("Failed to remove background. Please try again.");
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleGeneratePdf = async () => {
    if (images.length === 0) return;
    setIsGenerating(true);
    try {
      const pdfBlob = await generatePdf(images, options);
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${options.title.replace(/\s+/g, '_')}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("PDF generation failed:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <ICONS.FileUp className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">VisionPDF <span className="text-blue-600">Pro</span></h1>
          </div>
          
          <div className="flex items-center space-x-3">
            {images.length > 0 && (
              <button
                onClick={handleSmartAnalyze}
                disabled={isAnalyzing}
                className={`flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  isAnalyzing 
                  ? 'bg-purple-50 text-purple-300' 
                  : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                }`}
              >
                <ICONS.Sparkles className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
                <span>{isAnalyzing ? 'Analyzing...' : 'Smart Analyze'}</span>
              </button>
            )}
            
            <button
              onClick={handleGeneratePdf}
              disabled={images.length === 0 || isGenerating}
              className={`flex items-center space-x-2 px-6 py-2 rounded-full text-sm font-bold shadow-md transition-all ${
                images.length === 0 || isGenerating
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'
              }`}
            >
              <ICONS.Download className={`w-4 h-4 ${isGenerating ? 'animate-bounce' : ''}`} />
              <span>{isGenerating ? 'Creating PDF...' : 'Download PDF'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Workspace */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Upload Area */}
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="bg-white border-2 border-dashed border-gray-300 rounded-2xl p-12 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-all group"
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                multiple 
                accept="image/*" 
                className="hidden" 
              />
              <div className="flex flex-col items-center">
                <div className="bg-blue-50 p-4 rounded-full group-hover:bg-blue-100 transition-colors mb-4">
                  <ICONS.FileUp className="w-10 h-10 text-blue-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Drag and drop images here</h3>
                <p className="text-gray-500 mt-1">Supports PNG, JPEG, WEBP. Up to 20MB per file.</p>
                <button className="mt-6 px-6 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Select Files
                </button>
              </div>
            </div>

            {/* AI Insights Card */}
            {analysis && (
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-100 rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <ICONS.Sparkles className="w-24 h-24 text-purple-600" />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-purple-900 font-bold flex items-center">
                      <ICONS.Sparkles className="w-5 h-5 mr-2" />
                      Smart Insights
                    </h3>
                    <button onClick={() => setAnalysis(null)} className="text-purple-400 hover:text-purple-600">
                      <ICONS.X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-purple-800 text-sm leading-relaxed mb-4">
                    {analysis.summary}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {analysis.tags.map(tag => (
                      <span key={tag} className="px-3 py-1 bg-purple-200/50 text-purple-700 text-xs font-semibold rounded-full border border-purple-300/50">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Images Grid */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Document Pages ({images.length})</h2>
                {images.length > 0 && (
                  <button 
                    onClick={() => setImages([])}
                    className="text-sm text-red-500 hover:text-red-600 font-medium"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {images.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
                  <p className="text-gray-400">No images uploaded yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {images.map((img, index) => {
                    const isCleaning = processingIds.has(img.id);
                    return (
                      <div 
                        key={img.id}
                        className={`group relative aspect-[3/4] bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-all ${isCleaning ? 'ring-2 ring-blue-500 animate-pulse' : ''}`}
                      >
                        <img 
                          src={img.previewUrl} 
                          alt={img.name} 
                          className={`w-full h-full object-cover ${isCleaning ? 'blur-[2px] opacity-70' : ''}`}
                        />
                        
                        {/* Cleaning Overlay */}
                        {isCleaning && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/40 backdrop-blur-sm z-20">
                            <ICONS.Wand2 className="w-8 h-8 text-blue-600 animate-bounce mb-2" />
                            <span className="text-[10px] font-bold text-blue-700 uppercase tracking-widest">Cleaning...</span>
                          </div>
                        )}

                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 space-y-2 z-10">
                          <div className="flex items-center space-x-2">
                            <button 
                              onClick={() => moveImage(index, 'up')}
                              disabled={index === 0 || isCleaning}
                              className={`p-1.5 bg-white rounded-full text-gray-700 hover:bg-gray-100 ${index === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              <ICONS.ChevronUp className="w-4 h-4" />
                            </button>
                            <button 
                               onClick={() => moveImage(index, 'down')}
                               disabled={index === images.length - 1 || isCleaning}
                               className={`p-1.5 bg-white rounded-full text-gray-700 hover:bg-gray-100 ${index === images.length - 1 ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              <ICONS.ChevronDown className="w-4 h-4" />
                            </button>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <button 
                              onClick={() => handleRemoveBackground(img.id)}
                              disabled={isCleaning}
                              title="Magic Background Removal"
                              className="p-1.5 bg-blue-600 rounded-full text-white hover:bg-blue-700 transition-colors shadow-lg"
                            >
                              <ICONS.Wand2 className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => removeImage(img.id)}
                              disabled={isCleaning}
                              className="p-1.5 bg-red-500 rounded-full text-white hover:bg-red-600 transition-colors shadow-lg"
                            >
                              <ICONS.Trash className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/50 backdrop-blur-sm text-white text-[10px] font-bold rounded">
                          PAGE {index + 1}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar Settings */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm sticky top-24">
              <div className="flex items-center space-x-2 mb-6">
                <ICONS.Settings className="w-5 h-5 text-gray-400" />
                <h2 className="font-bold text-gray-900">PDF Configuration</h2>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Document Title</label>
                  <input 
                    type="text" 
                    value={options.title}
                    onChange={e => setOptions(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
                    placeholder="Enter PDF title..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Author</label>
                  <input 
                    type="text" 
                    value={options.author}
                    onChange={e => setOptions(prev => ({ ...prev, author: e.target.value }))}
                    className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
                    placeholder="Document author name..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Page Size</label>
                    <select 
                      value={options.pageSize}
                      onChange={e => setOptions(prev => ({ ...prev, pageSize: e.target.value as any }))}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    >
                      <option value="a4">A4</option>
                      <option value="letter">Letter</option>
                      <option value="legal">Legal</option>
                      <option value="original">Original</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Orientation</label>
                    <select 
                      value={options.orientation}
                      onChange={e => setOptions(prev => ({ ...prev, orientation: e.target.value as any }))}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    >
                      <option value="p">Portrait</option>
                      <option value="l">Landscape</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Margins ({options.margins}mm)</label>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="50" 
                    step="5"
                    value={options.margins}
                    onChange={e => setOptions(prev => ({ ...prev, margins: parseInt(e.target.value) }))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Quality ({Math.round(options.quality * 100)}%)</label>
                  </div>
                  <input 
                    type="range" 
                    min="0.1" 
                    max="1" 
                    step="0.1"
                    value={options.quality}
                    onChange={e => setOptions(prev => ({ ...prev, quality: parseFloat(e.target.value) }))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-100">
                <div className="flex justify-between items-center text-sm text-gray-500 mb-4">
                  <span>Estimated Size:</span>
                  <span className="font-medium">
                    {images.length > 0 
                      ? `${(images.reduce((acc, img) => acc + img.size, 0) / (1024 * 1024)).toFixed(1)} MB` 
                      : '0 MB'}
                  </span>
                </div>
                <button 
                  onClick={handleGeneratePdf}
                  disabled={images.length === 0 || isGenerating}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-200 transition-all disabled:opacity-50 disabled:shadow-none flex items-center justify-center space-x-2"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Generating...</span>
                    </>
                  ) : (
                    <span>Download PDF Now</span>
                  )}
                </button>
              </div>
            </div>

            {/* Pro Tip Card */}
            <div className="bg-blue-50 rounded-2xl p-6 border border-blue-100">
              <h4 className="text-blue-800 font-bold text-sm mb-2">AI Magic Clean</h4>
              <p className="text-blue-700 text-xs leading-relaxed">
                Click the <ICONS.Wand2 className="w-3 h-3 inline-block" /> icon on any page to remove unusual background elements and isolate the main subject for a professional look.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Branding */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-gray-200 py-3 px-8 flex justify-between items-center z-40">
        <p className="text-[10px] text-gray-400 font-medium">© 2024 VisionPDF Pro. SECURE LOCAL PROCESSING.</p>
        <div className="flex items-center space-x-4">
           <span className="text-[10px] text-green-500 font-bold flex items-center">
             <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1 animate-pulse"></div>
             SYSTEM READY
           </span>
        </div>
      </footer>
    </div>
  );
};

export default App;
