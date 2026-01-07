
import { jsPDF } from 'jspdf';
import { UploadedImage, PdfOptions } from '../types';

export const generatePdf = async (images: UploadedImage[], options: PdfOptions): Promise<Blob> => {
  const { pageSize, orientation, quality, margins, title, author } = options;
  
  const doc = new jsPDF({
    orientation: orientation,
    unit: 'mm',
    format: pageSize === 'original' ? 'a4' : pageSize,
  });

  // Set metadata
  doc.setProperties({
    title: title,
    subject: 'Generated via VisionPDF Pro',
    author: author,
    creator: 'VisionPDF Pro'
  });

  for (let i = 0; i < images.length; i++) {
    const imgData = images[i].previewUrl;
    
    // Add new page for subsequent images
    if (i > 0) {
      doc.addPage();
    }

    const img = new Image();
    img.src = imgData;
    
    await new Promise((resolve) => {
      img.onload = resolve;
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    const usableWidth = pageWidth - (margins * 2);
    const usableHeight = pageHeight - (margins * 2);

    let imgWidth = img.width;
    let imgHeight = img.height;
    
    const ratio = Math.min(usableWidth / imgWidth, usableHeight / imgHeight);
    
    const finalWidth = imgWidth * ratio;
    const finalHeight = imgHeight * ratio;
    
    const x = (pageWidth - finalWidth) / 2;
    const y = (pageHeight - finalHeight) / 2;

    doc.addImage(imgData, 'JPEG', x, y, finalWidth, finalHeight, undefined, 'FAST', 0);
  }

  return doc.output('blob');
};
