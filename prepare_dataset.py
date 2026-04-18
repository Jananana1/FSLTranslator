import os
import cv2
import zipfile
import requests
from pathlib import Path

# Configuration - Update these paths
ZIP_PATH = "fsl-105-dataset.zip"
EXTRACT_DIR = "fsl-105-dataset"
OUTPUT_DIR = "gesture_data"  # This is where our final organized dataset will go

def download_dataset():
    """Download the FSL-105 dataset from Mendeley."""
    url = "https://data.mendeley.com/public-api/zip/48y2y99mb9/download/2"
    if not os.path.exists(ZIP_PATH):
        print("Downloading dataset (362MB)...")
        response = requests.get(url, stream=True)
        with open(ZIP_PATH, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        print("Download complete.")
    else:
        print("Dataset already downloaded.")

def extract_frames_from_videos():
    """Extract frames from videos and organize them into class folders."""
    print("Extracting frames from videos...")
    Path(OUTPUT_DIR).mkdir(exist_ok=True)
    
    # Loop through each class folder in the extracted dataset
    for class_folder in Path(EXTRACT_DIR).iterdir():
        if not class_folder.is_dir():
            continue
            
        gesture_name = class_folder.name.lower().replace(' ', '_')
        output_class_dir = Path(OUTPUT_DIR) / gesture_name
        output_class_dir.mkdir(exist_ok=True)
        
        # Find all .mp4 files in the class folder
        video_files = list(class_folder.glob("*.mp4"))
        if not video_files:
            continue
            
        print(f"Processing {gesture_name}... Found {len(video_files)} videos")
        frame_count = 0
        
        for video_path in video_files:
            cap = cv2.VideoCapture(str(video_path))
            frame_idx = 0
            while cap.isOpened():
                ret, frame = cap.read()
                if not ret:
                    break
                    
                # Save every 5th frame to reduce similarity and speed up training
                if frame_idx % 5 == 0:
                    # Resize frame to a consistent size (e.g., 224x224 for MobileNet)
                    resized_frame = cv2.resize(frame, (224, 224))
                    output_path = output_class_dir / f"frame_{frame_count}.jpg"
                    cv2.imwrite(str(output_path), resized_frame)
                    frame_count += 1
                    
                frame_idx += 1
            cap.release()
            
        print(f"Saved {frame_count} frames for {gesture_name}")

def main():
    # 1. Download the dataset
    download_dataset()
    
    # 2. Extract the ZIP file (if not already extracted)
    if not os.path.exists(EXTRACT_DIR):
        print("Extracting ZIP file...")
        with zipfile.ZipFile(ZIP_PATH, 'r') as zip_ref:
            zip_ref.extractall(EXTRACT_DIR)
        print("Extraction complete.")
    
    # 3. Extract frames and organize them
    extract_frames_from_videos()
    
    print(f"\nDataset preparation complete! Your data is ready in the '{OUTPUT_DIR}' folder.")
    print("Now, upload this folder to Google Colab for training.")

if __name__ == "__main__":
    main()