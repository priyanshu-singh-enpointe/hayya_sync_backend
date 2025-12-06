

import multer from 'multer';
import { Request } from 'express';

const storage = multer.memoryStorage();

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
): void => {
  const allowedMimes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
    'application/vnd.ms-excel', // .xls
    'text/csv', // .csv
    'application/csv', // .csv
  ];

  const allowedExtensions = ['.xlsx', '.xls', '.csv'];

  const fileExtension = file.originalname.toLowerCase().split('.').pop();
  const isValidExtension = fileExtension && allowedExtensions.includes(`.${fileExtension}`);
  const isValidMime = file.mimetype && allowedMimes.includes(file.mimetype);

  if (isValidExtension || isValidMime) {
    cb(null, true);
  } else {
    cb(
      new Error(
        `Invalid file type. Only Excel (.xlsx, .xls) and CSV (.csv) files are allowed.`
      ) as any
    );
  }
};

export const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

export const singleFileUpload = uploadMiddleware.single('file');

