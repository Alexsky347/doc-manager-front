import type { ImageData } from "@/types/image";

// Mock data for demonstration
const mockImages: ImageData[] = [
  {
    id: "1",
    url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800",
    title: "Mountain Landscape",
    description: "Beautiful mountain view",
  },
  {
    id: "2",
    url: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800",
    title: "Nature Path",
    description: "Scenic forest path",
  },
  {
    id: "3",
    url: "https://images.unsplash.com/photo-1501854140801-50d01698950b?w=800",
    title: "Ocean View",
    description: "Peaceful ocean sunset",
  },
];

let images: ImageData[] = [...mockImages];

export const imageApi = {
  getImages: async (): Promise<ImageData[]> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    return images;
  },

  addImage: async (image: Omit<ImageData, "id">): Promise<ImageData> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const newImage: ImageData = {
      ...image,
      id: Date.now().toString(),
    };
    images = [...images, newImage];
    return newImage;
  },

  updateImage: async (
    id: string,
    updates: Partial<ImageData>,
  ): Promise<ImageData> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const index = images.findIndex((img) => img.id === id);
    if (index === -1) {throw new Error("Image not found");}

    const updatedImage = { ...images[index], ...updates };
    images = [
      ...images.slice(0, index),
      updatedImage,
      ...images.slice(index + 1),
    ];
    return updatedImage;
  },

  deleteImage: async (id: string): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    images = images.filter((img) => img.id !== id);
  },
};
