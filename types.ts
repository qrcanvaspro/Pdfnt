
export interface UploadedImage {
  id: string;
  file: File;
  previewUrl: string;
  name: string;
  size: number;
  type: string;
  order: number;
  aiDescription?: string;
}

export interface PdfOptions {
  title: string;
  author: string;
  quality: number; // 0.1 to 1.0
  pageSize: 'a4' | 'letter' | 'legal' | 'original';
  orientation: 'p' | 'l';
  margins: number; // in mm
}

export interface AiAnalysisResult {
  suggestedTitle: string;
  summary: string;
  tags: string[];
}
