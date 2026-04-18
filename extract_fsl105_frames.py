import os
import cv2
import pandas as pd
from pathlib import Path

# Configuration
CLIPS_DIR = "fsl-105-dataset/clips"      # parent folder containing numbered subfolders
LABELS_FILE = "fsl-105-dataset/labels.csv"
OUTPUT_DIR = "gesture_data"
FRAMES_PER_VIDEO = 30                     # frames to extract per video

# Create output directory
Path(OUTPUT_DIR).mkdir(exist_ok=True)

# Load labels
df = pd.read_csv(LABELS_FILE)
print(f"Loaded {len(df)} entries")

# Group by label (sign name)
for label_name, group in df.groupby('label'):
    # Create folder for this sign (lowercase, spaces -> underscores)
    sign_folder = label_name.lower().replace(' ', '_')
    output_sign_dir = Path(OUTPUT_DIR) / sign_folder
    output_sign_dir.mkdir(exist_ok=True)
    
    print(f"\nProcessing '{label_name}' → folder: {sign_folder}")
    
    global_frame_counter = 0
    
    # Process each row (each row corresponds to one numbered folder)
    for idx, row in group.iterrows():
        folder_id = str(row['id'])
        folder_path = Path(CLIPS_DIR) / folder_id
        
        if not folder_path.exists():
            print(f"  Warning: Folder {folder_path} not found, skipping")
            continue
        
        # Find all video files (.mov or .MOV) in the folder
        video_files = list(folder_path.glob("*.MOV")) + list(folder_path.glob("*.mov"))
        if not video_files:
            print(f"  Warning: No .MOV files found in {folder_path}")
            continue
        
        print(f"    Found {len(video_files)} videos in folder {folder_id}")
        
        # Process each video file in this folder
        for video_path in video_files:
            cap = cv2.VideoCapture(str(video_path))
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            
            if total_frames > 0:
                step = max(1, total_frames // FRAMES_PER_VIDEO)
                frames_saved = 0
                frame_idx = 0
                while cap.isOpened() and frames_saved < FRAMES_PER_VIDEO:
                    ret, frame = cap.read()
                    if not ret:
                        break
                    if frame_idx % step == 0:
                        # Resize to 224x224 for consistency
                        resized = cv2.resize(frame, (224, 224))
                        out_path = output_sign_dir / f"{sign_folder}_{global_frame_counter:05d}.jpg"
                        cv2.imwrite(str(out_path), resized)
                        global_frame_counter += 1
                        frames_saved += 1
                    frame_idx += 1
            cap.release()
    
    print(f"  Saved {global_frame_counter} total frames for '{label_name}'")

print("\n✅ All done! Check the 'gesture_data' folder.")