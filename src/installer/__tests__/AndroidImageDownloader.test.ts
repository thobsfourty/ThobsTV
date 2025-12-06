/**
 * Unit tests for AndroidImageDownloader
 */

import { AndroidImageDownloader } from '../AndroidImageDownloader';
import * as fs from 'fs';
import * as path from 'path';

describe('AndroidImageDownloader', () => {
  let downloader: AndroidImageDownloader;
  const testDownloadDir = path.join(process.cwd(), 'test-downloads');

  beforeEach(() => {
    downloader = new AndroidImageDownloader(testDownloadDir);
  });

  afterEach(() => {
    // Clean up test downloads
    if (fs.existsSync(testDownloadDir)) {
      fs.rmSync(testDownloadDir, { recursive: true, force: true });
    }
  });

  describe('getAvailableImages', () => {
    it('should return list of available images', () => {
      const images = downloader.getAvailableImages();

      expect(Array.isArray(images)).toBe(true);
      expect(images.length).toBeGreaterThan(0);
    });

    it('should return images with required properties', () => {
      const images = downloader.getAvailableImages();

      images.forEach(image => {
        expect(image).toHaveProperty('version');
        expect(image).toHaveProperty('apiLevel');
        expect(image).toHaveProperty('architecture');
        expect(image).toHaveProperty('downloadUrl');
        expect(image).toHaveProperty('size');
        expect(image).toHaveProperty('checksum');
      });
    });
  });

  describe('getRecommendedImage', () => {
    it('should return a recommended image', () => {
      const image = downloader.getRecommendedImage();

      expect(image).toBeDefined();
      expect(image).toHaveProperty('version');
      expect(image).toHaveProperty('apiLevel');
    });

    it('should return the latest stable version', () => {
      const image = downloader.getRecommendedImage();
      const allImages = downloader.getAvailableImages();

      // Recommended should be the first (latest) image
      expect(image).toEqual(allImages[0]);
    });
  });

  describe('isImageDownloaded', () => {
    it('should return false for non-downloaded image', () => {
      const image = downloader.getRecommendedImage();
      const isDownloaded = downloader.isImageDownloaded(image);

      expect(isDownloaded).toBe(false);
    });

    it('should return true after image is downloaded', async () => {
      const image = downloader.getRecommendedImage();
      
      await downloader.downloadImage(image);
      const isDownloaded = downloader.isImageDownloaded(image);

      expect(isDownloaded).toBe(true);
    });
  });

  describe('downloadImage', () => {
    it('should download image successfully', async () => {
      const image = downloader.getRecommendedImage();
      
      const imagePath = await downloader.downloadImage(image);

      expect(fs.existsSync(imagePath)).toBe(true);
    });

    it('should call progress callback during download', async () => {
      const image = downloader.getRecommendedImage();
      const progressUpdates: number[] = [];

      await downloader.downloadImage(image, (progress) => {
        progressUpdates.push(progress.percentage);
      });

      expect(progressUpdates.length).toBeGreaterThan(0);
      expect(progressUpdates[progressUpdates.length - 1]).toBeCloseTo(100, 0);
    });

    it('should return existing path if already downloaded', async () => {
      const image = downloader.getRecommendedImage();
      
      const path1 = await downloader.downloadImage(image);
      const path2 = await downloader.downloadImage(image);

      expect(path1).toBe(path2);
    });

    it('should track download progress', async () => {
      const image = downloader.getRecommendedImage();
      let lastProgress = 0;

      await downloader.downloadImage(image, (progress) => {
        expect(progress.bytesDownloaded).toBeGreaterThanOrEqual(0);
        expect(progress.totalBytes).toBe(image.size);
        expect(progress.percentage).toBeGreaterThanOrEqual(lastProgress);
        expect(progress.speed).toBeGreaterThanOrEqual(0);
        lastProgress = progress.percentage;
      });
    });
  });

  describe('installImage', () => {
    it('should install downloaded image', async () => {
      const image = downloader.getRecommendedImage();
      const imagePath = await downloader.downloadImage(image);

      await expect(downloader.installImage(imagePath)).resolves.not.toThrow();
    });

    it('should throw error for non-existent image', async () => {
      const fakePath = path.join(testDownloadDir, 'non-existent.zip');

      await expect(downloader.installImage(fakePath)).rejects.toThrow('Image not found');
    });
  });

  describe('cancelDownload', () => {
    it('should remove partial download', async () => {
      const image = downloader.getRecommendedImage();
      
      // Start download
      const downloadPromise = downloader.downloadImage(image);
      
      // Cancel immediately
      downloader.cancelDownload(image);
      
      // Wait for download to complete or fail
      try {
        await downloadPromise;
      } catch (error) {
        // Expected to fail or complete
      }
      
      // File should not exist after cancellation
      const isDownloaded = downloader.isImageDownloaded(image);
      expect(isDownloaded).toBe(false);
    });
  });

  describe('getImageSizeMB', () => {
    it('should return size in megabytes', () => {
      const image = downloader.getRecommendedImage();
      const sizeMB = downloader.getImageSizeMB(image);

      expect(sizeMB).toBeGreaterThan(0);
      expect(sizeMB).toBe(image.size / (1024 * 1024));
    });
  });

  describe('formatBytes', () => {
    it('should format bytes correctly', () => {
      expect(downloader.formatBytes(500)).toBe('500 B');
      expect(downloader.formatBytes(1024)).toBe('1.00 KB');
      expect(downloader.formatBytes(1024 * 1024)).toBe('1.00 MB');
      expect(downloader.formatBytes(1024 * 1024 * 1024)).toBe('1.00 GB');
    });

    it('should handle large values', () => {
      const result = downloader.formatBytes(5.5 * 1024 * 1024 * 1024);
      expect(result).toContain('GB');
      expect(result).toContain('5.50');
    });
  });
});
