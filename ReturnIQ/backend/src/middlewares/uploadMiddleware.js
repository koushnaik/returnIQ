import multer from 'multer';

// In-memory buffer storage for direct Cloudinary streaming
const storage = multer.memoryStorage();

const invoiceFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid invoice format. Only PDF, JPEG, PNG, and WEBP documents are accepted.'), false);
  }
};

const evidenceFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/quicktime',
    'video/webm',
    'application/pdf',
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        'Invalid evidence format. Only photos (JPEG, PNG, WEBP), videos (MP4, QuickTime, WebM), and PDF diagnostic documents are accepted.'
      ),
      false
    );
  }
};

export const uploadInvoice = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: invoiceFilter,
});

export const uploadEvidence = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB per file
    files: 5, // up to 5 files
  },
  fileFilter: evidenceFilter,
});

export const uploadReturnPhoto = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB
  },
  fileFilter: invoiceFilter,
});
